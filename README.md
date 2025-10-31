# 🌱 Verdant — Decentralized Crop Insurance for a Resilient Future

## 🏆 Hedera Hackathon Submission

**Project Track:** DLT for Operations

### 📋 Hackathon Resources
- 🎯 **Pitch Deck:** [View Presentation](https://drive.google.com/file/d/1KQ2HT_hNxrjS3B9G3CKF3FQxsRkVpfLn/view?usp=sharing)
- 🏅 **Certification Link:** [Hedera Certification](https://drive.google.com/file/d/1C3Qrd6yuVoZu-PKJf2RS_00bnNhshSnP/view?usp=sharing)

---

<div align="center">

**Decentralized crop insurance platform powered by Hedera blockchain**

<p align="center">
  <img src="https://raw.githubusercontent.com/razr12/verdant/main/frontend/public/logo-full.png" width="600" alt="Verdant" />
</p>
<p align="center">
  <img src="https://raw.githubusercontent.com/razr12/verdant/main/frontend/public/Built_on_Hedera_Black.png" width="150" alt="Built on Hedera" />
</p>

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18+-blue.svg)](https://reactjs.org/)
[![Hedera](https://img.shields.io/badge/Hedera-Testnet-purple.svg)](https://hedera.com/)

[🚀 Quick Start](#-quick-start) • [🔗 Hedera Integration](#-hedera-integration-summary) • [🏗️ Architecture](#️-architecture) • [🆔 Deployed IDs](#-deployed-hedera-ids)

</div>

---

## 🌟 Overview

Verdant is a decentralized crop insurance platform built on Hedera. Insurers create on-chain insurance policies, and farmers purchase NFT-backed coverage. All logic — policy creation, purchase, escrow deposits, and payouts — is executed via Hedera Smart Contract Service (HSCS). Weather data from public APIs automatically triggers payouts, and weather trigger events are immutably logged via Hedera Consensus Service (HCS). Policy metadata is stored on Hedera File Service (HFS).

### ✨ Key Features

- NFT-Based Policies — each policy is a verifiable NFT on HTS  
- Smart-Contract Escrow — insurers deposit coverage; payouts are fully automated  
- Weather Triggers — rainfall, wind, and temperature from APIs activate payouts  
- Transparent Records — weather events logged via Hedera Consensus Service (HCS)  
- Low-Cost & Sustainable — HBAR transactions cost fractions of a cent  
- Dual Dashboards — separate minimalist dashboards for insurers and farmers  
- Wallet-Based Auth — login via HashPack/HashConnect

---

## 🔗 Hedera Integration Summary

### 🪙 Hedera Token Service (HTS)
HTS tokenizes insurance products as NFT collections. Each policy purchase mints an NFT to the farmer’s wallet. Predictable, low fees make policy issuance cost-effective.

**Transactions Used:**
- `TokenCreateTransaction` — create NFT collection for new policy type  
- `TokenMintTransaction` — mint NFT to farmer after purchase  
- `TokenAssociateTransaction` — associate NFT with farmer account  
- `TransferTransaction` — transfer premiums and coverage

**Why HTS?** Predictable ~$0.001 fees make NFT-based insurance scalable and accessible.

### 📁 Hedera File Service (HFS)
Stores structured JSON policy metadata, including region, crop, duration, weather triggers and thresholds, coverage amount, premium, policy ID, and linked NFT/contract references.

**Transactions Used:**
- `FileCreateTransaction` — store policy metadata and terms  
- `FileAppendTransaction` — append/update JSON data

**Why HFS?** Low-cost immutable storage (~$0.0001/KB) for transparent policy documentation.

### 🧾 Hedera Consensus Service (HCS)
Used to immutably log weather data and trigger events fetched from APIs (OpenWeather & Open‑Meteo). Each message contains `{timestamp, region, crop, triggerType, measuredValue, sourceAPI}`. Operational events (activation, claims, payouts) are handled via smart contracts and visible on mirror nodes.

**Transactions Used:**
- `TopicCreateTransaction` — create topics for weather data streams  
- `ConsensusMessageSubmitTransaction` — publish weather observations and triggers

**Why HCS?** Predictable low cost (~$0.0001/message) enables transparent, regulator-friendly audit logs.

### ⚙️ Hedera Smart Contracts (HSCS)
Smart contracts manage the full insurance lifecycle:

1. Policy Creation — insurer creates a policy and locks the coverage deposit  
2. Purchase — farmer pays premium in HBAR; NFT is minted and owned by the farmer  
3. Payout — automated payout when weather triggers occur per policy thresholds

**Transactions Used:**
- `ContractCreateTransaction`  
- `ContractExecuteTransaction`

**Why HSCS?** Low fees and fast finality enable fair, automated micro‑payouts for smallholder farmers.

**Integration Tooling:** Hedera SDK for network operations and `ethers.js` for contract interactions.

---

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │    Backend      │    │   Database      │
│   (React)       │◄──►│   (Node.js)     │◄──►│  (PostgreSQL)   │
│                 │    │                 │    │                 │
│ • Farmer Portal │    │ • REST API      │    │ • User Data     │
│ • Insurer Portal│    │ • Auth Service  │    │ • Policy Data   │
│ • HashPack      │    │ • Policy Logic  │    │ • Claims Data   │
│   Wallet        │    │ • Hedera SDK    │    │ • Transactions  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │
         │                       ▼
         │              ┌─────────────────┐
         │              │  Hedera Network │
         │              │   (Testnet)     │
         │              │                 │
         └─────────────►│ ┌─────────────┐ │
                        │ │     HTS     │ │◄── Policy NFT Collections
                        │ │  (Tokens)   │ │◄── Individual Policy NFTs
                        │ └─────────────┘ │
                        │                 │
                        │ ┌─────────────┐ │
                        │ │     HFS     │ │◄── Policy Metadata
                        │ │   (Files)   │ │◄── Weather Data
                        │ └─────────────┘ │
                        │                 │
                        │ ┌─────────────┐ │
                        │ │    HSCS     │ │◄── Premium Transfers
                        │ │ (Contracts) │ │◄── Coverage Deposits
                        │ └─────────────┘ │◄── Automated Payouts
                        └─────────────────┘
                                 │
                                 ▼
                        ┌─────────────────┐
                        │ Mirror Nodes    │
                        │                 │
                        │ • Transaction   │
                        │   History       │
                        │ • Account Info  │
                        │ • Token Data    │
                        └─────────────────┘
```

### Data Flow
1. Insurer creates a policy → backend interacts with smart contracts and HTS  
2. Contract locks the coverage deposit and generates identifiers  
3. Farmer purchases the policy → premium in HBAR, NFT minted to wallet  
4. Weather trigger detected via HCS → message with trigger data  
5. Smart contract executes payout → event visible on mirror nodes  
6. Policy metadata/documents stored on HFS

---

## 💻 Technology Stack

**Frontend**
- React + TailwindCSS  
 - HashConnect / HashPack integration

**Backend**
- Node.js + Express  
- PostgreSQL + Prisma ORM  
- OpenWeather + Open‑Meteo APIs

**Blockchain**
- Hedera Token Service (HTS)  
- Hedera Smart Contracts (HSCS)  
- Hedera Consensus Service (HCS)  
- Hedera File Service (HFS)  
- Hedera SDK + ethers.js


## 🚀 Quick Start

### Prerequisites

- **Node.js** (v18+) - [Download here](https://nodejs.org/)
- **PostgreSQL** (v12+) - [Download here](https://www.postgresql.org/download/)
- **HashPack Wallet** - [Install extension](https://www.hashpack.app/)
- **Hedera Testnet Account** - [Get testnet HBAR](https://portal.hedera.com/)

### ⚡ Installation (5 minutes)

1. **Clone and navigate**
   ```bash
   git clone https://github.com/razr12/verdant.git
   cd verdant
   ```

2. **Install all dependencies**
   ```bash
   npm install
   ```

3. **Quick environment setup**
   ```bash
   # Copy example files
   cp .env.example .env
   cp backend/.env.example backend/.env
   ```

4. **Configure environment (2 minutes)**
   
   **Backend `.env`:**
    ```bash
    # Database (Quick PostgreSQL setup)
    DATABASE_URL="postgresql://postgres:password@localhost:5432/verdant"
    
    # Hedera Testnet (Use your credentials)
    HEDERA_NETWORK=testnet
    HEDERA_OPERATOR_ID=0.0.YOUR_ACCOUNT_ID
    HEDERA_OPERATOR_KEY=YOUR_PRIVATE_KEY
    
    # JWT Secret
    JWT_SECRET="your_jwt_secret_here"
    
    # API Config
    PORT=3001
    CORS_ORIGIN="http://localhost:3000"
    
    # Weather Providers
    OPENWEATHER_API_KEY=your_openweather_api_key  
    OPENMETEO_ENABLED=true                      
    ```

5. **Database setup**
   ```bash
   npm run db:setup
   ```

6. **Start application (1 command)**
   ```bash
   npm run dev
   ```

### 🎯 Access Points
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001

### 🔐 Judge Access Setup

**For Hackathon Judges**: 
- Test credentials provided in DoraHacks submission notes
- Use HashPack with provided testnet account
- Admin access via credentials in submission

### ⚠️ Security Notes
- ✅ No private keys in repository
- ✅ Example config files provided
- ✅ Test credentials via DoraHacks submission only

## 📖 Documentation

### 🎯 User Roles

#### 👨‍🌾 Farmers
- **Dashboard**: View policy status, claims, and notifications
- **Buy Policy**: Browse and purchase insurance policies
- **My Policies**: Manage purchased policies
- **Claims**: Submit and track insurance claims
- **Payouts**: View payout history

#### 🏢 Insurance Companies
- **Dashboard**: Monitor portfolio performance and metrics
- **Create Policy**: Design and deploy new insurance products
- **Policies**: Manage policy portfolio
- **Farmers**: View farmer analytics and engagement
- **Finances**: Track revenue and transactions

### 🔄 Core Workflows

#### Policy Creation (Insurer)
1. Insurer fills out policy details (coverage, premium, terms)
2. System creates NFT collection on Hedera
3. Policy metadata stored on HFS
4. Insurer deposits coverage amount
5. Policy becomes available for purchase

#### Policy Purchase (Farmer)
1. Farmer browses available policies
2. Selects suitable policy and pays premium
3. NFT minted to farmer's wallet
4. Policy becomes active

### 🛠️ Available Scripts

```bash
# Development
npm run dev              # Start both frontend and backend
npm run dev:backend      # Start backend only
npm run dev:frontend     # Start frontend only

# Building
npm run build           # Build frontend for production

# Testing
npm run test            # Run all tests
npm run test:backend    # Run backend tests

# Database
npm run setup:db        # Run database migrations

# Environment
cd backend && npm run create-env  # Create .env template
cd backend && npm run check-env   # Validate environment
```

---

## 🔧 API Reference

### Authentication Endpoints
- `POST /api/auth/nonce` - Request signing nonce
- `POST /api/auth/verify` - Verify signed message
- `POST /api/auth/register-wallet` - Complete registration

### Policy Endpoints
- `GET /api/policies` - List all policies
- `POST /api/policies/sdk/create` - Create policy (SDK)
- `POST /api/policies/verify-deposit` - Verify coverage deposit
- `GET /api/policies/available` - Get available policies
- `POST /api/policies/contract/purchase/:id` - Purchase policy

### Dashboard Endpoints
- `GET /api/dashboard/stats` - Get dashboard statistics

---

## 🏗️ Project Structure

```
verdant/
├── 📁 frontend/          # React frontend application
│   ├── 📁 src/
│   │   ├── 📁 components/    # Reusable UI components
│   │   ├── 📁 pages/         # Page components
│   │   ├── 📁 services/      # API and blockchain services
│   │   └── 📁 utils/         # Utility functions
│   └── 📁 public/        # Static assets
├── 📁 backend/           # Node.js backend API
│   ├── 📁 contracts/        # Smart contracts
│   ├── 📁 src/
│   │   ├── 📁 controllers/   # Route controllers
│   │   ├── 📁 services/      # Business logic
│   │   ├── 📁 models/        # Database models
│   │   └── 📁 routes/        # API routes
│   ├── 📁 prisma/        # Database schema and migrations
│   └── 📁 scripts/       # Utility scripts
└── 📄 ecosystem.config.js   # PM2 configuration
```

---

## 🆔 Deployed Hedera IDs

- `Policy Escrow Contract` (Testnet): `0.0.6795463`  
- `HCS Topic (Weather Logs)` (Testnet): `0.0.7168545`  
- `Example Policy NFT`: created per policy (ID available via API/UI)

---

## 🔒 Security

- **Wallet-based Authentication**: No password storage, uses cryptographic signatures
- **JWT Tokens**: Secure API authentication
- **Environment Variables**: Sensitive data stored in environment files
- **CORS Protection**: Configured for specific origins
- **Input Validation**: All API inputs validated and sanitized

> ⚠️ **Important**: Never commit your `.env` file or private keys to version control.

---

## 🚀 Deployment

### Production Build
```bash
# Build frontend
npm run build

# The built files will be in frontend/build/
```

### Environment Setup
1. Set up production PostgreSQL database
2. Configure production environment variables
3. Set `HEDERA_NETWORK=mainnet` for mainnet deployment
4. Update `CORS_ORIGIN` to your production domain

---

