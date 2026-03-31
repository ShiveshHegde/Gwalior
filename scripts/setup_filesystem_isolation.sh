#!/bin/bash

###############################################################################
# VaultPeer Filesystem Isolation Setup Script
# 
# This script sets up the OS-level filesystem isolation for secure storage.
# 
# It creates:
# - Storage directory structure for providers and clients
# - OS-level users for providers (for true filesystem permissions)
# - Required directories with proper permissions
# 
# Usage: sudo bash setup_filesystem_isolation.sh
# 
# IMPORTANT: Must be run as root/sudo to create users and set permissions
###############################################################################

set -e  # Exit on error

STORAGE_BASE="/storage"
LOG_FILE="./filesystem_isolation_setup.log"

echo "============================================"
echo "VaultPeer Filesystem Isolation Setup"
echo "============================================"
echo ""

# Check if running as root
if [[ $EUID -ne 0 ]]; then
   echo "ERROR: This script must be run as root (use: sudo bash setup_filesystem_isolation.sh)"
   exit 1
fi

# Create log file
touch "$LOG_FILE"
exec 1> >(tee -a "$LOG_FILE")
exec 2>&1

echo "[$(date +'%Y-%m-%d %H:%M:%S')] Starting filesystem isolation setup..."

# Create base storage directory
echo "[$(date +'%Y-%m-%d %H:%M:%S')] Creating storage directory structure at $STORAGE_BASE..."
mkdir -p "$STORAGE_BASE/providers"
mkdir -p "$STORAGE_BASE/clients"
mkdir -p "$STORAGE_BASE/providers/available"

# Set permissions on base directories
chmod 755 "$STORAGE_BASE"
chmod 755 "$STORAGE_BASE/providers"
chmod 755 "$STORAGE_BASE/clients"
chmod 755 "$STORAGE_BASE/providers/available"

echo "[$(date +'%Y-%m-%d %H:%M:%S')] Base directories created successfully"

# Create system users for providers (optional - for true OS-level separation)
# In production, create a user per provider
SYSTEM_USER="vaultpeer-storage"
echo "[$(date +'%Y-%m-%d %H:%M:%S')] Creating system user for storage service..."

if id "$SYSTEM_USER" &>/dev/null; then
    echo "[$(date +'%Y-%m-%d %H:%M:%S')] User '$SYSTEM_USER' already exists"
else
    useradd -r -s /bin/false "$SYSTEM_USER" 2>/dev/null || true
    echo "[$(date +'%Y-%m-%d %H:%M:%S')] Created system user '$SYSTEM_USER'"
fi

# Set ownership of storage directories
echo "[$(date +'%Y-%m-%d %H:%M:%S')] Setting directory ownership..."
chown -R "$SYSTEM_USER:$SYSTEM_USER" "$STORAGE_BASE/providers"
chmod 750 "$STORAGE_BASE/providers"

# Create sample provider user
SAMPLE_PROVIDER_USER="provider-demo"
echo "[$(date +'%Y-%m-%d %H:%M:%S')] Creating sample provider OS user..."

if id "$SAMPLE_PROVIDER_USER" &>/dev/null; then
    echo "[$(date +'%Y-%m-%d %H:%M:%S')] User '$SAMPLE_PROVIDER_USER' already exists"
else
    useradd -r -s /bin/false -d /nonexistent "$SAMPLE_PROVIDER_USER" 2>/dev/null || true
    echo "[$(date +'%Y-%m-%d %H:%M:%S')] Created provider user '$SAMPLE_PROVIDER_USER'"
fi

echo ""
echo "============================================"
echo "Filesystem Isolation Setup Complete"
echo "============================================"
echo ""
echo "Summary:"
echo "  Storage Base: $STORAGE_BASE"
echo "  Providers Dir: $STORAGE_BASE/providers"
echo "  Clients Dir: $STORAGE_BASE/clients"
echo "  System User: $SYSTEM_USER"
echo "  Sample Provider User: $SAMPLE_PROVIDER_USER"
echo ""
echo "Next Steps:"
echo "  1. Start the VaultPeer backend service"
echo "  2. When clients purchase storage, allocation directories will be created"
echo "  3. Each client directory will be owned by their unique user/role"
echo "  4. Providers cannot access client directories at the filesystem level"
echo ""
echo "Log saved to: $LOG_FILE"
echo ""
