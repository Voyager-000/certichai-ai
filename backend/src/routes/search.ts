import express from "express";
import { Certificate } from "../models/Certificate";
import { Institution } from "../models/Institution";

const router = express.Router();

// GET /api/search?q=<query>
// Public endpoint — no authentication required
router.get("/", async (req, res) => {
  try {
    const query = (req.query.q as string || "").trim();
    if (!query || query.length < 2) {
      return res.status(400).json({ success: false, message: "Search query must be at least 2 characters" });
    }

    // Search by certId (exact), enrollmentNo (exact), or studentName (fuzzy text search)
    const isCertId = /^CC-/i.test(query);
    const isEnrollment = /^[A-Z0-9]{6,}/i.test(query);

    let certificates;
    if (isCertId) {
      certificates = await Certificate.find({ certId: { $regex: query, $options: "i" } })
        .limit(10).select("-certificateImagePath -certificatePdfPath -qrCodePath");
    } else if (isEnrollment) {
      certificates = await Certificate.find({
        $or: [
          { enrollmentNo: { $regex: query, $options: "i" } },
          { studentName: { $regex: query, $options: "i" } },
        ],
      }).limit(10).select("-certificateImagePath -certificatePdfPath -qrCodePath");
    } else {
      certificates = await Certificate.find({
        $or: [
          { studentName: { $regex: query, $options: "i" } },
          { course: { $regex: query, $options: "i" } },
        ],
      }).limit(10).select("-certificateImagePath -certificatePdfPath -qrCodePath");
    }

    // Increment verification count for found certs
    const certIds = certificates.map((c) => c._id);
    await Certificate.updateMany({ _id: { $in: certIds } }, { $inc: { verificationCount: 1 }, lastVerifiedAt: new Date() });

    const results = certificates.map((cert) => ({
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
      ipfsImageUrl: cert.ipfsImageUrl,
      verificationStatus: cert.status === "active" ? "verified" : cert.status === "revoked" ? "revoked" : "pending",
    }));

    res.json({ success: true, query, results, total: results.length });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
