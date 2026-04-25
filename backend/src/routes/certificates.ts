import express from "express";
import * as fs from "fs";
import { Certificate } from "../models/Certificate";
import { Institution } from "../models/Institution";
import { User } from "../models/User";
import { authenticate, requireRole, AuthRequest } from "../middleware/auth";
import { revokeCertificate } from "../services/blockchainService";

const router = express.Router();

// GET /api/certificates — get all for teacher's institution
router.get("/", authenticate, async (req: AuthRequest, res) => {
  try {
    const user = await User.findById(req.user!.id);
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const status = req.query.status as string;

    const filter: any = { institutionId: user?.institutionId };
    if (status) filter.status = status;

    const [certs, total] = await Promise.all([
      Certificate.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select("-certificateImagePath -certificatePdfPath"),
      Certificate.countDocuments(filter),
    ]);

    res.json({ success: true, certificates: certs, total, page, pages: Math.ceil(total / limit) });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/certificates/:certId — public certificate details
router.get("/:certId", async (req, res) => {
  try {
    const cert = await Certificate.findOne({ certId: req.params.certId });
    if (!cert) return res.status(404).json({ success: false, message: "Certificate not found" });

    // Increment verification count
    await Certificate.findByIdAndUpdate(cert._id, {
      $inc: { verificationCount: 1 },
      lastVerifiedAt: new Date(),
    });

    res.json({
      success: true,
      certificate: {
        certId: cert.certId,
        studentName: cert.studentName,
        enrollmentNo: cert.enrollmentNo,
        course: cert.course,
        grade: cert.grade,
        issueDate: cert.issueDate,
        institutionName: cert.institutionName,
        status: cert.status,
        tokenId: cert.tokenId,
        txHash: cert.txHash,
        blockNumber: cert.blockNumber,
        ipfsImageUrl: cert.ipfsImageUrl,
        ipfsMetadataUrl: cert.ipfsMetadataUrl,
        certHash: cert.certHash,
        qrCodeData: cert.qrCodeData,
        verificationCount: cert.verificationCount,
        issuedAt: cert.createdAt,
        revokedAt: cert.revokedAt,
        revokeReason: cert.revokeReason,
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/certificates/:certId/download
router.get("/:certId/download", async (req, res) => {
  try {
    const cert = await Certificate.findOne({ certId: req.params.certId });
    if (!cert) return res.status(404).json({ success: false, message: "Certificate not found" });

    await Certificate.findByIdAndUpdate(cert._id, { $inc: { downloadCount: 1 } });

    // Serve certificate file
    const filePath = cert.certificatePdfPath || cert.certificateImagePath;
    if (filePath && fs.existsSync(filePath)) {
      res.setHeader("Content-Disposition", `attachment; filename=${cert.certId}.${filePath.endsWith(".html") ? "html" : "png"}`);
      res.sendFile(require("path").resolve(filePath));
    } else {
      // Return the HTML template as fallback
      res.status(404).json({ success: false, message: "Certificate file not found" });
    }
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/certificates/:certId/revoke — teacher/admin only
router.post("/:certId/revoke", authenticate, requireRole("teacher", "admin"), async (req: AuthRequest, res) => {
  try {
    const { reason } = req.body;
    const cert = await Certificate.findOne({ certId: req.params.certId });
    if (!cert) return res.status(404).json({ success: false, message: "Certificate not found" });
    if (cert.status === "revoked") return res.status(400).json({ success: false, message: "Already revoked" });

    // Revoke on blockchain
    let txHash;
    if (cert.tokenId) {
      try {
        txHash = await revokeCertificate(cert.tokenId, reason || "Revoked by institution");
      } catch (err: any) {
        console.warn("Blockchain revoke failed:", err.message);
      }
    }

    await Certificate.findByIdAndUpdate(cert._id, {
      status: "revoked",
      revokedAt: new Date(),
      revokedBy: req.user!.id,
      revokeReason: reason,
    });

    await Institution.findByIdAndUpdate(cert.institutionId, {
      $inc: { activeCertificates: -1, revokedCertificates: 1 },
    });

    res.json({ success: true, message: "Certificate revoked", txHash });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/certificates/stats/overview — analytics
router.get("/stats/overview", authenticate, async (req: AuthRequest, res) => {
  try {
    const user = await User.findById(req.user!.id);
    const instId = user?.institutionId;

    const [total, active, revoked, pending, recentVerifications] = await Promise.all([
      Certificate.countDocuments({ institutionId: instId }),
      Certificate.countDocuments({ institutionId: instId, status: "active" }),
      Certificate.countDocuments({ institutionId: instId, status: "revoked" }),
      Certificate.countDocuments({ institutionId: instId, status: { $in: ["pending", "generating", "minting"] } }),
      Certificate.countDocuments({
        institutionId: instId,
        lastVerifiedAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      }),
    ]);

    // Monthly trend (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const monthly = await Certificate.aggregate([
      { $match: { institutionId: instId, createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]);

    res.json({ success: true, stats: { total, active, revoked, pending, recentVerifications, monthly } });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
