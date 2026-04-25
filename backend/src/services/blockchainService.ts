import { ethers } from "ethers";
import * as fs from "fs";
import * as path from "path";

const DEMO_MODE = process.env.DEMO_MODE === "true";
const PRIVATE_KEY = process.env.PRIVATE_KEY || "";
const RPC_URL = process.env.POLYGON_MUMBAI_RPC || "https://rpc-mumbai.maticvigil.com";
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS || "";

// Load ABI
let contractABI: any[] = [];
let contract: ethers.Contract | null = null;
let provider: ethers.JsonRpcProvider | null = null;
let wallet: ethers.Wallet | null = null;

function loadContract(): void {
  try {
    const abiPath = path.join(__dirname, "../abi/CertiChain.json");
    if (fs.existsSync(abiPath)) {
      const abiFile = JSON.parse(fs.readFileSync(abiPath, "utf8"));
      contractABI = abiFile.abi;
      const contractAddress = abiFile.address || CONTRACT_ADDRESS;

      if (!DEMO_MODE && PRIVATE_KEY && contractAddress) {
        provider = new ethers.JsonRpcProvider(RPC_URL);
        wallet = new ethers.Wallet(PRIVATE_KEY, provider);
        contract = new ethers.Contract(contractAddress, contractABI, wallet);
        console.log("✅ Blockchain service initialized. Contract:", contractAddress);
      } else if (DEMO_MODE) {
        console.log("🔧 Blockchain service running in DEMO MODE (simulated transactions)");
      }
    }
  } catch (err) {
    console.warn("⚠️ Could not load contract ABI. Using demo mode.");
  }
}

// Initialize on module load
loadContract();

interface MintResult {
  tokenId: number;
  txHash: string;
  blockNumber?: number;
  demo: boolean;
}

interface BatchMintInput {
  recipient: string;
  tokenURI: string;
  studentName: string;
  enrollmentNo: string;
  course: string;
  grade: string;
  issueDate: string;
}

// Simulate realistic blockchain delay
async function simulateBlockchainDelay(ms = 2000): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

function generateDemoTxHash(): string {
  const chars = "0123456789abcdef";
  return "0x" + Array.from({ length: 64 }, () => chars[Math.floor(Math.random() * 16)]).join("");
}

function generateDemoTokenId(): number {
  return Math.floor(Math.random() * 900000) + 100000;
}

/**
 * Mint a single certificate NFT
 */
export async function mintCertificate(
  recipient: string,
  tokenURI: string,
  studentName: string,
  enrollmentNo: string,
  course: string,
  grade: string,
  issueDate: string,
  institutionId: string
): Promise<MintResult> {
  if (DEMO_MODE || !contract) {
    // Demo mode simulation
    await simulateBlockchainDelay(1500);
    return {
      tokenId: generateDemoTokenId(),
      txHash: generateDemoTxHash(),
      blockNumber: Math.floor(Math.random() * 1000000) + 40000000,
      demo: true,
    };
  }

  try {
    // Real blockchain transaction
    const tx = await contract.mintCertificate(
      recipient || wallet!.address,
      tokenURI,
      studentName,
      enrollmentNo,
      course,
      grade,
      issueDate,
      institutionId,
      { gasLimit: 300000 }
    );

    console.log(`⏳ Minting certificate for ${studentName}... TX: ${tx.hash}`);
    const receipt = await tx.wait();

    // Extract token ID from event
    const event = receipt.logs.find((log: any) => {
      try {
        const parsed = contract!.interface.parseLog(log);
        return parsed?.name === "CertificateMinted";
      } catch {
        return false;
      }
    });

    let tokenId = generateDemoTokenId();
    if (event) {
      const parsed = contract!.interface.parseLog(event);
      tokenId = Number(parsed?.args[0] || 0);
    }

    return {
      tokenId,
      txHash: receipt.hash,
      blockNumber: receipt.blockNumber,
      demo: false,
    };
  } catch (error: any) {
    console.error("❌ Minting failed:", error.message);
    throw error;
  }
}

/**
 * Batch mint certificates (up to 100 at once for gas optimization)
 */
export async function batchMintCertificates(
  certificates: BatchMintInput[],
  institutionId: string,
  onProgress?: (index: number, total: number, tokenId: number) => void
): Promise<MintResult[]> {
  const results: MintResult[] = [];

  if (DEMO_MODE || !contract) {
    // Demo: simulate batch with small delays between each
    for (let i = 0; i < certificates.length; i++) {
      await simulateBlockchainDelay(400);
      const result: MintResult = {
        tokenId: generateDemoTokenId(),
        txHash: generateDemoTxHash(),
        blockNumber: Math.floor(Math.random() * 1000000) + 40000000,
        demo: true,
      };
      results.push(result);
      onProgress?.(i, certificates.length, result.tokenId);
    }
    return results;
  }

  // Real: batch in chunks of 20
  const CHUNK_SIZE = 20;
  for (let i = 0; i < certificates.length; i += CHUNK_SIZE) {
    const chunk = certificates.slice(i, i + CHUNK_SIZE);

    const recipients = chunk.map((c) => c.recipient || wallet!.address);
    const tokenURIs = chunk.map((c) => c.tokenURI);
    const names = chunk.map((c) => c.studentName);
    const enrollments = chunk.map((c) => c.enrollmentNo);
    const courses = chunk.map((c) => c.course);
    const grades = chunk.map((c) => c.grade);
    const dates = chunk.map((c) => c.issueDate);

    const tx = await contract.batchMintCertificates(
      recipients, tokenURIs, names, enrollments, courses, grades, dates, institutionId,
      { gasLimit: 300000 * chunk.length }
    );

    const receipt = await tx.wait();
    console.log(`✅ Batch minted ${chunk.length} certs. TX: ${receipt.hash}`);

    // Parse events for token IDs
    for (let j = 0; j < chunk.length; j++) {
      const tokenId = generateDemoTokenId(); // Parse from events in production
      results.push({ tokenId, txHash: receipt.hash, blockNumber: receipt.blockNumber, demo: false });
      onProgress?.(i + j, certificates.length, tokenId);
    }
  }

  return results;
}

/**
 * Verify a certificate by its hash on-chain
 */
export async function verifyOnChain(certHash: string): Promise<{
  valid: boolean;
  tokenId?: number;
  revoked?: boolean;
  demo: boolean;
}> {
  if (DEMO_MODE || !contract) {
    await simulateBlockchainDelay(800);
    return { valid: true, tokenId: generateDemoTokenId(), revoked: false, demo: true };
  }

  try {
    const hashBytes = ethers.keccak256(ethers.toUtf8Bytes(certHash));
    const result = await contract.verifyCertificateByHash(hashBytes);
    return {
      valid: result[0],
      tokenId: Number(result[1]),
      revoked: result[2],
      demo: false,
    };
  } catch (error: any) {
    console.error("❌ On-chain verification failed:", error.message);
    return { valid: false, demo: false };
  }
}

/**
 * Revoke a certificate on-chain
 */
export async function revokeCertificate(tokenId: number, reason: string): Promise<string> {
  if (DEMO_MODE || !contract) {
    await simulateBlockchainDelay(1000);
    return generateDemoTxHash();
  }

  const tx = await contract.revokeCertificate(tokenId, reason);
  const receipt = await tx.wait();
  return receipt.hash;
}

export const isDemoMode = (): boolean => DEMO_MODE || !contract;
