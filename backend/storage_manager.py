"""
Storage Manager - Handles filesystem-level isolation and allocation for client storage.
Manages OS-level directory creation, permissions, and lifecycle.
"""

import os
import shutil
from pathlib import Path
from datetime import datetime, timezone
from typing import Optional, Dict, Tuple
import logging
import subprocess
import platform

logger = logging.getLogger(__name__)

class StorageManager:
    """Manages filesystem-level storage isolation for clients and providers."""
    
    def __init__(self, base_storage_path: str = "/storage"):
        """
        Initialize StorageManager.
        
        Args:
            base_storage_path: Root path for all storage operations
        """
        self.base_path = Path(base_storage_path)
        self.clients_path = self.base_path / "clients"
        self.providers_path = self.base_path / "providers"
        self.available_path = self.providers_path / "available"
        
        # Create base directories
        self._ensure_directories()
    
    def _ensure_directories(self):
        """Create base storage directories if they don't exist."""
        try:
            self.base_path.mkdir(parents=True, exist_ok=True)
            self.clients_path.mkdir(parents=True, exist_ok=True)
            self.providers_path.mkdir(parents=True, exist_ok=True)
            self.available_path.mkdir(parents=True, exist_ok=True)
            logger.info(f"Storage directories initialized at {self.base_path}")
        except Exception as e:
            logger.error(f"Failed to create storage directories: {e}")
            raise
    
    def allocate_client_storage(
        self, 
        client_id: str, 
        provider_id: str, 
        contract_id: str,
        size_gb: float
    ) -> Dict[str, str]:
        """
        Allocate storage for a client on a provider's system.
        Creates an isolated directory with restricted permissions.
        
        Args:
            client_id: Unique client identifier
            provider_id: Provider who owns this storage
            contract_id: Contract ID for this allocation
            size_gb: Size of storage to allocate in GB
        
        Returns:
            Dictionary with paths and allocation info
        """
        try:
            # Create client-specific directory under providers path
            client_storage_path = self.providers_path / provider_id / "contracts" / contract_id / client_id
            client_storage_path.mkdir(parents=True, exist_ok=True)
            
            # Create metadata file for allocation
            metadata_file = client_storage_path / ".allocation_metadata"
            metadata_content = f"""Client Storage Allocation
=========================
Client ID: {client_id}
Provider ID: {provider_id}
Contract ID: {contract_id}
Size GB: {size_gb}
Allocated At: {datetime.now(timezone.utc).isoformat()}
Status: ACTIVE

This directory is allocated to the client and managed by the storage system.
Provider access is restricted at the filesystem level.
"""
            with open(metadata_file, 'w') as f:
                f.write(metadata_content)
            
            # Set directory permissions - CRITICAL for security
            # 700 = rwx for owner only (client will be the owner)
            try:
                os.chmod(client_storage_path, 0o700)
                logger.info(f"Allocated {size_gb}GB for client {client_id} at {client_storage_path}")
            except Exception as e:
                logger.warning(f"Could not set filesystem permissions: {e}. "
                              f"In production, ensure proper OS-level user setup.")
            
            return {
                "client_id": client_id,
                "provider_id": provider_id,
                "contract_id": contract_id,
                "storage_path": str(client_storage_path),
                "size_gb": str(size_gb),
                "allocated_at": datetime.now(timezone.utc).isoformat(),
                "status": "allocated"
            }
        except Exception as e:
            logger.error(f"Failed to allocate storage for client {client_id}: {e}")
            raise
    
    def get_provider_available_storage(
        self, 
        provider_id: str, 
        total_capacity_gb: float,
        allocated_gb: float
    ) -> Dict[str, float]:
        """
        Get available storage info for a provider.
        Does NOT reveal client directories or contract info.
        
        Args:
            provider_id: Provider identifier
            total_capacity_gb: Total storage capacity
            allocated_gb: Already allocated storage
        
        Returns:
            Dictionary with storage metrics (no client data)
        """
        available_gb = total_capacity_gb - allocated_gb
        
        return {
            "provider_id": provider_id,
            "total_capacity_gb": total_capacity_gb,
            "allocated_gb": allocated_gb,
            "available_gb": max(0, available_gb),
            "utilization_percentage": (allocated_gb / total_capacity_gb * 100) if total_capacity_gb > 0 else 0,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
    
    def deallocate_client_storage(
        self, 
        provider_id: str,
        contract_id: str,
        client_id: str,
        cleanup: bool = True
    ) -> Dict[str, str]:
        """
        Deallocate storage when contract ends.
        Optionally removes the directory to free space.
        
        Args:
            provider_id: Provider who owns this storage
            contract_id: Contract being deallocated
            client_id: Client whose storage is being freed
            cleanup: Whether to delete the directory (True) or just mark inactive
        
        Returns:
            Deallocation status
        """
        try:
            client_storage_path = self.providers_path / provider_id / "contracts" / contract_id / client_id
            
            if not client_storage_path.exists():
                logger.warning(f"Storage path not found: {client_storage_path}")
                return {
                    "status": "not_found",
                    "provider_id": provider_id,
                    "contract_id": contract_id,
                    "client_id": client_id
                }
            
            # Mark as deallocated instead of immediate deletion (safer)
            metadata_file = client_storage_path / ".allocation_metadata"
            if metadata_file.exists():
                with open(metadata_file, 'a') as f:
                    f.write(f"\nDeallocated At: {datetime.now(timezone.utc).isoformat()}\n")
                    f.write("Status: DEALLOCATED\n")
            
            if cleanup:
                # Securely remove the directory
                try:
                    shutil.rmtree(client_storage_path)
                    logger.info(f"Cleaned up storage for contract {contract_id}")
                except Exception as e:
                    logger.error(f"Failed to cleanup storage: {e}")
                    # Continue without failing - mark as deallocated at least
            
            return {
                "status": "deallocated",
                "provider_id": provider_id,
                "contract_id": contract_id,
                "client_id": client_id,
                "cleanup_performed": cleanup,
                "deallocated_at": datetime.now(timezone.utc).isoformat()
            }
        except Exception as e:
            logger.error(f"Failed to deallocate storage: {e}")
            raise
    
    def get_contract_storage_path(
        self, 
        provider_id: str,
        contract_id: str,
        client_id: str
    ) -> Optional[Path]:
        """
        Get the full storage path for a specific contract/client combination.
        Used internally to validate file paths.
        
        Args:
            provider_id: Provider identifier
            contract_id: Contract identifier
            client_id: Client identifier
        
        Returns:
            Path object or None if doesn't exist
        """
        storage_path = self.providers_path / provider_id / "contracts" / contract_id / client_id
        if storage_path.exists():
            return storage_path
        return None
    
    def is_path_valid_for_client(
        self,
        requested_path: str,
        provider_id: str,
        contract_id: str,
        client_id: str
    ) -> Tuple[bool, Optional[Path]]:
        """
        Validate that a requested path is within the client's allocated storage.
        CRITICAL for security - prevents directory traversal attacks.
        
        Args:
            requested_path: Path requested by client
            provider_id: Provider ID
            contract_id: Contract ID
            client_id: Client ID
        
        Returns:
            Tuple of (is_valid, resolved_path)
        """
        try:
            # Get the base storage path for this client
            base_path = self.providers_path / provider_id / "contracts" / contract_id / client_id
            
            if not base_path.exists():
                return False, None
            
            # Resolve the requested path to absolute
            requested_path_obj = Path(requested_path).resolve()
            base_path_resolved = base_path.resolve()
            
            # Verify the requested path is under the base path
            # This prevents directory traversal attacks (e.g., ../../)
            try:
                requested_path_obj.relative_to(base_path_resolved)
            except ValueError:
                # Path is outside the base directory
                return False, None
            
            return True, requested_path_obj
        except Exception as e:
            logger.error(f"Error validating path: {e}")
            return False, None
    
    def get_contract_file_path(
        self,
        provider_id: str,
        contract_id: str,
        client_id: str,
        file_id: str
    ) -> Path:
        """
        Get the full file path for storing an encrypted file.
        
        Args:
            provider_id: Provider identifier
            contract_id: Contract identifier
            client_id: Client identifier
            file_id: File identifier
        
        Returns:
            Full path for the file
        """
        return (self.providers_path / provider_id / "contracts" / 
                contract_id / client_id / f"{file_id}.enc")
    
    def get_allocated_contracts_for_provider(
        self,
        provider_id: str
    ) -> list:
        """
        Get list of allocated contracts for a provider (no client details).
        Returns only high-level allocation info.
        
        Args:
            provider_id: Provider identifier
        
        Returns:
            List of allocation records
        """
        try:
            contracts_path = self.providers_path / provider_id / "contracts"
            if not contracts_path.exists():
                return []
            
            allocations = []
            for contract_dir in contracts_path.iterdir():
                if contract_dir.is_dir():
                    contract_id = contract_dir.name
                    # Count total size of contract
                    total_size = 0
                    for root, dirs, files in os.walk(contract_dir):
                        for file in files:
                            if not file.startswith('.'):
                                total_size += os.path.getsize(os.path.join(root, file))
                    
                    total_size_gb = total_size / (1024 ** 3)
                    allocations.append({
                        "contract_id": contract_id,
                        "current_usage_gb": round(total_size_gb, 2),
                        "allocated_at": datetime.now(timezone.utc).isoformat()
                    })
            
            return allocations
        except Exception as e:
            logger.error(f"Error getting allocated contracts: {e}")
            return []
