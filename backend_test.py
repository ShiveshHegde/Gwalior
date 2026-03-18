#!/usr/bin/env python3

import requests
import sys
import json
import uuid
from datetime import datetime
from typing import Dict, Any

class VaultPeerAPITester:
    def __init__(self, base_url="https://private-vault-54.preview.emergentagent.com"):
        self.base_url = base_url.rstrip('/')
        self.session = requests.Session()
        self.session.headers.update({'Content-Type': 'application/json'})
        
        self.tests_run = 0
        self.tests_passed = 0
        self.user_token = None
        self.provider_token = None
        self.test_listing_id = None
        self.test_contract_id = None

    def run_test(self, name: str, method: str, endpoint: str, expected_status: int, 
                 data: Dict[Any, Any] = None, headers: Dict[str, str] = None, use_auth: bool = False):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint.lstrip('/')}"
        test_headers = self.session.headers.copy()
        if headers:
            test_headers.update(headers)
        if use_auth and self.user_token:
            test_headers['Authorization'] = f'Bearer {self.user_token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {method} {url}")
        
        try:
            if method == 'GET':
                response = self.session.get(url, headers=test_headers)
            elif method == 'POST':
                response = self.session.post(url, json=data, headers=test_headers)
            elif method == 'PATCH':
                response = self.session.patch(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = self.session.delete(url, headers=test_headers)
            else:
                print(f"❌ Unsupported method: {method}")
                return False, {}

            print(f"   Status: {response.status_code}")
            
            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed")
                response_data = {}
                if response.text:
                    try:
                        response_data = response.json()
                    except json.JSONDecodeError:
                        response_data = {"raw": response.text}
                return True, response_data
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                if response.text:
                    print(f"   Response: {response.text[:200]}...")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_health_check(self):
        """Test basic health endpoints"""
        print("=" * 60)
        print("TESTING HEALTH & BASIC ENDPOINTS")
        print("=" * 60)
        
        # Test root endpoint
        self.run_test("API Root", "GET", "/", 200)
        
        # Test health endpoint
        self.run_test("Health Check", "GET", "/health", 200)

    def test_auth_flow(self):
        """Test complete authentication flow"""
        print("\n" + "=" * 60)
        print("TESTING AUTHENTICATION FLOW")
        print("=" * 60)
        
        # Test user registration
        test_email = f"test_user_{uuid.uuid4().hex[:8]}@example.com"
        test_password = "TestPassword123!"
        
        register_data = {
            "email": test_email,
            "password": test_password,
            "name": "Test User",
            "role": "both"
        }
        
        success, response = self.run_test("User Registration", "POST", "/auth/register", 200, register_data)
        if success and 'access_token' in response:
            self.user_token = response['access_token']
            print(f"   Registered user: {response['user']['name']} ({response['user']['role']})")
        
        # Test user login
        login_data = {
            "email": test_email,
            "password": test_password
        }
        
        success, response = self.run_test("User Login", "POST", "/auth/login", 200, login_data)
        if success and 'access_token' in response:
            print(f"   Logged in as: {response['user']['name']}")
        
        # Test me endpoint
        self.run_test("Get Current User", "GET", "/auth/me", 200, use_auth=True)
        
        # Test invalid credentials
        bad_login = {
            "email": test_email,
            "password": "wrong_password"
        }
        self.run_test("Invalid Login", "POST", "/auth/login", 401, bad_login)

    def test_listings_crud(self):
        """Test storage listings CRUD operations"""
        print("\n" + "=" * 60)
        print("TESTING LISTINGS CRUD")
        print("=" * 60)
        
        # Test get listings (no auth)
        self.run_test("Get All Listings", "GET", "/listings", 200)
        
        # Test create listing (needs auth)
        if not self.user_token:
            print("⚠️  Skipping listing creation - no auth token")
            return
            
        listing_data = {
            "total_gb": 100.0,
            "price_per_gb_monthly": 2.50,
            "region": "North America", 
            "description": "Test storage listing with fast SSD",
            "bandwidth_cap_mbps": 500
        }
        
        success, response = self.run_test("Create Listing", "POST", "/listings", 200, listing_data, use_auth=True)
        if success and 'id' in response:
            self.test_listing_id = response['id']
            print(f"   Created listing: {response['id']}")
        
        # Test get specific listing
        if self.test_listing_id:
            self.run_test("Get Listing by ID", "GET", f"/listings/{self.test_listing_id}", 200)
        
        # Test get my listings
        self.run_test("Get My Listings", "GET", "/provider/listings", 200, use_auth=True)

    def test_contracts_flow(self):
        """Test storage contract creation and management"""
        print("\n" + "=" * 60)
        print("TESTING CONTRACTS FLOW")
        print("=" * 60)
        
        if not self.test_listing_id or not self.user_token:
            print("⚠️  Skipping contracts - missing listing or auth token")
            return
            
        # Test create contract
        contract_data = {
            "listing_id": self.test_listing_id,
            "allocated_gb": 10.0
        }
        
        success, response = self.run_test("Create Contract", "POST", "/contracts", 200, contract_data, use_auth=True)
        if success and 'id' in response:
            self.test_contract_id = response['id']
            print(f"   Created contract: {response['id']}")
        
        # Test get contracts
        self.run_test("Get My Contracts", "GET", "/contracts", 200, use_auth=True)
        
        # Test get specific contract
        if self.test_contract_id:
            self.run_test("Get Contract by ID", "GET", f"/contracts/{self.test_contract_id}", 200, use_auth=True)

    def test_payment_flow(self):
        """Test payment integration"""
        print("\n" + "=" * 60)
        print("TESTING PAYMENT INTEGRATION")
        print("=" * 60)
        
        if not self.test_contract_id or not self.user_token:
            print("⚠️  Skipping payment tests - missing contract or auth token")
            return
        
        # Test create checkout session
        payment_data = {
            "contract_id": self.test_contract_id,
            "origin_url": "https://example.com"
        }
        
        success, response = self.run_test("Create Checkout Session", "POST", "/payments/create-checkout", 200, payment_data, use_auth=True)
        if success and 'checkout_url' in response:
            print(f"   Checkout URL generated: {response['checkout_url'][:50]}...")
        
    def test_file_operations(self):
        """Test file upload/download operations"""
        print("\n" + "=" * 60)
        print("TESTING FILE OPERATIONS")
        print("=" * 60)
        
        if not self.test_contract_id or not self.user_token:
            print("⚠️  Skipping file tests - missing contract or auth token")
            return
        
        # Test get files for contract (should be empty initially)
        self.run_test("Get Files for Contract", "GET", f"/files/{self.test_contract_id}", 200, use_auth=True)
        
        # Test file upload
        file_data = {
            "contract_id": self.test_contract_id,
            "filename": "test_document.txt",
            "encrypted_filename": "encrypted_test_doc_123.vault",
            "size_bytes": 1024,
            "mime_type": "text/plain",
            "encryption_iv": "YWJjZGVmZ2hpams=",  # base64 encoded IV
            "checksum": "sha256_hash_placeholder",
            "encrypted_content": "ZW5jcnlwdGVkX2NvbnRlbnRfZGF0YQ=="  # base64 encoded encrypted content
        }
        
        success, response = self.run_test("Upload File", "POST", "/files", 200, file_data, use_auth=True)
        test_file_id = response.get('id') if success else None
        
        # Test file download
        if test_file_id:
            self.run_test("Download File", "GET", f"/files/{self.test_contract_id}/{test_file_id}/download", 200, use_auth=True)

    def test_dashboard_stats(self):
        """Test dashboard statistics endpoints"""
        print("\n" + "=" * 60)
        print("TESTING DASHBOARD STATS")
        print("=" * 60)
        
        if not self.user_token:
            print("⚠️  Skipping stats tests - no auth token")
            return
            
        # Test provider stats
        self.run_test("Get Provider Stats", "GET", "/provider/stats", 200, use_auth=True)
        
        # Test provider earnings
        self.run_test("Get Provider Earnings", "GET", "/provider/earnings", 200, use_auth=True)
        
        # Test client stats
        self.run_test("Get Client Stats", "GET", "/client/stats", 200, use_auth=True)

    def run_all_tests(self):
        """Run complete test suite"""
        start_time = datetime.now()
        print("🚀 Starting VaultPeer API Test Suite")
        print(f"   Base URL: {self.base_url}")
        print(f"   Started: {start_time.isoformat()}")
        
        try:
            # Run test suites in order
            self.test_health_check()
            self.test_auth_flow()
            self.test_listings_crud()
            self.test_contracts_flow()
            self.test_payment_flow()
            self.test_file_operations()
            self.test_dashboard_stats()
            
        except KeyboardInterrupt:
            print("\n⚠️  Test suite interrupted by user")
        except Exception as e:
            print(f"\n💥 Test suite failed with error: {e}")
        
        # Print summary
        end_time = datetime.now()
        duration = (end_time - start_time).total_seconds()
        
        print("\n" + "=" * 60)
        print("TEST SUMMARY")
        print("=" * 60)
        print(f"📊 Tests run: {self.tests_run}")
        print(f"✅ Tests passed: {self.tests_passed}")
        print(f"❌ Tests failed: {self.tests_run - self.tests_passed}")
        print(f"📈 Success rate: {(self.tests_passed / self.tests_run * 100):.1f}%" if self.tests_run > 0 else "0%")
        print(f"⏱️  Duration: {duration:.2f} seconds")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            print("💔 Some tests failed")
            return 1

def main():
    """Main entry point"""
    if len(sys.argv) > 1:
        base_url = sys.argv[1]
    else:
        base_url = "https://private-vault-54.preview.emergentagent.com"
    
    tester = VaultPeerAPITester(base_url)
    return tester.run_all_tests()

if __name__ == "__main__":
    exit_code = main()
    sys.exit(exit_code)