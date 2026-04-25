import * as fs from "fs";
import * as path from "path";
import * as crypto from "crypto";
import axios from "axios";
import FormData from "form-data";

const DEMO_MODE = process.env.DEMO_MODE === "true";
const NFT_STORAGE_API_KEY = process.env.NFT_STORAGE_API_KEY || "";
const PINATA_API_KEY = process.env.PINATA_API_KEY || "";
const PINATA_SECRET_KEY = process.env.PINATA_SECRET_KEY || "";
const LOCAL_IPFS_DIR = process.env.CERTIFICATES_DIR || "./certificates";

// Local mock IPFS storage
const LOCAL_MOCK_DIR = path.join(LOCAL_IPFS_DIR, "mock-ipfs");
if (!fs.existsSync(LOCAL_MOCK_DIR)) fs.mkdirSync(LOCAL_MOCK_DIR, { recursive: true });

interface IPFSUploadResult {
  imageHash: string;
  metadataHash: string;
  imageUrl: string;
  metadataUrl: string;
  demo: boolean;
}

interface NFTMetadata {
  name: string;
  description: string;
  image: string;
  external_url: string;
  attributes: Array<{ trait_type: string; value: string }>;
}

function generateMockHash(content: string): string {
  const hash = crypto.createHash("sha256").update(content).digest("hex");
  return `Qm${hash.substring(0, 44)}`;
}

function buildNFTMetadata(cert: {
  certId: string;
  studentName: string;
  enrollmentNo: string;
  course: string;
  grade: string;
  issueDate: string;
  institutionName: string;
  imageIPFSUrl: string;
}): NFTMetadata {
  return {
    name: `CertiChain Certificate - ${cert.studentName}`,
    description: `Blockchain-verified certificate for ${cert.studentName} issued by ${cert.institutionName} for completing ${cert.course}.`,
    image: cert.imageIPFSUrl,
    external_url: `${process.env.FRONTEND_URL || "http://localhost:3000"}/certificate/${cert.certId}`,
    attributes: [
      { trait_type: "Student Name", value: cert.studentName },
      { trait_type: "Enrollment No", value: cert.enrollmentNo },
      { trait_type: "Course", value: cert.course },
      { trait_type: "Grade", value: cert.grade },
      { trait_type: "Issue Date", value: cert.issueDate },
      { trait_type: "Institution", value: cert.institutionName },
      { trait_type: "Certificate ID", value: cert.certId },
      { trait_type: "Verified", value: "True" },
    ],
  };
}

/**
 * Upload to NFT.Storage (real)
 */
async function uploadToNFTStorage(imageBuffer: Buffer, metadata: NFTMetadata): Promise<{ imageHash: string; metadataHash: string }> {
  // Upload image
  const imgFormData = new FormData();
  imgFormData.append("file", imageBuffer, { filename: "certificate.png", contentType: "image/png" });

  const imgRes = await axios.post("https://api.nft.storage/upload", imgFormData, {
    headers: {
      Authorization: `Bearer ${NFT_STORAGE_API_KEY}`,
      ...imgFormData.getHeaders(),
    },
    maxBodyLength: Infinity,
  });
  const imageHash = imgRes.data.value?.cid || imgRes.data.cid;

  // Upload metadata with image reference
  const metaWithImage = { ...metadata, image: `ipfs://${imageHash}` };
  const metaRes = await axios.post(
    "https://api.nft.storage/upload",
    Buffer.from(JSON.stringify(metaWithImage)),
    {
      headers: {
        Authorization: `Bearer ${NFT_STORAGE_API_KEY}`,
        "Content-Type": "application/json",
      },
    }
  );
  const metadataHash = metaRes.data.value?.cid || metaRes.data.cid;

  return { imageHash, metadataHash };
}

/**
 * Upload to Pinata (alternative real)
 */
async function uploadToPinata(imageBuffer: Buffer, metadata: NFTMetadata): Promise<{ imageHash: string; metadataHash: string }> {
  const formData = new FormData();
  formData.append("file", imageBuffer, { filename: "certificate.png", contentType: "image/png" });

  const imgRes = await axios.post("https://api.pinata.cloud/pinning/pinFileToIPFS", formData, {
    maxBodyLength: Infinity,
    headers: {
      pinata_api_key: PINATA_API_KEY,
      pinata_secret_api_key: PINATA_SECRET_KEY,
      ...formData.getHeaders(),
    },
  });
  const imageHash = imgRes.data.IpfsHash;

  const metaRes = await axios.post(
    "https://api.pinata.cloud/pinning/pinJSONToIPFS",
    { ...metadata, image: `ipfs://${imageHash}` },
    {
      headers: {
        pinata_api_key: PINATA_API_KEY,
        pinata_secret_api_key: PINATA_SECRET_KEY,
        "Content-Type": "application/json",
      },
    }
  );
  const metadataHash = metaRes.data.IpfsHash;

  return { imageHash, metadataHash };
}

/**
 * Local mock IPFS fallback
 */
async function uploadToLocalMock(
  imageBuffer: Buffer,
  metadata: NFTMetadata,
  certId: string
): Promise<{ imageHash: string; metadataHash: string }> {
  // Save image locally
  const imagePath = path.join(LOCAL_MOCK_DIR, `${certId}.png`);
  fs.writeFileSync(imagePath, imageBuffer);

  // Generate deterministic mock IPFS hashes
  const imageHash = generateMockHash(`image-${certId}`);
  const metadataHash = generateMockHash(`metadata-${certId}`);

  // Save metadata
  const metaPath = path.join(LOCAL_MOCK_DIR, `${certId}.json`);
  fs.writeFileSync(metaPath, JSON.stringify({ ...metadata, image: `ipfs://${imageHash}` }, null, 2));

  return { imageHash, metadataHash };
}

/**
 * Main upload function with fallback chain:
 * NFT.Storage (real) → Pinata (real) → Local mock
 */
export async function uploadCertificateToIPFS(
  imageBuffer: Buffer,
  certData: {
    certId: string;
    studentName: string;
    enrollmentNo: string;
    course: string;
    grade: string;
    issueDate: string;
    institutionName: string;
  }
): Promise<IPFSUploadResult> {
  const metadata = buildNFTMetadata({
    ...certData,
    imageIPFSUrl: `ipfs://placeholder`,
  });

  let imageHash: string;
  let metadataHash: string;
  let isDemoUpload = false;

  if (!DEMO_MODE && NFT_STORAGE_API_KEY) {
    try {
      console.log(`📤 Uploading to NFT.Storage: ${certData.certId}`);
      ({ imageHash, metadataHash } = await uploadToNFTStorage(imageBuffer, metadata));
    } catch (err: any) {
      console.warn("⚠️ NFT.Storage failed, trying Pinata:", err.message);

      if (PINATA_API_KEY) {
        try {
          ({ imageHash, metadataHash } = await uploadToPinata(imageBuffer, metadata));
        } catch (pinataErr: any) {
          console.warn("⚠️ Pinata failed, falling back to local mock:", pinataErr.message);
          ({ imageHash, metadataHash } = await uploadToLocalMock(imageBuffer, metadata, certData.certId));
          isDemoUpload = true;
        }
      } else {
        ({ imageHash, metadataHash } = await uploadToLocalMock(imageBuffer, metadata, certData.certId));
        isDemoUpload = true;
      }
    }
  } else {
    // Demo mode or no API key
    await new Promise((r) => setTimeout(r, 800)); // Simulate upload delay
    ({ imageHash, metadataHash } = await uploadToLocalMock(imageBuffer, metadata, certData.certId));
    isDemoUpload = true;
  }

  return {
    imageHash,
    metadataHash,
    imageUrl: `https://ipfs.io/ipfs/${imageHash}`,
    metadataUrl: `https://ipfs.io/ipfs/${metadataHash}`,
    demo: isDemoUpload,
  };
}
