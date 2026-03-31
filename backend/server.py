from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import base64
from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionResponse, CheckoutStatusResponse, CheckoutSessionRequest
from storage_manager import StorageManager

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
JWT_SECRET = os.environ.get('JWT_SECRET', 'vaultpeer_secret_key_change_in_production')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Stripe Config
STRIPE_API_KEY = os.environ.get('STRIPE_API_KEY', 'sk_test_emergent')
PLATFORM_COMMISSION = 0.15  # 15% platform fee

# Storage Config - Provider's local storage directory (for backward compatibility)
STORAGE_DIR = Path("/app/storage")
STORAGE_DIR.mkdir(parents=True, exist_ok=True)

# Initialize filesystem-level storage manager
STORAGE_MANAGER = StorageManager(base_storage_path="/storage")

# Create the main app
app = FastAPI(title="VaultPeer API", description="Decentralized Encrypted Storage Marketplace")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

security = HTTPBearer(auto_error=False)

# ==================== MODELS ====================

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str = Field(default="client", description="'provider', 'client', or 'both'")

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: str
    name: str
    role: str
    created_at: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class ListingCreate(BaseModel):
    total_gb: float = Field(ge=1, le=10000)
    price_per_gb_monthly: float = Field(ge=0.01, le=100)
    region: str = "Global"
    description: Optional[str] = None
    bandwidth_cap_mbps: Optional[int] = Field(default=100, ge=1, le=10000)

class ListingResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    provider_id: str
    provider_name: str
    total_gb: float
    available_gb: float
    price_per_gb_monthly: float
    region: str
    description: Optional[str]
    bandwidth_cap_mbps: int
    uptime_score: float
    status: str
    created_at: str

class ContractCreate(BaseModel):
    listing_id: str
    allocated_gb: float = Field(ge=1)

class ContractResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    provider_id: str
    provider_name: str
    client_id: str
    listing_id: str
    allocated_gb: float
    monthly_cost: float
    status: str
    start_date: str
    end_date: Optional[str]

class FileMetadata(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    contract_id: str
    client_id: str
    filename: str
    encrypted_filename: str
    size_bytes: int
    mime_type: str
    encryption_iv: str
    checksum: str
    created_at: str
    updated_at: str

class FileUpload(BaseModel):
    contract_id: str
    filename: str
    encrypted_filename: str
    size_bytes: int
    mime_type: str
    encryption_iv: str
    checksum: str
    encrypted_content: str  # Base64 encoded encrypted content

class PaymentCreate(BaseModel):
    contract_id: str
    origin_url: str

class PaymentTransactionResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    contract_id: str
    client_id: str
    amount: float
    currency: str
    status: str
    session_id: str
    created_at: str

class StorageAllocationRequest(BaseModel):
    """Request to allocate storage for a client"""
    contract_id: str
    client_id: str
    allocated_gb: float = Field(ge=1)

class StorageAllocationResponse(BaseModel):
    """Response from storage allocation"""
    model_config = ConfigDict(extra="ignore")
    contract_id: str
    client_id: str
    provider_id: str
    storage_path: str
    size_gb: float
    allocated_at: str
    status: str

class ProviderStorageSummary(BaseModel):
    """Provider's storage summary (no client data revealed)"""
    provider_id: str
    total_capacity_gb: float
    allocated_gb: float
    available_gb: float
    utilization_percentage: float
    allocation_count: int
    timestamp: str

# ==================== AUTH HELPERS ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS),
        "iat": datetime.now(timezone.utc)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_optional_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        return None
    try:
        return await get_current_user(credentials)
    except:
        return None

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    if user_data.role not in ["provider", "client", "both"]:
        raise HTTPException(status_code=400, detail="Invalid role")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "password_hash": hash_password(user_data.password),
        "name": user_data.name,
        "role": user_data.role,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "total_earnings": 0.0,
        "total_spent": 0.0
    }
    await db.users.insert_one(user_doc)
    
    token = create_token(user_id, user_data.email)
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user_id,
            email=user_data.email,
            name=user_data.name,
            role=user_data.role,
            created_at=user_doc["created_at"]
        )
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user["id"], user["email"])
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user["id"],
            email=user["email"],
            name=user["name"],
            role=user["role"],
            created_at=user["created_at"]
        )
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(**current_user)

# ==================== PROVIDER LISTINGS ROUTES ====================

@api_router.post("/listings", response_model=ListingResponse)
async def create_listing(listing: ListingCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["provider", "both"]:
        raise HTTPException(status_code=403, detail="Only providers can create listings")
    
    listing_id = str(uuid.uuid4())
    listing_doc = {
        "id": listing_id,
        "provider_id": current_user["id"],
        "provider_name": current_user["name"],
        "total_gb": listing.total_gb,
        "available_gb": listing.total_gb,
        "price_per_gb_monthly": listing.price_per_gb_monthly,
        "region": listing.region,
        "description": listing.description,
        "bandwidth_cap_mbps": listing.bandwidth_cap_mbps or 100,
        "uptime_score": 100.0,
        "status": "active",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.listings.insert_one(listing_doc)
    return ListingResponse(**listing_doc)

@api_router.get("/listings", response_model=List[ListingResponse])
async def get_listings(
    region: Optional[str] = None,
    min_gb: Optional[float] = None,
    max_price: Optional[float] = None,
    min_uptime: Optional[float] = None,
    sort_by: Optional[str] = "price_per_gb_monthly",
    current_user: dict = Depends(get_optional_user)
):
    query = {"status": "active", "available_gb": {"$gt": 0}}
    if region:
        query["region"] = region
    if min_gb:
        query["available_gb"] = {"$gte": min_gb}
    if max_price:
        query["price_per_gb_monthly"] = {"$lte": max_price}
    if min_uptime:
        query["uptime_score"] = {"$gte": min_uptime}
    
    sort_field = sort_by if sort_by in ["price_per_gb_monthly", "available_gb", "uptime_score", "created_at"] else "price_per_gb_monthly"
    sort_order = 1 if sort_field == "price_per_gb_monthly" else -1
    
    listings = await db.listings.find(query, {"_id": 0}).sort(sort_field, sort_order).to_list(100)
    return [ListingResponse(**l) for l in listings]

@api_router.get("/listings/{listing_id}", response_model=ListingResponse)
async def get_listing(listing_id: str):
    listing = await db.listings.find_one({"id": listing_id}, {"_id": 0})
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    return ListingResponse(**listing)

@api_router.get("/provider/listings", response_model=List[ListingResponse])
async def get_my_listings(current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["provider", "both"]:
        raise HTTPException(status_code=403, detail="Only providers can view their listings")
    
    listings = await db.listings.find({"provider_id": current_user["id"]}, {"_id": 0}).to_list(100)
    return [ListingResponse(**l) for l in listings]

@api_router.patch("/listings/{listing_id}/status")
async def update_listing_status(listing_id: str, status: str, current_user: dict = Depends(get_current_user)):
    if status not in ["active", "paused"]:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    listing = await db.listings.find_one({"id": listing_id})
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    if listing["provider_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.listings.update_one({"id": listing_id}, {"$set": {"status": status}})
    return {"message": "Status updated"}

# ==================== STORAGE CONTRACTS ROUTES ====================

@api_router.post("/contracts", response_model=ContractResponse)
async def create_contract(contract: ContractCreate, current_user: dict = Depends(get_current_user)):
    listing = await db.listings.find_one({"id": contract.listing_id})
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    if listing["status"] != "active":
        raise HTTPException(status_code=400, detail="Listing is not active")
    if contract.allocated_gb > listing["available_gb"]:
        raise HTTPException(status_code=400, detail="Not enough storage available")
    
    monthly_cost = contract.allocated_gb * listing["price_per_gb_monthly"]
    
    contract_id = str(uuid.uuid4())
    contract_doc = {
        "id": contract_id,
        "provider_id": listing["provider_id"],
        "provider_name": listing["provider_name"],
        "client_id": current_user["id"],
        "listing_id": contract.listing_id,
        "allocated_gb": contract.allocated_gb,
        "used_gb": 0.0,
        "monthly_cost": monthly_cost,
        "status": "pending_payment",
        "start_date": datetime.now(timezone.utc).isoformat(),
        "end_date": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.contracts.insert_one(contract_doc)
    
    # Update available storage
    await db.listings.update_one(
        {"id": contract.listing_id},
        {"$inc": {"available_gb": -contract.allocated_gb}}
    )
    
    return ContractResponse(**contract_doc)

@api_router.get("/contracts", response_model=List[ContractResponse])
async def get_my_contracts(current_user: dict = Depends(get_current_user)):
    contracts = await db.contracts.find(
        {"$or": [{"client_id": current_user["id"]}, {"provider_id": current_user["id"]}]},
        {"_id": 0}
    ).to_list(100)
    return [ContractResponse(**c) for c in contracts]

@api_router.get("/contracts/{contract_id}", response_model=ContractResponse)
async def get_contract(contract_id: str, current_user: dict = Depends(get_current_user)):
    contract = await db.contracts.find_one({"id": contract_id}, {"_id": 0})
    if not contract:
        raise HTTPException(status_code=404, detail="Contract not found")
    if contract["client_id"] != current_user["id"] and contract["provider_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    return ContractResponse(**contract)

# ==================== FILE MANAGEMENT ROUTES ====================

@api_router.post("/files", response_model=FileMetadata)
async def upload_file(file_data: FileUpload, current_user: dict = Depends(get_current_user)):
    contract = await db.contracts.find_one({"id": file_data.contract_id})
    if not contract:
        raise HTTPException(status_code=404, detail="Contract not found")
    if contract["client_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    if contract["status"] != "active":
        raise HTTPException(status_code=400, detail="Contract is not active. Please complete payment first.")
    
    # Check storage limit
    size_gb = file_data.size_bytes / (1024 ** 3)
    if contract["used_gb"] + size_gb > contract["allocated_gb"]:
        raise HTTPException(status_code=400, detail="Storage limit exceeded")
    
    file_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    # Get client's allocated storage path (created at contract activation)
    storage_path = contract.get("storage_path")
    if not storage_path:
        raise HTTPException(status_code=400, detail="Storage not allocated. Please wait for allocation to complete.")
    
    # Validate path (security check - prevents directory traversal)
    is_valid, validated_path = STORAGE_MANAGER.is_path_valid_for_client(
        storage_path,
        contract["provider_id"],
        contract["id"],
        current_user["id"]
    )
    if not is_valid:
        raise HTTPException(status_code=403, detail="Invalid storage path")
    
    contract_dir = Path(storage_path)
    contract_dir.mkdir(parents=True, exist_ok=True)
    
    # Save encrypted file to client's isolated storage
    encrypted_file_path = contract_dir / f"{file_id}.enc"
    encrypted_bytes = base64.b64decode(file_data.encrypted_content)
    with open(encrypted_file_path, 'wb') as f:
        f.write(encrypted_bytes)
    
    # Create metadata file alongside encrypted file
    metadata_file_path = contract_dir / f"{file_id}.meta"
    metadata_info = f"""VaultPeer Encrypted File
========================
File ID: {file_id}
Original Name: {file_data.filename}
Size: {file_data.size_bytes} bytes
Type: {file_data.mime_type}
Encrypted: AES-256-GCM
Checksum: {file_data.checksum}
Uploaded: {now}
========================
This file is encrypted with client's private key.
Provider cannot decrypt this file.
"""
    with open(metadata_file_path, 'w') as f:
        f.write(metadata_info)
    
    file_doc = {
        "id": file_id,
        "contract_id": file_data.contract_id,
        "provider_id": contract["provider_id"],
        "client_id": current_user["id"],
        "filename": file_data.filename,
        "encrypted_filename": file_data.encrypted_filename,
        "size_bytes": file_data.size_bytes,
        "mime_type": file_data.mime_type,
        "encryption_iv": file_data.encryption_iv,
        "checksum": file_data.checksum,
        "storage_path": str(encrypted_file_path),
        "created_at": now,
        "updated_at": now
    }
    await db.files.insert_one(file_doc)
    
    # Update used storage on contract
    await db.contracts.update_one(
        {"id": file_data.contract_id},
        {"$inc": {"used_gb": size_gb}}
    )
    
    # Update provider's listing used storage
    listing = await db.listings.find_one({"id": contract["listing_id"]})
    if listing:
        await db.listings.update_one(
            {"id": contract["listing_id"]},
            {"$inc": {"used_gb": size_gb}}
        )
    
    return FileMetadata(
        id=file_id,
        contract_id=file_data.contract_id,
        client_id=current_user["id"],
        filename=file_data.filename,
        encrypted_filename=file_data.encrypted_filename,
        size_bytes=file_data.size_bytes,
        mime_type=file_data.mime_type,
        encryption_iv=file_data.encryption_iv,
        checksum=file_data.checksum,
        created_at=now,
        updated_at=now
    )

@api_router.get("/files/{contract_id}", response_model=List[FileMetadata])
async def get_files(contract_id: str, current_user: dict = Depends(get_current_user)):
    contract = await db.contracts.find_one({"id": contract_id})
    if not contract:
        raise HTTPException(status_code=404, detail="Contract not found")
    if contract["client_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    files = await db.files.find(
        {"contract_id": contract_id},
        {"_id": 0, "storage_path": 0}
    ).to_list(1000)
    return [FileMetadata(**f) for f in files]

@api_router.get("/files/{contract_id}/{file_id}/download")
async def download_file(contract_id: str, file_id: str, current_user: dict = Depends(get_current_user)):
    contract = await db.contracts.find_one({"id": contract_id})
    if not contract:
        raise HTTPException(status_code=404, detail="Contract not found")
    if contract["client_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    file = await db.files.find_one({"id": file_id, "contract_id": contract_id}, {"_id": 0})
    if not file:
        raise HTTPException(status_code=404, detail="File not found")
    
    # Read encrypted content from provider's storage
    storage_path = file.get("storage_path")
    if storage_path and Path(storage_path).exists():
        with open(storage_path, 'rb') as f:
            encrypted_bytes = f.read()
        encrypted_content = base64.b64encode(encrypted_bytes).decode('utf-8')
    else:
        # Fallback to MongoDB storage for legacy files
        encrypted_content = file.get("encrypted_content", "")
    
    return {
        "filename": file["filename"],
        "encrypted_content": encrypted_content,
        "encryption_iv": file["encryption_iv"],
        "mime_type": file["mime_type"]
    }

@api_router.delete("/files/{contract_id}/{file_id}")
async def delete_file(contract_id: str, file_id: str, current_user: dict = Depends(get_current_user)):
    contract = await db.contracts.find_one({"id": contract_id})
    if not contract:
        raise HTTPException(status_code=404, detail="Contract not found")
    if contract["client_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    file = await db.files.find_one({"id": file_id, "contract_id": contract_id})
    if not file:
        raise HTTPException(status_code=404, detail="File not found")
    
    # Delete file from provider's storage
    storage_path = file.get("storage_path")
    if storage_path:
        storage_path = Path(storage_path)
        if storage_path.exists():
            storage_path.unlink()
        # Also delete metadata file
        meta_path = storage_path.with_suffix('.meta')
        if meta_path.exists():
            meta_path.unlink()
    
    # Update used storage
    size_gb = file["size_bytes"] / (1024 ** 3)
    await db.contracts.update_one(
        {"id": contract_id},
        {"$inc": {"used_gb": -size_gb}}
    )
    
    await db.files.delete_one({"id": file_id})
    return {"message": "File deleted"}

# ==================== PAYMENT ROUTES ====================

@api_router.post("/payments/create-checkout")
async def create_checkout(payment: PaymentCreate, request: Request, current_user: dict = Depends(get_current_user)):
    contract = await db.contracts.find_one({"id": payment.contract_id})
    if not contract:
        raise HTTPException(status_code=404, detail="Contract not found")
    if contract["client_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    host_url = str(request.base_url).rstrip('/')
    webhook_url = f"{host_url}/api/webhook/stripe"
    
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    
    # Amount is the monthly cost as float
    amount = float(contract["monthly_cost"])
    
    success_url = f"{payment.origin_url}/payment/success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{payment.origin_url}/payment/cancel"
    
    checkout_request = CheckoutSessionRequest(
        amount=amount,
        currency="usd",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={
            "contract_id": payment.contract_id,
            "client_id": current_user["id"],
            "provider_id": contract["provider_id"]
        }
    )
    
    session: CheckoutSessionResponse = await stripe_checkout.create_checkout_session(checkout_request)
    
    # Create payment transaction record
    transaction_id = str(uuid.uuid4())
    transaction_doc = {
        "id": transaction_id,
        "contract_id": payment.contract_id,
        "client_id": current_user["id"],
        "provider_id": contract["provider_id"],
        "amount": amount,
        "platform_fee": amount * PLATFORM_COMMISSION,
        "provider_payout": amount * (1 - PLATFORM_COMMISSION),
        "currency": "usd",
        "status": "pending",
        "payment_status": "initiated",
        "session_id": session.session_id,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.payment_transactions.insert_one(transaction_doc)
    
    return {"checkout_url": session.url, "session_id": session.session_id}

@api_router.get("/payments/status/{session_id}")
async def get_payment_status(session_id: str, request: Request, current_user: dict = Depends(get_current_user)):
    transaction = await db.payment_transactions.find_one({"session_id": session_id})
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    if transaction["client_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Check if already processed
    if transaction["payment_status"] == "paid":
        return {"status": "complete", "payment_status": "paid"}
    
    host_url = str(request.base_url).rstrip('/')
    webhook_url = f"{host_url}/api/webhook/stripe"
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    
    checkout_status: CheckoutStatusResponse = await stripe_checkout.get_checkout_status(session_id)
    
    # Update transaction
    await db.payment_transactions.update_one(
        {"session_id": session_id},
        {"$set": {
            "status": checkout_status.status,
            "payment_status": checkout_status.payment_status
        }}
    )
    
    # If payment successful, activate contract and allocate storage
    if checkout_status.payment_status == "paid" and transaction["payment_status"] != "paid":
        contract = await db.contracts.find_one({"id": transaction["contract_id"]})
        
        # Allocate storage at filesystem level
        allocation_info = STORAGE_MANAGER.allocate_client_storage(
            client_id=transaction["client_id"],
            provider_id=transaction["provider_id"],
            contract_id=transaction["contract_id"],
            size_gb=contract["allocated_gb"]
        )
        
        # Update contract with storage path
        await db.contracts.update_one(
            {"id": transaction["contract_id"]},
            {"$set": {
                "status": "active",
                "storage_path": allocation_info["storage_path"],
                "storage_allocated_at": datetime.now(timezone.utc).isoformat()
            }}
        )
        
        # Store allocation record
        allocation_doc = {
            "id": str(uuid.uuid4()),
            "contract_id": transaction["contract_id"],
            "provider_id": transaction["provider_id"],
            "client_id": transaction["client_id"],
            "allocated_gb": contract["allocated_gb"],
            "storage_path": allocation_info["storage_path"],
            "status": "active",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.storage_allocations.insert_one(allocation_doc)
        
        # Update provider earnings
        await db.users.update_one(
            {"id": transaction["provider_id"]},
            {"$inc": {"total_earnings": transaction["provider_payout"]}}
        )
        
        # Update client spending
        await db.users.update_one(
            {"id": transaction["client_id"]},
            {"$inc": {"total_spent": transaction["amount"]}}
        )
    
    return {
        "status": checkout_status.status,
        "payment_status": checkout_status.payment_status,
        "amount_total": checkout_status.amount_total,
        "currency": checkout_status.currency
    }

@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    body = await request.body()
    signature = request.headers.get("Stripe-Signature")
    
    host_url = str(request.base_url).rstrip('/')
    webhook_url = f"{host_url}/api/webhook/stripe"
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    
    try:
        webhook_response = await stripe_checkout.handle_webhook(body, signature)
        
        if webhook_response.payment_status == "paid":
            session_id = webhook_response.session_id
            transaction = await db.payment_transactions.find_one({"session_id": session_id})
            
            if transaction and transaction["payment_status"] != "paid":
                await db.payment_transactions.update_one(
                    {"session_id": session_id},
                    {"$set": {"status": "complete", "payment_status": "paid"}}
                )
                
                contract = await db.contracts.find_one({"id": transaction["contract_id"]})
                
                # Allocate storage at filesystem level
                allocation_info = STORAGE_MANAGER.allocate_client_storage(
                    client_id=transaction["client_id"],
                    provider_id=transaction["provider_id"],
                    contract_id=transaction["contract_id"],
                    size_gb=contract["allocated_gb"]
                )
                
                # Update contract with storage path
                await db.contracts.update_one(
                    {"id": transaction["contract_id"]},
                    {"$set": {
                        "status": "active",
                        "storage_path": allocation_info["storage_path"],
                        "storage_allocated_at": datetime.now(timezone.utc).isoformat()
                    }}
                )
                
                # Store allocation record
                allocation_doc = {
                    "id": str(uuid.uuid4()),
                    "contract_id": transaction["contract_id"],
                    "provider_id": transaction["provider_id"],
                    "client_id": transaction["client_id"],
                    "allocated_gb": contract["allocated_gb"],
                    "storage_path": allocation_info["storage_path"],
                    "status": "active",
                    "created_at": datetime.now(timezone.utc).isoformat()
                }
                await db.storage_allocations.insert_one(allocation_doc)
                
                await db.users.update_one(
                    {"id": transaction["provider_id"]},
                    {"$inc": {"total_earnings": transaction["provider_payout"]}}
                )
                
                await db.users.update_one(
                    {"id": transaction["client_id"]},
                    {"$inc": {"total_spent": transaction["amount"]}}
                )
        
        return {"status": "ok"}
    except Exception as e:
        logging.error(f"Webhook error: {e}")
        return {"status": "error", "message": str(e)}

# ==================== PROVIDER DASHBOARD ROUTES ====================

@api_router.get("/provider/stats")
async def get_provider_stats(current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["provider", "both"]:
        raise HTTPException(status_code=403, detail="Only providers can view stats")
    
    # Get listings
    listings = await db.listings.find({"provider_id": current_user["id"]}, {"_id": 0}).to_list(100)
    
    # Get active contracts
    contracts = await db.contracts.find(
        {"provider_id": current_user["id"], "status": "active"},
        {"_id": 0}
    ).to_list(100)
    
    # Get transactions
    transactions = await db.payment_transactions.find(
        {"provider_id": current_user["id"], "payment_status": "paid"},
        {"_id": 0}
    ).to_list(100)
    
    total_storage_listed = sum(l["total_gb"] for l in listings)
    total_storage_sold = sum(c["allocated_gb"] for c in contracts)
    total_earnings = sum(t["provider_payout"] for t in transactions)
    active_clients = len(set(c["client_id"] for c in contracts))
    
    return {
        "total_storage_listed": total_storage_listed,
        "total_storage_sold": total_storage_sold,
        "storage_utilization": (total_storage_sold / total_storage_listed * 100) if total_storage_listed > 0 else 0,
        "total_earnings": total_earnings,
        "active_clients": active_clients,
        "active_contracts": len(contracts),
        "listings_count": len(listings),
        "uptime_score": 99.9
    }

@api_router.get("/provider/earnings")
async def get_provider_earnings(current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["provider", "both"]:
        raise HTTPException(status_code=403, detail="Only providers can view earnings")
    
    transactions = await db.payment_transactions.find(
        {"provider_id": current_user["id"], "payment_status": "paid"},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    return {
        "transactions": transactions,
        "total_earnings": sum(t["provider_payout"] for t in transactions)
    }

@api_router.get("/provider/storage-summary", response_model=ProviderStorageSummary)
async def get_provider_storage_summary(current_user: dict = Depends(get_current_user)):
    """
    Get provider's storage summary - aggregated metrics only.
    NO client names, no file paths, no contract details revealed.
    This is filesystem-level: shows what storage is allocated vs. available.
    """
    if current_user["role"] not in ["provider", "both"]:
        raise HTTPException(status_code=403, detail="Only providers can view storage")
    
    # Get provider's listing to know total capacity
    listings = await db.listings.find(
        {"provider_id": current_user["id"]},
        {"_id": 0}
    ).to_list(100)
    
    total_capacity_gb = sum(l["total_gb"] for l in listings)
    
    # Get allocated storage from active contracts
    contracts = await db.contracts.find(
        {"provider_id": current_user["id"], "status": "active"},
        {"_id": 0}
    ).to_list(100)
    
    allocated_gb = sum(c["allocated_gb"] for c in contracts)
    allocation_count = len(contracts)
    
    return ProviderStorageSummary(
        provider_id=current_user["id"],
        total_capacity_gb=total_capacity_gb,
        allocated_gb=allocated_gb,
        available_gb=max(0, total_capacity_gb - allocated_gb),
        utilization_percentage=(allocated_gb / total_capacity_gb * 100) if total_capacity_gb > 0 else 0,
        allocation_count=allocation_count,
        timestamp=datetime.now(timezone.utc).isoformat()
    )

@api_router.get("/provider/allocations")
async def get_provider_allocations(current_user: dict = Depends(get_current_user)):
    """
    Get list of allocated contracts for provider.
    Returns aggregated allocation info without client data or file details.
    """
    if current_user["role"] not in ["provider", "both"]:
        raise HTTPException(status_code=403, detail="Only providers can view allocations")
    
    allocations = STORAGE_MANAGER.get_allocated_contracts_for_provider(current_user["id"])
    
    return {
        "provider_id": current_user["id"],
        "allocations": allocations,
        "total_allocations": len(allocations),
        "timestamp": datetime.now(timezone.utc).isoformat()
    }

# ==================== CLIENT DASHBOARD ROUTES ====================

@api_router.get("/client/stats")
async def get_client_stats(current_user: dict = Depends(get_current_user)):
    contracts = await db.contracts.find(
        {"client_id": current_user["id"], "status": "active"},
        {"_id": 0}
    ).to_list(100)
    
    total_storage = sum(c["allocated_gb"] for c in contracts)
    total_used = sum(c.get("used_gb", 0) for c in contracts)
    monthly_cost = sum(c["monthly_cost"] for c in contracts)
    
    # Get file count
    file_count = await db.files.count_documents({"client_id": current_user["id"]})
    
    return {
        "total_storage_gb": total_storage,
        "used_storage_gb": total_used,
        "storage_utilization": (total_used / total_storage * 100) if total_storage > 0 else 0,
        "monthly_cost": monthly_cost,
        "active_contracts": len(contracts),
        "file_count": file_count
    }

# ==================== HEALTH CHECK ====================

@api_router.get("/")
async def root():
    return {"message": "VaultPeer API", "status": "operational"}

@api_router.get("/health")
async def health():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

# Include the router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
