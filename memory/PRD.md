# VaultPeer - Product Requirements Document

## Overview
VaultPeer is a peer-to-peer marketplace for decentralized encrypted storage. Users with spare hard drive space can sell it to others who need secure, private cloud storage with zero-knowledge encryption.

## Original Problem Statement
Build a decentralized encrypted storage marketplace web application where:
- Providers list spare storage space for sale
- Clients browse, purchase, and use encrypted cloud storage
- All files are AES-256 encrypted client-side before upload
- Stripe payments with 15% platform commission
- Dark Vault aesthetic ("Your spare drive. Someone else's safe.")

## Architecture

### Tech Stack
- **Frontend**: React 18 + Tailwind CSS + Framer Motion
- **Backend**: FastAPI (Python)
- **Database**: MongoDB
- **Authentication**: JWT tokens (24hr expiry)
- **Payments**: Stripe via emergentintegrations
- **Encryption**: Web Crypto API (AES-256-GCM)

### Key Components
```
/app/
├── backend/
│   └── server.py          # FastAPI app with all API endpoints
├── frontend/
│   └── src/
│       ├── pages/         # React page components
│       ├── context/       # Auth context
│       ├── utils/         # API client, encryption utilities
│       └── components/ui/ # Shadcn UI components
```

## User Personas

### Provider
- PC gamers, developers with spare storage
- Age 20-45, tech-savvy
- Motivated by passive income
- Needs: Easy listing creation, earnings tracking, uptime monitoring

### Client
- Privacy-conscious professionals (lawyers, journalists)
- Freelancers storing sensitive client work
- Age 22-55, values privacy and affordability
- Needs: Secure storage, easy file management, encryption confidence

## Core Requirements (Static)

### MVP Features
1. ✅ User authentication (register/login with role selection)
2. ✅ Provider storage listings (CRUD operations)
3. ✅ Marketplace browsing with filters
4. ✅ Storage purchase flow with Stripe
5. ✅ File upload with AES-256 client-side encryption
6. ✅ File download with decryption
7. ✅ Provider and client dashboards
8. ✅ Earnings tracking for providers
9. ✅ Storage usage analytics

### Security Features
1. ✅ AES-256-GCM encryption (client-side)
2. ✅ Zero-knowledge protocol (server never sees plaintext)
3. ✅ JWT authentication with secure token handling
4. ✅ Password hashing with bcrypt

## What's Been Implemented

### March 2026 - Initial MVP
- Complete auth system with provider/client/both roles
- Storage listings CRUD with pricing, region, bandwidth
- Marketplace with search, sort, and filter capabilities
- Stripe checkout integration with payment status polling
- Real AES-256-GCM encryption using Web Crypto API
- File upload/download with encryption/decryption
- Provider dashboard with earnings, clients, uptime stats
- Client dashboard with storage usage, file counts
- Dark Vault UI theme (Cabinet Grotesk + DM Mono fonts)
- Responsive design for desktop/tablet/mobile

## Prioritized Backlog

### P0 - Critical (Next Sprint)
- [ ] Multi-provider redundancy (erasure coding)
- [ ] Key backup/recovery with BIP39 mnemonic
- [ ] Proof of Storage challenges
- [ ] Auto-sync folders feature

### P1 - High Priority
- [ ] Share links (time-limited file sharing)
- [ ] Offline access mode (local caching)
- [ ] Version history for files
- [ ] Provider reputation/review system

### P2 - Medium Priority
- [ ] Bandwidth throttling controls
- [ ] Drive health monitoring (SMART data)
- [ ] Email notifications
- [ ] Dispute resolution system

### P3 - Nice to Have
- [ ] Desktop app (Electron)
- [ ] P2P direct connections (libp2p)
- [ ] Kernel-level vault locking
- [ ] Mobile app

## Next Tasks
1. Implement key backup/recovery with 12-word mnemonic
2. Add file sharing with time-limited links
3. Build out proof-of-storage challenge system
4. Add email notifications for payments and storage events
5. Implement provider review/rating system

## Test Coverage
- Backend API: 94.7% success rate
- Frontend UI: 95% success rate
- Overall: 95% functional

## API Endpoints Reference
```
POST   /api/auth/register          - Create account
POST   /api/auth/login             - Login
GET    /api/auth/me                - Get current user

POST   /api/listings               - Create listing (provider)
GET    /api/listings               - List all listings
GET    /api/listings/{id}          - Get listing details
PATCH  /api/listings/{id}/status   - Update listing status

POST   /api/contracts              - Create storage contract
GET    /api/contracts              - Get user contracts
GET    /api/contracts/{id}         - Get contract details

POST   /api/files                  - Upload encrypted file
GET    /api/files/{contract_id}    - List files in contract
GET    /api/files/{cid}/{fid}/download - Download file
DELETE /api/files/{cid}/{fid}      - Delete file

POST   /api/payments/create-checkout - Create Stripe session
GET    /api/payments/status/{id}   - Check payment status
POST   /api/webhook/stripe         - Stripe webhook

GET    /api/provider/stats         - Provider dashboard stats
GET    /api/provider/earnings      - Provider earnings history
GET    /api/client/stats           - Client storage stats
```
