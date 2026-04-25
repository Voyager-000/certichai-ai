import express from "express";
import multer from "multer";
import * as crypto from "crypto";
import { parseCSV } from "../services/csvParser";
import { generateCertificate } from "../services/certificateGenerator";
import { uploadCertificateToIPFS } from "../services/ipfsService";
import { batchMintCertificates, isDemoMode } from "../services/blockchainService";
import { sendCertificateEmail } from "../services/emailService";
import { Certificate } from "../models/Certificate";
import { Institution } from "../models/Institution";
import { User } from "../models/User";
import { authenticate, AuthRequest } from "../middleware/auth";

const router = express.Router();

// Multer config
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (_, file, cb) => {
    if (file.mimetype === "text/csv" || file.originalname.endsWith(".csv")) {
      cb(null, true);
    } else {
      cb(new Error("Only CSV files are allowed"));
    }
  },
});

// In-memory job tracker
interface Job {
  status: "processing" | "done" | "failed";
  progress: number;
  total: number;
  step: string;
  certificates: any[];
  errors: string[];
  startedAt: string;
  finishedAt?: string;
}
const jobs: { [key: string]: Job } = {};

// POST /api/upload/csv
router.post("/csv", authenticate, upload.single("csv"), async (req: AuthRequest, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: "No CSV file provided" });

    const user = await User.findById(req.user!.id);
    if (!user?.institutionId) return res.status(400).json({ success: false, message: "No institution linked to account" });

    const institution = await Institution.findById(user.institutionId);
    if (!institution) return res.status(404).json({ success: false, message: "Institution not found" });

    // Parse CSV synchronously before responding
    const parsed = await parseCSV(req.file.buffer);
    if (parsed.rows.length === 0) {
      return res.status(400).json({ success: false, message: "No valid rows in CSV", errors: parsed.errors });
    }

    // Create job with initial state ALREADY at step 1 progress
    const jobId = crypto.randomUUID();
    jobs[jobId] = {
      status: "processing",
      progress: 10,  // Start at 10% so user sees immediate feedback
      total: parsed.rows.length,
      step: `Parsed ${parsed.rows.length} rows — Generating certificates...`,
      certificates: [],
      errors: parsed.errors,
      startedAt: new Date().toISOString(),
    };

    // Respond IMMEDIATELY so frontend can start polling
    res.json({
      success: true,
      jobId,
      total: parsed.rows.length,
      message: `Processing ${parsed.rows.length} certificates`,
      warnings: parsed.errors,
      demoMode: isDemoMode(),
    });

    // Run async job AFTER response is sent
    processCSVJob(jobId, parsed.rows, institution, user.institutionId.toString(), user._id.toString());

  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/upload/job/:jobId
router.get("/job/:jobId", authenticate, (req, res) => {
  const jobId = req.params["jobId"] as string;
  const job = jobs[jobId];
  if (!job) return res.status(404).json({ success: false, message: "Job not found" });
  res.json({ success: true, ...job });
});

// GET /api/upload/sample-csv
router.get("/sample-csv", (_, res) => {
  const csv = generateSampleCSV();
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", "attachment; filename=sample-certificates.csv");
  res.send(csv);
});

function generateSampleCSV(): string {
  const headers = "Name,EnrollmentNo,Course,Grade,Date,Email";
  const rows = [
    "John Smith,CS2024001,Bachelor of Computer Science,A+,2024-05-15,john.smith@student.edu",
    "Sarah Johnson,CS2024002,Bachelor of Computer Science,A,2024-05-15,sarah.j@student.edu",
    "Michael Chen,CS2024003,Master of Data Science,A+,2024-05-15,m.chen@student.edu",
    "Emily Davis,CS2024004,Bachelor of AI & ML,B+,2024-05-15,emily.d@student.edu",
    "Robert Wilson,CS2024005,Bachelor of Computer Science,A,2024-05-15,r.wilson@student.edu",
  ];
  return [headers, ...rows].join("\n");
}

async function processCSVJob(
  jobId: string,
  rows: any[],
  institution: any,
  institutionId: string,
  userId: string
) {
  const job = jobs[jobId];

  try {
    const mintInputs: any[] = [];
    const dbCerts: any[] = [];
    const total = rows.length;

    // ── STEP 1: Generate certificates (0–50%) ─────────────────────────────
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      job.step = `Generating certificate ${i + 1}/${total} — ${row.name}`;
      job.progress = 10 + Math.floor((i / total) * 30); // 10→40%

      try {
        const generated = await generateCertificate(
          {
            studentName: row.name,
            enrollmentNo: row.enrollmentNo,
            course: row.course,
            grade: row.grade,
            issueDate: row.date,
            institutionId,
          },
          institution
        );

        mintInputs.push({
          recipient: row.walletAddress || institution.walletAddress || "0x0000000000000000000000000000000000000000",
          tokenURI: `ipfs://placeholder-${generated.certId}`,
          studentName: row.name,
          enrollmentNo: row.enrollmentNo,
          course: row.course,
          grade: row.grade,
          issueDate: row.date,
        });

        dbCerts.push({
          certId: generated.certId,
          studentName: row.name,
          enrollmentNo: row.enrollmentNo,
          course: row.course,
          grade: row.grade,
          issueDate: row.date,
          institutionId,
          institutionName: institution.name,
          certHash: generated.certHash,
          certificateImagePath: generated.imagePath,
          qrCodePath: generated.qrCodePath,
          qrCodeData: generated.qrCodeDataUrl,
          email: row.email,
        });
      } catch (err: any) {
        job.errors.push(`Row ${i + 1} (${row.name}): ${err.message}`);
      }
    }

    // ── STEP 2: Upload to IPFS (40–65%) ──────────────────────────────────
    job.step = `Uploading ${dbCerts.length} certificates to IPFS...`;
    job.progress = 42;

    for (let i = 0; i < dbCerts.length; i++) {
      job.step = `Uploading to IPFS (${i + 1}/${dbCerts.length})`;
      job.progress = 42 + Math.floor((i / dbCerts.length) * 20); // 42→62%
      try {
        const ipfsResult = await uploadCertificateToIPFS(
          dbCerts[i].certificateImagePath
            ? require("fs").readFileSync(dbCerts[i].certificateImagePath)
            : Buffer.from("placeholder"),
          {
            certId: dbCerts[i].certId,
            studentName: dbCerts[i].studentName,
            enrollmentNo: dbCerts[i].enrollmentNo,
            course: dbCerts[i].course,
            grade: dbCerts[i].grade,
            issueDate: dbCerts[i].issueDate,
            institutionName: institution.name,
          }
        );
        mintInputs[i].tokenURI = `ipfs://${ipfsResult.metadataHash}`;
        dbCerts[i].ipfsImageHash = ipfsResult.imageHash;
        dbCerts[i].ipfsMetadataHash = ipfsResult.metadataHash;
        dbCerts[i].ipfsImageUrl = ipfsResult.imageUrl;
        dbCerts[i].ipfsMetadataUrl = ipfsResult.metadataUrl;
      } catch (err: any) {
        job.errors.push(`IPFS upload failed for ${dbCerts[i].studentName}: ${err.message}`);
      }
    }

    // ── STEP 3: Mint NFTs on blockchain (62–88%) ─────────────────────────
    job.step = `Minting ${mintInputs.length} NFTs on blockchain...`;
    job.progress = 63;

    const mintResults = await batchMintCertificates(
      mintInputs,
      institutionId,
      (index, total, tokenId) => {
        job.progress = 63 + Math.floor(((index + 1) / total) * 22); // 63→85%
        job.step = `Minting NFT ${index + 1}/${total} — Token #${tokenId}`;
      }
    );

    // ── STEP 4: Save to DB (85–98%) ───────────────────────────────────────
    job.step = "Saving certificates to database...";
    job.progress = 86;

    const savedCerts: any[] = [];
    for (let i = 0; i < dbCerts.length; i++) {
      try {
        const mintResult = mintResults[i];
        const cert = await Certificate.create({
          ...dbCerts[i],
          tokenId: mintResult?.tokenId,
          txHash: mintResult?.txHash,
          blockNumber: mintResult?.blockNumber,
          status: "active",
        });
        savedCerts.push(cert);
        job.certificates.push({
          certId: cert.certId,
          studentName: cert.studentName,
          tokenId: cert.tokenId,
          txHash: cert.txHash,
          status: cert.status,
        });
        job.progress = 86 + Math.floor(((i + 1) / dbCerts.length) * 12); // 86→98%
      } catch (err: any) {
        job.errors.push(`DB save failed for ${dbCerts[i].studentName}: ${err.message}`);
      }
    }

    // ── STEP 5: Update institution stats ─────────────────────────────────
    await Institution.findByIdAndUpdate(institutionId, {
      $inc: { totalCertificates: savedCerts.length, activeCertificates: savedCerts.length },
    });

    // ── STEP 6: Send emails (optional) ───────────────────────────────────
    if (institution.autoEmail && savedCerts.length > 0) {
      job.step = "Sending certificate emails...";
      for (const cert of savedCerts) {
        const row = rows.find((r) => r.enrollmentNo === cert.enrollmentNo);
        if (row?.email) {
          await sendCertificateEmail({
            studentName: cert.studentName,
            studentEmail: row.email,
            course: cert.course,
            grade: cert.grade,
            issueDate: cert.issueDate,
            certId: cert.certId,
            institutionName: cert.institutionName,
            tokenId: cert.tokenId,
            txHash: cert.txHash,
            certificatePath: cert.certificateImagePath,
          });
        }
      }
    }

    // ── DONE ──────────────────────────────────────────────────────────────
    job.status = "done";
    job.step = `Complete! ${savedCerts.length} certificates minted as NFTs.`;
    job.progress = 100;
    job.finishedAt = new Date().toISOString();
    console.log(`✅ Job ${jobId} complete — ${savedCerts.length} certificates`);

  } catch (err: any) {
    job.status = "failed";
    job.step = `Failed: ${err.message}`;
    job.errors.push(err.message);
    console.error(`❌ Job ${jobId} failed:`, err.message);
  }
}

export default router;
