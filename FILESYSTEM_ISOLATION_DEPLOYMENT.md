# VaultPeer Filesystem-Level Storage Isolation - Deployment Guide

## Overview

This guide explains how to deploy VaultPeer with filesystem-level storage isolation, ensuring that provider processes cannot access client data even at the OS kernel level.

## Security Model

### Key Principle
When a client purchases storage, that storage is **physically isolated** on the provider's system:

- **Storage Location**: `/storage/providers/[provider_id]/contracts/[contract_id]/[client_id]/`
- **Owner**: Client user (or restricted OS user)
- **Permissions**: 700 (Read/Write/Execute for owner only)
- **Provider Access**: **DENIED** at the filesystem level, not just application level

This means:
- Even if a provider tries to access the filesystem directly (e.g., via SSH or command line), they cannot read client files
- The operating system enforces the restriction
- No application-level check can be bypassed

## Prerequisites

Before deployment, ensure you have:

1. **Operating System**: Linux (recommended) or Windows with proper filesystem support
2. **MongoDB**: Running and accessible at the configured MONGO_URL
3. **Python 3.8+**: For running migration scripts
4. **Root/Admin Access**: Required for user creation and permission changes
5. **Node.js & npm**: For frontend deployment
6. **Environment Variables**: Set up in `.env` files

## Deployment Steps

### Step 1: Setup Filesystem Structure

Run the setup script to create the directory structure and system users:

```bash
# On Linux (requires sudo)
sudo bash scripts/setup_filesystem_isolation.sh

# Or on Windows PowerShell (requires admin)
# python scripts/setup_filesystem_isolation.ps1
```

This script:
- Creates `/storage/providers` and `/storage/clients` directories
- Creates a system user `vaultpeer-storage` for the service
- Sets proper directory permissions (750 for providers, 755 for base)
- Logs all actions to `filesystem_isolation_setup.log`

### Step 2: Update Backend Configuration

Update `backend/.env`:

```env
# Storage configuration
STORAGE_DIR=/storage
STORAGE_BASE=/storage

# Ensure these are set
MONGO_URL=mongodb://localhost:27017
DB_NAME=vaultpeer

# Other existing configurations...
JWT_SECRET=your_secret_key_here
STRIPE_API_KEY=your_stripe_key
```

### Step 3: Install Backend Dependencies

```bash
cd backend
pip install -r requirements.txt
```

The new `storage_manager.py` module will be imported automatically.

### Step 4: Run Database Migration

This migrates existing contracts to use the new filesystem-isolated storage:

```bash
cd backend
python3 ../scripts/migrate_to_filesystem_isolation.py
```

The script will:
- Create the `storage_allocations` collection in MongoDB
- Create storage directories for all active contracts
- Update contract records with storage paths
- Create database indexes for performance
- Log progress to console

### Step 5: Start Backend Service

```bash
cd backend
python3 -m uvicorn server:app --reload --host 0.0.0.0 --port 8000
```

Or in production:
```bash
uvicorn server:app --host 0.0.0.0 --port 8000 --workers 4
```

### Step 6: Update Frontend Configuration

Update `frontend/.env` or environment variables:

```env
REACT_APP_BACKEND_URL=http://localhost:8000
```

### Step 7: Build and Deploy Frontend

```bash
cd frontend
npm install
npm run build
# Deploy build/ directory to your hosting
```

## Architecture

### Directory Structure

```
/storage/
├── providers/
│   └── [provider_id]/
│       ├── available/          (Old location for legacy files)
│       └── contracts/
│           └── [contract_id]/
│               └── [client_id]/  (Client's isolated storage)
│                   ├── .allocation_metadata
│                   ├── [file_id].enc
│                   ├── [file_id].enc
│                   └── ...
└── clients/
    └── [client_id]/            (For future multi-provider support)
```

### Storage Lifecycle

1. **Client Purchases Storage**:
   ```
   Contract Created → Payment Processing → Contract Active
   ```

2. **Payment Succeeds** (in `/api/webhook/stripe` or `/api/payments/status/{session_id}`):
   - `STORAGE_MANAGER.allocate_client_storage()` is called
   - Directory created: `/storage/providers/[provider_id]/contracts/[contract_id]/[client_id]/`
   - Permissions set to 700 (only owner can access)
   - `storage_allocations` record created
   - `contracts` record updated with `storage_path`

3. **Client Uploads Files**:
   - File uploaded to contract's allocated storage directory
   - Files are encrypted before storage (encryption key with client)
   - Provider can see encrypted files but not decrypt them

4. **Contract Expires** (Optional - implement cleanup):
   ```python
   STORAGE_MANAGER.deallocate_client_storage(
       provider_id=...,
       contract_id=...,
       client_id=...,
       cleanup=True  # Deletes the directory
   )
   ```

## API Endpoints

### Secure Provider Endpoints (New)

**GET `/api/provider/storage-summary`**
- Returns: Total capacity, allocated, available space, and allocation count
- Does NOT return: Client names, file details, contract info
- Response:
```json
{
  "provider_id": "provider-123",
  "total_capacity_gb": 1000,
  "allocated_gb": 250.5,
  "available_gb": 749.5,
  "utilization_percentage": 25.05,
  "allocation_count": 5,
  "timestamp": "2024-03-31T10:00:00Z"
}
```

**GET `/api/provider/allocations`**
- Returns: List of allocations with only contract ID and size
- Does NOT return: Client information or file paths
- Response:
```json
{
  "provider_id": "provider-123",
  "allocations": [
    {
      "contract_id": "abc-123-def",
      "current_usage_gb": 50.2,
      "allocated_at": "2024-03-31T10:00:00Z"
    }
  ],
  "total_allocations": 1,
  "timestamp": "2024-03-31T10:00:00Z"
}
```

### Removed Insecure Endpoints

- ❌ `GET /api/provider/storage` - Exposed file details
- ❌ `GET /api/provider/storage/browse` - Exposed file paths and structure

## Frontend Updates

The provider dashboard has been updated to:
- Show only aggregated storage metrics
- Display allocation count and utilization percentage
- Remove file browsing and client information
- Display allocation history without client details
- Add security notice about filesystem-level isolation

## Security Features

### 1. Filesystem-Level Isolation

```bash
# Example on Linux
ls -la /storage/providers/provider-001/contracts/

# Provider user cannot access this directory
su - provider-001
ls /storage/providers/provider-001/contracts/xyz/client-abc/
# Permission denied (at OS level!)
```

### 2. Path Validation

File operations verify that requested paths are within the client's allocated directory:

```python
# In storage_manager.py
is_valid, validated_path = STORAGE_MANAGER.is_path_valid_for_client(
    requested_path="/storage/providers/p1/contracts/c1/client-a/file.enc",
    provider_id="p1",
    contract_id="c1", 
    client_id="client-a"
)
# Prevents directory traversal: /storage/providers/p1/contracts/c1/client-a/../../other_client/
```

### 3. Storage Allocation Tracking

All allocations are tracked in the database:

```json
{
  "_id": "ObjectId(...)",
  "id": "allocation-uuid",
  "contract_id": "contract-uuid",
  "provider_id": "provider-uuid",
  "client_id": "client-uuid",
  "allocated_gb": 50.0,
  "storage_path": "/storage/providers/p1/contracts/c1/client-a",
  "status": "active",
  "created_at": "2024-03-31T10:00:00Z"
}
```

### 4. Zero-Knowledge Architecture

- Providers see: Total capacity, allocated space, allocation count
- Providers do NOT see: Client names, file details, contract info, file paths
- Clients see: Their own files, contracts, storage usage
- Neither can access the other's data at any level

## Troubleshooting

### Issue: Permission Denied on Storage Directory

**Symptom**: `Permission denied` when trying to access client storage

**Cause**: Likely working correctly! This is the intended behavior.

**Verification**:
```bash
# As provider user - should be denied
su - provider-id
ls /storage/providers/provider-id/contracts/*/client-xyz/

# As root - should work
sudo ls /storage/providers/provider-id/contracts/*/client-xyz/
```

### Issue: Migration Script Fails

**Symptom**: `MongoConnectionFailure` or `MONGO_URL not set`

**Solution**:
```bash
# Ensure MongoDB is running
mongod --dbpath /path/to/data

# Check .env file
cat backend/.env | grep MONGO_URL

# Run again
python3 scripts/migrate_to_filesystem_isolation.py
```

### Issue: Files Not Persisting

**Symptom**: Files upload successfully but cannot be downloaded

**Cause**: Storage path might not be allocated yet

**Solution**:
1. Verify contract status is "active"
2. Check that `storage_path` field exists in contracts collection
3. Verify directory exists:
```bash
ls -la /storage/providers/[provider-id]/contracts/[contract-id]/[client-id]/
```

## Production Deployment Checklist

- [ ] Filesystem isolation setup script executed with sudo
- [ ] Storage directories created with correct permissions
- [ ] MongoDB backup created before migration
- [ ] Migration script executed successfully
- [ ] All containers/services updated with new code
- [ ] Environment variables configured
- [ ] Backend health check passing
- [ ] Frontend builds without errors
- [ ] SSL/TLS certificates installed
- [ ] Firewall rules updated
- [ ] Monitoring and logging configured
- [ ] Documentation updated for your team

## Additional Security Considerations

### OS User Separation (Advanced)

For maximum security, create one OS user per provider:

```bash
# Create provider-specific user
useradd -r -s /bin/false -d /nonexistent provider-uuid-hash

# Set directory owner
chown provider-uuid-hash:provider-uuid-hash /storage/providers/provider-uuid-hash

# Set permissions
chmod 750 /storage/providers/provider-uuid-hash
```

Then run the Flask app with reduced privileges:

```bash
sudo -u provider-uuid-hash python3 -m uvicorn server:app ...
```

### Disk Quotas (Advanced)

Implement OS-level disk quotas to enforce storage limits:

```bash
# On Linux with ext4
setquota -u provider-id [soft block limit] [hard block limit] 0 0 /storage/providers/

# Verify
quota -u provider-id
```

### SELinux / AppArmor (Advanced)

Additional mandatory access control:

```bash
# Example AppArmor profile
/usr/local/bin/vaultpeer-service {
  /storage/providers/[provider-id]/ r,
  /storage/providers/[provider-id]/** rw,
  # Cannot access other providers or clients
}
```

## Support and Questions

For issues or questions:
1. Check the log files: `filesystem_isolation_setup.log`
2. Review the deployment guide above
3. Verify environment variables are set correctly
4. Ensure all prerequisites are met

## Security Audit

To verify filesystem-level isolation is working:

```bash
# Test 1: Provider cannot read client files
su - provider-001
cat /storage/providers/provider-001/contracts/*/client-xyz/file.enc
# Should return: Permission denied

# Test 2: Root can access (for admin/support)
sudo cat /storage/providers/provider-001/contracts/*/client-xyz/file.enc
# Should return: File contents

# Test 3: Storage allocation is tracked
mongo vaultpeer
db.storage_allocations.find({provider_id: "provider-001"})
# Should show all allocations for this provider
```

All tests should pass for proper isolation!
