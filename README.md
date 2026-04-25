# ⛓️ CertiChain AI — NFT Certificate Platform

> **Hackathon-ready** | Blockchain-secured | AI-verified | Futuristic UI

CertiChain AI is a full-stack platform for generating, minting, and verifying NFT-backed certificates. Teachers upload a CSV → certificates are auto-generated → minted as ERC-721 NFTs on Polygon → anyone can verify with a QR code or search bar.

---

## 🚀 Quick Start (Local Dev — 5 minutes)

### Prerequisites
- Node.js 18+ 
- MongoDB (local or Atlas)
- Python 3.9+ (for AI service, optional)

### 1. Clone & Install

```bash
# Frontend
cd frontend && npm install

# Backend
cd ../backend && npm install

# AI Service (optional)
cd ../ai-service && pip install -r requirements.txt
```

### 2. Configure Environment

```bash
# Backend (already configured for demo)
cp backend/.env.example backend/.env

# Frontend
echo "NEXT_PUBLIC_API_URL=http://localhost:5000/api" > frontend/.env.local
```

### 3. Start Everything

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev
# Starts on http://localhost:5000
# Auto-seeds: teacher@dut.edu / teacher123
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
# Opens http://localhost:3000
```

**Terminal 3 — AI Service (optional):**
```bash
cd ai-service
uvicorn main:app --reload --port 8001
```

---

## 🐳 Docker (Full Stack)

```bash
docker-compose up -d
# Frontend: http://localhost:3000
# Backend:  http://localhost:5000
# AI:       http://localhost:8001
```

---

## 🎯 Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Teacher | `teacher@dut.edu` | `teacher123` |

---

## 📋 Features

| Feature | Status |
|---------|--------|
| 🎓 CSV Bulk Certificate Generation | ✅ Complete |
| ⛓️ NFT Minting (Polygon + Demo) | ✅ Complete |
| 🤖 AI Fraud Detection | ✅ Complete |
| 🔍 Public Certificate Search | ✅ Complete |
| 📱 QR Code Verification | ✅ Complete |
| 👨‍🏫 Teacher Dashboard | ✅ Complete |
| 📊 Analytics Dashboard | ✅ Complete |
| 🏛️ Multi-institution Support | ✅ Complete |
| 📧 Email Certificates | ✅ Optional |
| 🌐 IPFS Storage | ✅ NFT.Storage + Mock |
| 🔐 Role-based Auth | ✅ Complete |

---

## ⛓️ Blockchain Setup (Real Mode)

1. Get testnet MATIC from [faucet.polygon.technology](https://faucet.polygon.technology)
2. Get RPC URL from [Alchemy](https://alchemy.com) or [Infura](https://infura.io)
3. Add to `blockchain/.env`:
   ```env
   PRIVATE_KEY=your_wallet_private_key
   POLYGON_MUMBAI_RPC=https://polygon-mumbai.g.alchemy.com/v2/YOUR_KEY
   ```
4. Deploy contract:
   ```bash
   cd blockchain
   npx hardhat run scripts/deploy.ts --network polygonMumbai
   ```
5. Copy `CONTRACT_ADDRESS` to `backend/.env` and set `DEMO_MODE=false`

---

## 🤖 Real AI Mode

Uncomment in `ai-service/requirements.txt`:
```
easyocr>=1.7.0
opencv-python-headless>=4.8.0
```

Then set `AI_MOCK_MODE=false` in `backend/.env`.

---

## 📁 Project Structure

```
certichain-ai/
├── frontend/          # Next.js 16 (App Router)
│   ├── app/
│   │   ├── page.tsx              # Homepage + Search
│   │   ├── dashboard/            # Teacher Dashboard
│   │   ├── verify/               # AI Verification
│   │   ├── certificate/[id]/     # Public Cert Page
│   │   ├── analytics/            # Analytics
│   │   └── auth/                 # Login / Register
│   └── components/
│       ├── ParticleBackground    # Animated particles
│       └── Navbar
│
├── backend/           # Node.js + Express + TypeScript
│   └── src/
│       ├── routes/               # auth, certs, upload, search, verify
│       ├── services/             # csv, generator, ipfs, blockchain, email
│       └── models/               # User, Certificate, Institution
│
├── blockchain/        # Hardhat + Solidity
│   └── contracts/
│       └── CertiChain.sol        # ERC-721 + batchMint + revoke
│
├── ai-service/        # Python FastAPI
│   └── main.py                   # OCR + fraud detection
│
└── docker-compose.yml
```

---

## 🔌 API Reference

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/login` | No | Login |
| POST | `/api/auth/register` | No | Register |
| GET | `/api/search?q=` | No | **Public search** |
| GET | `/api/certificates/:id` | No | **Public cert view** |
| POST | `/api/upload/csv` | Teacher | Bulk CSV upload |
| GET | `/api/upload/job/:id` | Teacher | Job status poll |
| POST | `/api/verify/ai` | No | AI verification |
| POST | `/api/certificates/:id/revoke` | Teacher | Revoke cert |
| GET | `/api/certificates/stats/overview` | Teacher | Analytics |

---

## 📦 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 16, Vanilla CSS, Canvas API |
| Backend | Node.js, Express, TypeScript, Mongoose |
| Database | MongoDB |
| Blockchain | Solidity, Hardhat, ethers.js v6 |
| Network | Polygon Mumbai Testnet |
| Storage | IPFS via NFT.Storage / Pinata |
| AI | Python FastAPI, EasyOCR, OpenCV |
| Auth | JWT + bcrypt |
| Containers | Docker + Docker Compose |

---

## 🌐 Deployment

### Frontend → Vercel
```bash
cd frontend && npx vercel --prod
```

### Backend → Railway
1. Connect GitHub repo to Railway
2. Set root directory to `backend/`
3. Add all env vars from `.env.example`

### AI Service → Render
1. Connect GitHub repo  
2. Set root to `ai-service/`
3. Build: `pip install -r requirements.txt`
4. Start: `uvicorn main:app --host 0.0.0.0 --port $PORT`

---

## 🏆 Built for Hackathons

- **Demo mode**: Everything works without real blockchain/IPFS keys
- **Auto-seeded**: Demo teacher account created on first run  
- **Fast**: CSV → NFTs in seconds (demo mode)
- **Impressive UI**: Dark blue futuristic glassmorphism

---

*Built with ❤️ by CertiChain AI Team*
