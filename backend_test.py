#!/usr/bin/env python3

import requests
import json
import time
import sys
from pathlib import Path
from datetime import datetime

class VaultPeerAPITester:
    def __init__(self, base_url="https://private-vault-54.preview.emergentagent.com"):
        self.base_url = base_url
        self.provider_token = None
        self.client_token = None
        self.provider_user = None
        self.client_user = None
        self.tests_run = 0
        self.tests_passed = 0
        print(f"🔧 Testing against: {self.base_url}")

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        if headers is None:
            headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing: {name}")
        print(f"   {method} {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"   ✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    return success, response_data
                except:
                    return success, {}
            else:
                print(f"   ❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   📝 Response: {error_data}")
                except:
                    print(f"   📝 Response: {response.text[:200]}")
                return False, {}

        except Exception as e:
            print(f"   💥 Error: {str(e)}")
            return False, {}

    def test_auth_setup(self):
        """Set up test users for provider and client"""
        print("\n🔐 Setting up Authentication")
        
        # Test provider login
        success, response = self.run_test(
            "Provider Login",
            "POST",
            "auth/login",
            200,
            data={"email": "testprovider@vaultpeer.com", "password": "test1234"}
        )
        if success and 'access_token' in response:
            self.provider_token = response['access_token']
            self.provider_user = response['user']
            print(f"   📋 Provider User: {self.provider_user['name']} ({self.provider_user['id']})")
        else:
            print("   ⚠️  Provider login failed - user may not exist")
            return False

        # Test client login
        success, response = self.run_test(
            "Client Login",
            "POST", 
            "auth/login",
            200,
            data={"email": "testclient@vaultpeer.com", "password": "test1234"}
        )
        if success and 'access_token' in response:
            self.client_token = response['access_token']
            self.client_user = response['user']
            print(f"   📋 Client User: {self.client_user['name']} ({self.client_user['id']})")
        else:
            print("   ⚠️  Client login failed - user may not exist")

        return self.provider_token is not None and self.client_token is not None

    def test_provider_storage_api(self):
        """Test provider storage APIs - key feature from review request"""
        print("\n📂 Testing Provider Storage APIs")
        
        if not self.provider_token:
            print("   ⚠️  Skipping - no provider token")
            return False
            
        provider_headers = {
            'Content-Type': 'application/json',
            'Authorization': f'Bearer {self.provider_token}'
        }
        
        # Test GET /api/provider/storage - should show storage data
        success, storage_data = self.run_test(
            "Provider Storage Data",
            "GET",
            "provider/storage",
            200,
            headers=provider_headers
        )
        
        if success:
            print(f"   📊 Storage Path: {storage_data.get('storage_path', 'N/A')}")
            print(f"   📊 Total Files: {storage_data.get('total_files', 0)}")
            print(f"   📊 Total Size: {storage_data.get('total_size_bytes', 0)} bytes")
            print(f"   📊 Contracts: {len(storage_data.get('contracts', []))}")
        
        # Test GET /api/provider/storage/browse - should show filesystem structure
        success2, browse_data = self.run_test(
            "Provider Storage Browse (Filesystem View)",
            "GET",
            "provider/storage/browse", 
            200,
            headers=provider_headers
        )
        
        if success2:
            print(f"   📁 Storage Root: {browse_data.get('storage_root', 'N/A')}")
            print(f"   📁 Directory Exists: {browse_data.get('exists', False)}")
            print(f"   📁 Directories Found: {len(browse_data.get('directories', []))}")
            
            # Show some directory structure details
            for directory in browse_data.get('directories', [])[:3]:
                print(f"        Contract {directory.get('contract_id', 'N/A')}: {len(directory.get('files', []))} files")
        
        return success and success2

    def test_file_management_flow(self):
        """Test file upload/download flow - should use filesystem storage"""
        print("\n📁 Testing File Management Flow")
        
        if not self.client_token or not self.provider_token:
            print("   ⚠️  Skipping - missing tokens")
            return False
        
        client_headers = {
            'Content-Type': 'application/json', 
            'Authorization': f'Bearer {self.client_token}'
        }
        
        # Get client contracts to find an active one
        success, contracts = self.run_test(
            "Get Client Contracts",
            "GET",
            "contracts",
            200,
            headers=client_headers
        )
        
        if not success or not contracts:
            print("   ⚠️  No contracts found for testing file operations")
            return False
        
        active_contracts = [c for c in contracts if c.get('status') == 'active' and c.get('client_id') == self.client_user['id']]
        
        if not active_contracts:
            print("   ⚠️  No active contracts found for file testing")
            return False
        
        contract = active_contracts[0]
        print(f"   📄 Using Contract: {contract['id'][:8]}... with {contract['provider_name']}")
        
        # Test file upload - should store to filesystem /app/storage/{provider_id}/{contract_id}/
        import base64
        test_content = "VaultPeer test file content for filesystem storage"
        encoded_content = base64.b64encode(test_content.encode()).decode()
        
        file_upload_data = {
            "contract_id": contract['id'],
            "filename": "test_filesystem_file.txt", 
            "encrypted_filename": f"encrypted_{int(time.time())}.enc",
            "size_bytes": len(test_content),
            "mime_type": "text/plain",
            "encryption_iv": "test_iv_123456789",
            "checksum": "test_checksum_abc",
            "encrypted_content": encoded_content
        }
        
        success, file_response = self.run_test(
            "Upload File (Should Store to Filesystem)",
            "POST",
            "files",
            200,
            data=file_upload_data,
            headers=client_headers
        )
        
        if success:
            file_id = file_response.get('id')
            print(f"   📤 File uploaded with ID: {file_id}")
            
            # Test file download - should read from filesystem
            success2, download_data = self.run_test(
                "Download File (Should Read from Filesystem)",
                "GET", 
                f"files/{contract['id']}/{file_id}/download",
                200,
                headers=client_headers
            )
            
            if success2:
                print(f"   📥 File downloaded: {download_data.get('filename')}")
                print(f"   📥 Content length: {len(download_data.get('encrypted_content', ''))}")
                
            return success2
        
        return False

    def test_payment_flow(self):
        """Test payment completion for pending contracts"""
        print("\n💳 Testing Payment Flow")
        
        if not self.client_token:
            print("   ⚠️  Skipping - no client token")
            return False
            
        client_headers = {
            'Content-Type': 'application/json',
            'Authorization': f'Bearer {self.client_token}'
        }
        
        # Get client contracts to find pending ones
        success, contracts = self.run_test(
            "Get Contracts for Payment Test",
            "GET",
            "contracts",
            200, 
            headers=client_headers
        )
        
        if success:
            client_contracts = [c for c in contracts if c.get('client_id') == self.client_user['id']]
            pending_contracts = [c for c in client_contracts if c.get('status') == 'pending_payment']
            
            print(f"   📊 Client Contracts: {len(client_contracts)}")
            print(f"   📊 Pending Payment: {len(pending_contracts)}")
            
            if pending_contracts:
                contract = pending_contracts[0]
                print(f"   💰 Testing payment for contract: {contract['id'][:8]}...")
                
                # Test create checkout session
                payment_data = {
                    "contract_id": contract['id'],
                    "origin_url": "https://test.vaultpeer.com"
                }
                
                success2, checkout_response = self.run_test(
                    "Create Checkout Session (Complete Payment)",
                    "POST",
                    "payments/create-checkout",
                    200,
                    data=payment_data,
                    headers=client_headers
                )
                
                if success2:
                    print(f"   💳 Checkout URL generated: {checkout_response.get('checkout_url', 'N/A')[:50]}...")
                    print(f"   💳 Session ID: {checkout_response.get('session_id', 'N/A')}")
                    return True
        
        return success

    def test_api_endpoints_status(self):
        """Test core API endpoints for basic functionality"""
        print("\n🔍 Testing Core API Endpoints")
        
        # Health check
        self.run_test("Health Check", "GET", "health", 200)
        self.run_test("Root Endpoint", "GET", "", 200)
        
        # Test some public endpoints
        self.run_test("Get Listings (Public)", "GET", "listings", 200)
        
        if self.provider_token:
            provider_headers = {
                'Content-Type': 'application/json',
                'Authorization': f'Bearer {self.provider_token}'
            }
            self.run_test("Provider Stats", "GET", "provider/stats", 200, headers=provider_headers)
            self.run_test("Provider Earnings", "GET", "provider/earnings", 200, headers=provider_headers)

def main():
    print("🚀 VaultPeer Backend API Testing")
    print("=" * 50)
    
    tester = VaultPeerAPITester()
    
    # Test authentication setup first
    if not tester.test_auth_setup():
        print("\n❌ Authentication failed - cannot proceed with comprehensive testing")
        print("   Please ensure test users exist:")
        print("   - testprovider@vaultpeer.com / test1234")
        print("   - testclient@vaultpeer.com / test1234")
        return 1
    
    # Run all tests
    tester.test_api_endpoints_status()
    tester.test_provider_storage_api()  # Key feature from review request
    tester.test_file_management_flow()   # Filesystem storage testing  
    tester.test_payment_flow()          # Pending contracts payment
    
    # Print results
    print(f"\n📊 TEST RESULTS")
    print("=" * 30)
    print(f"Tests Run: {tester.tests_run}")
    print(f"Tests Passed: {tester.tests_passed}")  
    print(f"Success Rate: {(tester.tests_passed/tester.tests_run*100):.1f}%")
    
    if tester.tests_passed == tester.tests_run:
        print("✅ All tests passed!")
        return 0
    else:
        print(f"❌ {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())