# CertiChain AI — Implementation Plan

## Overview

CertiChain AI is a full-stack, blockchain-backed certificate generation and verification platform targeting hackathon demos. It combines:

- **NFT minting** (Polygon Mumbai testnet) for tamper-proof certificates
- **AI verification** (OCR + anomaly detection) to detect fakes
- **CSV bulk upload** for instant certificate generation
- **Public search** (no login) for anyone to verify a certificate
- **Futuristic dark-blue glassmorphism UI**

---

## Architecture Overview

```
┌─────────────────────────────────────┐
│         Next.js Frontend            │
│  (Public Search, Teacher Dashboard, │
│   Student Portal, Verification UI)  │
└──────────────┬──────────────────────┘
               │ REST API / WebSockets
┌──────────────▼──────────────────────┐
│       Node.js / Express Backend     │
│  (Auth, CSV Parser, Certificate     │
│   Generator, QR, Email, Analytics)  │
└──┬──────────┬──────────┬────────────┘
   │          │          │
   ▼          ▼          ▼
MongoDB    IPFS      Python AI Service
           (NFT      (OCR + Fraud
          metadata)   Detection)
               │
        ┌──────▼──────┐
        │  Solidity   │
        │  Smart      │
        │  Contract   │
        │ (Polygon    │
        │  Testnet)   │
        └─────────────┘
```

---

## Project Structure

```
d:\Aman\nft\
├── frontend/               # Next.js 14 App Router
│   ├── app/
│   │   ├── page.tsx                  # Homepage + Public Search
│   │   ├── dashboard/page.tsx        # Teacher Dashboard
│   │   ├── student/[id]/page.tsx     # Student Certificate View
│   │   ├── verify/page.tsx           # AI Verification Upload
│   │   ├── certificate/[id]/page.tsx # Public Certificate Page (QR target)
│   │   └── analytics/page.tsx        # Analytics Dashboard
│   ├── components/
│   │   ├── ui/                       # Reusable UI (cards, buttons, modals)
│   │   ├── ParticleBackground.tsx    # Animated background
│   │   ├── SearchBar.tsx
│   │   ├── CertificateCard.tsx
│   │   ├── CSVUploader.tsx
│   │   ├── NFTMintProgress.tsx
│   │   └── VerificationResult.tsx
│   ├── styles/global.css             # Dark blue futuristic theme
│   └── lib/                          # API clients, utils
│
├── backend/                # Node.js + Express
│   ├── src/
│   │   ├── routes/
│   │   │   ├── auth.ts
│   │   │   ├── certificates.ts
│   │   │   ├── upload.ts
│   │   │   ├── search.ts
│   │   │   └── analytics.ts
│   │   ├── services/
│   │   │   ├── csvParser.ts
│   │   │   ├── certificateGenerator.ts   # PDF/Canvas generation
│   │   │   ├── ipfsService.ts            # Pinata/NFT.Storage
│   │   │   ├── blockchainService.ts      # ethers.js + contract
│   │   │   ├── qrService.ts
│   │   │   └── emailService.ts
│   │   ├── models/                        # Mongoose schemas
│   │   │   ├── User.ts
│   │   │   ├── Certificate.ts
│   │   │   └── Institution.ts
│   │   └── middleware/
│   ├── uploads/                           # Temp CSV/PDF storage
│   └── templates/                         # Certificate HTML templates
│
├── blockchain/             # Hardhat project
│   ├── contracts/
│   │   └── CertiChain.sol                # ERC-721 + batch mint
│   ├── scripts/
│   │   ├── deploy.ts
│   │   └── mint.ts
│   └── hardhat.config.ts
│
└── ai-service/             # Python FastAPI
    ├── main.py                            # FastAPI app
    ├── ocr_engine.py                      # Tesseract / EasyOCR
    ├── fraud_detector.py                  # Anomaly detection
    └── requirements.txt
```

---

## Proposed Changes

### Phase 1 — Blockchain Smart Contract

#### [NEW] `blockchain/contracts/CertiChain.sol`
- ERC-721 NFT contract
- `batchMint(address[] recipients, string[] tokenURIs)` for gas efficiency
- `revokeCertificate(uint256 tokenId)` with event emission
- On-chain: tokenId → IPFS metadata URI mapping
- Owner-only minting (institution wallet)

#### [NEW] `blockchain/hardhat.config.ts`
- Polygon Mumbai testnet config
- ethers v6 + TypeScript support

#### [NEW] `blockchain/scripts/deploy.ts`
- Deploy script + save contract address to `deployed.json`

---

### Phase 2 — Backend (Node.js + Express + TypeScript)

#### [NEW] `backend/src/models/Certificate.ts`
```
Fields: studentName, enrollmentNo, course, grade, issueDate,
        institutionId, tokenId, ipfsHash, txHash, qrCode,
        status (active/revoked), certificateHash
```

#### [NEW] `backend/src/models/User.ts`
- Roles: `teacher | admin | student`
- Institution linkage

#### [NEW] `backend/src/services/csvParser.ts`
- `multer` for file upload
- `csv-parse` for parsing
- Validates required columns: Name, Enrollment, Course, Grade, Date

#### [NEW] `backend/src/services/certificateGenerator.ts`
- Uses `canvas` or `puppeteer` + HTML template → PDF/PNG
- Embeds QR code, student data, institution branding
- Returns buffer for IPFS upload

#### [NEW] `backend/src/services/ipfsService.ts`
- Pinata SDK to upload certificate image + JSON metadata
- Returns `ipfs://...` URI for NFT tokenURI

#### [NEW] `backend/src/services/blockchainService.ts`
- `ethers.js` to call `batchMint` on deployed contract
- Stores tx hash + token IDs in MongoDB

#### [NEW] `backend/src/services/qrService.ts`
- `qrcode` npm package
- Generates QR → `https://certichain.app/certificate/{certId}`

#### [NEW] `backend/src/routes/upload.ts`
- `POST /api/upload/csv` — CSV upload endpoint
- Returns job ID for polling

#### [NEW] `backend/src/routes/search.ts`
- `GET /api/search?q={query}` — public, no auth
- Searches by name or certificate ID

#### [NEW] `backend/src/routes/certificates.ts`
- `GET /api/certificate/:id` — full cert details
- `POST /api/certificate/:id/revoke` — teacher only
- `GET /api/certificate/:id/download` — PDF download

---

### Phase 3 — AI Service (Python FastAPI)

#### [NEW] `ai-service/main.py`
- `POST /verify` — accepts image/PDF upload
- Returns: `{ authentic: bool, confidence: float, issues: string[] }`

#### [NEW] `ai-service/ocr_engine.py`
- EasyOCR for text extraction from certificate image
- Extracts: name, enrollment, course, date fields

#### [NEW] `ai-service/fraud_detector.py`
- Compares extracted text vs blockchain DB
- Font/layout anomaly scoring (OpenCV)
- Metadata consistency checks

---

### Phase 4 — Frontend (Next.js 14 + TypeScript)

#### [NEW] `frontend/app/page.tsx` — Homepage
- Animated particle background
- Hero section with CertiChain AI branding
- **Public search bar** (prominent, center of page)
- Search results with verification status badges
- Stats ticker (certificates issued, verified today)

#### [NEW] `frontend/app/dashboard/page.tsx` — Teacher Dashboard
- Protected route (JWT auth)
- CSV drag-and-drop uploader with preview
- Live minting progress (blockchain steps: Generate → IPFS → Mint → Done)
- Certificate list with status, download, revoke
- Institution branding settings

#### [NEW] `frontend/app/verify/page.tsx` — AI Verification
- Drag-and-drop certificate image/PDF upload
- Live AI analysis animation
- Result: ✅ Authentic / ❌ Fake with confidence %
- Issues list (if fake)

#### [NEW] `frontend/app/certificate/[id]/page.tsx` — Public Certificate
- Shown when QR code is scanned
- Full certificate display
- Blockchain proof: tx hash, token ID, IPFS link
- NFT metadata viewer
- Social share buttons (LinkedIn, WhatsApp, Twitter)

#### [NEW] `frontend/components/ParticleBackground.tsx`
- `tsparticles` or custom Canvas animation
- Floating glowing dots + connecting lines (Matrix/blockchain theme)

#### [NEW] `frontend/styles/global.css`
- CSS Variables: `--primary: #0f4c81`, `--neon: #00d4ff`, `--bg: #050a14`
- Glassmorphism: `backdrop-filter: blur(20px)` cards
- Neon glow text/border animations
- Custom scrollbar

---

### Phase 5 — Analytics Dashboard

#### [NEW] `frontend/app/analytics/page.tsx`
- Cards: Total Certificates, Active, Revoked, Verified Today
- Line chart: certificates issued over time
- Pie chart: verification results (authentic vs fake)
- Recent activity feed

---

## Key Design Decisions

| Decision | Choice | Reason |
|---|---|---|
| Frontend Framework | Next.js 14 (App Router) | SSR for public pages + SEO |
| Styling | Vanilla CSS + CSS Modules | Full control over futuristic theme |
| Animation | tsparticles + Framer Motion | Particle background + smooth transitions |
| NFT Standard | ERC-721 | Standard, well-supported |
| Blockchain | Polygon Mumbai testnet | Free testnet MATIC, fast, low gas |
| IPFS | Pinata | Reliable pinning, free tier |
| PDF Generation | Puppeteer (headless Chrome) | Best fidelity HTML → PDF |
| OCR | EasyOCR (Python) | Better accuracy than Tesseract |
| DB | MongoDB Atlas | Flexible schema for certificates |
| Auth | JWT + bcrypt | Simple, stateless |

---

## Open Questions

> [!IMPORTANT]
> **Blockchain Connectivity**: The full blockchain integration (actual on-chain minting) requires a funded Polygon Mumbai testnet wallet. For the hackathon demo, should I:
> - (A) Build full real blockchain integration with instructions to set up wallet
> - (B) Simulate blockchain calls with realistic mock data + delays (demo-safe)
> - (C) Both — real integration + toggle for demo mode

> [!IMPORTANT]
> **AI Service**: The Python AI service requires heavy dependencies (EasyOCR, OpenCV). For the demo, should I:
> - (A) Build a real Python FastAPI service with actual OCR
> - (B) Simulate AI verification with smart mock responses
> - (C) Both — real service + mock fallback

> [!IMPORTANT]
> **IPFS**: Should I use Pinata (requires API key) or NFT.Storage, or mock IPFS with local file storage for the demo?

> [!NOTE]
> **Deployment**: Is this for local demo only, or should I include deployment configs (Vercel + Railway/Render)?

> [!NOTE]
> **Email**: Email sending requires SMTP config (SendGrid/Nodemailer). Include as optional feature?

---

## Verification Plan

### Automated
- `npm run build` — verify Next.js compiles without errors
- `npx hardhat test` — smart contract unit tests
- Backend route tests with sample CSV

### Manual
1. Open homepage → animated background visible, search bar centered
2. Upload sample CSV → watch step-by-step minting animation
3. Search a student name → see verified result card
4. Scan QR code → lands on public certificate page
5. Upload certificate image in verify tab → see AI result

---

## Build Order

1. **Smart Contract** → deploy to testnet
2. **Backend** → MongoDB + all services + routes  
3. **AI Service** → Python FastAPI
4. **Frontend** → pages + components + styling
5. **Integration** → wire everything together
6. **Polish** → animations, loading states, error handling
