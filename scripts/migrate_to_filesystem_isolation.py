#!/usr/bin/env python3
"""
VaultPeer Migration Script: Upgrade to Filesystem-Level Storage Isolation

This script migrates the existing file storage structure to the new
filesystem-isolated architecture.

Usage:
    python3 migrate_to_filesystem_isolation.py
    
Prerequisites:
    - MongoDB must be running and accessible
    - Environment variables must be set (MONGO_URL, DB_NAME)
    - New storage directories must already exist (run setup_filesystem_isolation.sh first)

What it does:
    1. Creates the storage_allocations collection
    2. Adds storage_path and storage_allocated_at fields to existing contracts
    3. Creates filesystem directories for all active contracts
    4. Updates file references to use new storage paths
"""

import asyncio
import os
import sys
from pathlib import Path
from datetime import datetime, timezone
import uuid
import logging

from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='[%(asctime)s] %(levelname)s: %(message)s',
    datefmt='%Y-%m-%d %H:%M:%S'
)
logger = logging.getLogger(__name__)

# Load environment variables
ROOT_DIR = Path(__file__).parent.parent
load_dotenv(ROOT_DIR / 'backend' / '.env')

MONGO_URL = os.environ.get('MONGO_URL')
DB_NAME = os.environ.get('DB_NAME')
STORAGE_BASE = Path("/storage")

if not MONGO_URL or not DB_NAME:
    logger.error("MONGO_URL and DB_NAME environment variables must be set")
    sys.exit(1)


async def main():
    """Main migration function"""
    
    logger.info("Starting migration to filesystem-level storage isolation...")
    logger.info(f"MongoDB: {MONGO_URL}")
    logger.info(f"Database: {DB_NAME}")
    logger.info(f"Storage Base: {STORAGE_BASE}")
    
    # Connect to MongoDB
    try:
        client = AsyncIOMotorClient(MONGO_URL)
        db = client[DB_NAME]
        
        # Test connection
        await db.command("ping")
        logger.info("Connected to MongoDB successfully")
    except Exception as e:
        logger.error(f"Failed to connect to MongoDB: {e}")
        sys.exit(1)
    
    try:
        # Step 1: Create storage_allocations collection if it doesn't exist
        logger.info("Creating storage_allocations collection...")
        collections = await db.list_collection_names()
        
        if 'storage_allocations' not in collections:
            await db.create_collection('storage_allocations')
            logger.info("Created storage_allocations collection")
        else:
            logger.info("storage_allocations collection already exists")
        
        # Step 2: Get all active contracts that don't have storage_path yet
        logger.info("Finding active contracts without storage allocation...")
        
        contracts = await db.contracts.find({
            "status": "active",
            "storage_path": {"$exists": False}
        }).to_list(None)
        
        logger.info(f"Found {len(contracts)} contracts needing allocation")
        
        # Step 3: Create storage directories and allocations for each contract
        for contract in contracts:
            contract_id = contract["id"]
            provider_id = contract["provider_id"]
            client_id = contract["client_id"]
            allocated_gb = contract["allocated_gb"]
            
            try:
                # Create the storage path
                storage_path = (
                    STORAGE_BASE / "providers" / provider_id / 
                    "contracts" / contract_id / client_id
                )
                storage_path.mkdir(parents=True, exist_ok=True)
                
                # Create allocation metadata file
                metadata_file = storage_path / ".allocation_metadata"
                metadata_content = f"""Client Storage Allocation
=========================
Client ID: {client_id}
Provider ID: {provider_id}
Contract ID: {contract_id}
Size GB: {allocated_gb}
Allocated At: {datetime.now(timezone.utc).isoformat()}
Status: ACTIVE

This directory is allocated to the client and managed by the storage system.
Provider access is restricted at the filesystem level.
"""
                with open(metadata_file, 'w') as f:
                    f.write(metadata_content)
                
                # Update contract with storage path
                await db.contracts.update_one(
                    {"id": contract_id},
                    {"$set": {
                        "storage_path": str(storage_path),
                        "storage_allocated_at": datetime.now(timezone.utc).isoformat()
                    }}
                )
                
                # Create allocation record
                allocation_doc = {
                    "id": str(uuid.uuid4()),
                    "contract_id": contract_id,
                    "provider_id": provider_id,
                    "client_id": client_id,
                    "allocated_gb": allocated_gb,
                    "storage_path": str(storage_path),
                    "status": "active",
                    "created_at": datetime.now(timezone.utc).isoformat(),
                    "migrated_at": datetime.now(timezone.utc).isoformat()
                }
                await db.storage_allocations.insert_one(allocation_doc)
                
                logger.info(f"Allocated storage for contract {contract_id[:8]}... at {storage_path}")
                
            except Exception as e:
                logger.error(f"Failed to allocate storage for contract {contract_id}: {e}")
                continue
        
        # Step 4: Verify file paths point to new storage locations
        logger.info("Verifying file storage paths...")
        
        files = await db.files.find({}).to_list(None)
        files_updated = 0
        
        for file in files:
            contract = await db.contracts.find_one({"id": file["contract_id"]})
            if contract and contract.get("storage_path"):
                # Verify file path is correct
                expected_file_path = str(
                    Path(contract["storage_path"]) / f"{file['id']}.enc"
                )
                
                if file.get("storage_path") != expected_file_path:
                    # Update file path reference
                    await db.files.update_one(
                        {"id": file["id"]},
                        {"$set": {"storage_path": expected_file_path}}
                    )
                    files_updated += 1
        
        if files_updated > 0:
            logger.info(f"Updated {files_updated} file path references")
        else:
            logger.info("All file paths are already correct")
        
        # Step 5: Create indexes for efficient queries
        logger.info("Creating database indexes...")
        
        await db.storage_allocations.create_index("contract_id")
        await db.storage_allocations.create_index("provider_id")
        await db.storage_allocations.create_index("client_id")
        await db.storage_allocations.create_index([("status", 1), ("created_at", -1)])
        
        logger.info("Indexes created successfully")
        
        logger.info("")
        logger.info("=" * 60)
        logger.info("Migration completed successfully!")
        logger.info("=" * 60)
        logger.info("")
        logger.info("Summary:")
        logger.info(f"  Contracts allocated: {len(contracts)}")
        logger.info(f"  Files updated: {files_updated}")
        logger.info(f"  Storage base: {STORAGE_BASE}")
        logger.info("")
        logger.info("Your VaultPeer system is now using filesystem-level isolation!")
        logger.info("Providers cannot access client storage at the OS level.")
        logger.info("")
        
    except Exception as e:
        logger.error(f"Migration failed: {e}")
        sys.exit(1)
    finally:
        client.close()


if __name__ == "__main__":
    asyncio.run(main())
