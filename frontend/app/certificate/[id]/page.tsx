"use client";
import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { api } from "@/lib/api";
import styles from "./page.module.css";

export default function CertificatePage() {
  const { id } = useParams() as { id: string };
  const [cert, setCert] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.getCertificate(id).then((d) => { setCert(d.certificate); setLoading(false); }).catch((e) => { setError(e.message); setLoading(false); });
  }, [id]);

  const shareUrl = typeof window !== "undefined" ? window.location.href : `https://certichain.ai/certificate/${id}`;

  if (loading) return (
    <div className={styles.page}><Navbar />
      <div className={styles.loadingCenter}>
        <div className="spinner" style={{ width: 48, height: 48 }} />
        <p>Loading certificate...</p>
      </div>
    </div>
  );

  if (error || !cert) return (
    <div className={styles.page}><Navbar />
      <div className={styles.errorCenter}>
        <div style={{ fontSize: 64 }}>❌</div>
        <h2>Certificate Not Found</h2>
        <p>{error || "This certificate does not exist or may have been removed."}</p>
        <Link href="/" className="btn-ghost">← Back to Home</Link>
      </div>
    </div>
  );

  const isVerified = cert.status === "active";

  return (
    <div className={styles.page}>
      <Navbar />
      <div className={styles.container}>

        {/* Status Banner */}
        <div className={`${styles.statusBanner} ${isVerified ? styles.bannerVerified : styles.bannerRevoked}`}>
          <div className={styles.statusIcon}>{isVerified ? "✅" : "❌"}</div>
          <div>
            <div className={styles.statusTitle}>{isVerified ? "Certificate Verified" : "Certificate Revoked"}</div>
            <div className={styles.statusSubtitle}>
              {isVerified ? "This certificate is authentic and recorded on blockchain" : `Revoked: ${cert.revokeReason || "Revoked by institution"}`}
            </div>
          </div>
          <div className={styles.statusBadges}>
            {isVerified && <span className="badge badge-verified">✅ Authentic</span>}
            {cert.tokenId && <span className="badge badge-neon">NFT #{cert.tokenId}</span>}
            {cert.txHash && <span className="badge badge-demo">⛓ Blockchain Verified</span>}
          </div>
        </div>

        <div className={styles.layout}>
          {/* Certificate Card */}
          <div className={`glass-card ${styles.certCard}`}>
            <div className={styles.certHeader}>
              <div className={styles.certInstitution}>{cert.institutionName}</div>
              <div className={styles.certTitle}>Certificate of Achievement</div>
              <div className={styles.certDivider} />
            </div>
            <div className={styles.certBody}>
              <p className={styles.certPresented}>This is to certify that</p>
              <h1 className={styles.certName}>{cert.studentName}</h1>
              <p className={styles.certEnroll}>Enrollment No: {cert.enrollmentNo}</p>
              <p className={styles.certCompleted}>has successfully completed</p>
              <h2 className={styles.certCourse}>{cert.course}</h2>
              <div className={styles.certGrade}>Grade: {cert.grade}</div>
              <p className={styles.certDate}>Issued on {new Date(cert.issueDate).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</p>
            </div>
            <div className={styles.certFooter}>
              <div className={styles.certId}>
                <div className={styles.certIdLabel}>Certificate ID</div>
                <div className={styles.certIdVal}>{cert.certId}</div>
              </div>
              <div className={styles.certQr}>
                {cert.qrCodeData ? (
                  <img src={cert.qrCodeData} alt="Verification QR Code" style={{ width: 80, height: 80, border: "1px solid rgba(0,212,255,0.2)", borderRadius: 4, background: "white" }} />
                ) : (
                  <div className={styles.qrPlaceholder}>QR</div>
                )}
              </div>
            </div>
            <div className={styles.certBlockchain}>⛓ BLOCKCHAIN VERIFIED · CERTICHAIN AI · NFT CERTIFICATE</div>
          </div>

          {/* Info Panel */}
          <div className={styles.infoPanel}>
            {/* Blockchain Proof */}
            <div className={`glass-card ${styles.proofCard}`}>
              <h3 className={styles.cardTitle}>⛓️ Blockchain Proof</h3>
              <div className={styles.proofRows}>
                <div className={styles.proofRow}>
                  <span className={styles.proofLabel}>NFT Token ID</span>
                  <span className={styles.proofVal}>{cert.tokenId ? `#${cert.tokenId}` : "Demo Mode"}</span>
                </div>
                <div className={styles.proofRow}>
                  <span className={styles.proofLabel}>Transaction Hash</span>
                  <span className={styles.proofVal} style={{ fontSize: 11, fontFamily: "monospace", wordBreak: "break-all" }}>
                    {cert.txHash || "Demo TX Hash"}
                  </span>
                </div>
                <div className={styles.proofRow}>
                  <span className={styles.proofLabel}>Block Number</span>
                  <span className={styles.proofVal}>{cert.blockNumber || "—"}</span>
                </div>
                <div className={styles.proofRow}>
                  <span className={styles.proofLabel}>Cert Hash</span>
                  <span className={styles.proofVal} style={{ fontSize: 10, fontFamily: "monospace", wordBreak: "break-all" }}>
                    {cert.certHash?.substring(0, 32)}...
                  </span>
                </div>
                <div className={styles.proofRow}>
                  <span className={styles.proofLabel}>IPFS Metadata</span>
                  <span className={styles.proofVal}>
                    {cert.ipfsMetadataUrl ? (
                      <a href={cert.ipfsMetadataUrl} target="_blank" style={{ color: "#00d4ff", fontSize: 12 }}>View on IPFS →</a>
                    ) : "Demo IPFS"}
                  </span>
                </div>
                <div className={styles.proofRow}>
                  <span className={styles.proofLabel}>Network</span>
                  <span className={styles.proofVal}>Polygon Mumbai Testnet</span>
                </div>
                <div className={styles.proofRow}>
                  <span className={styles.proofLabel}>Verifications</span>
                  <span className={styles.proofVal}>{cert.verificationCount || 1} times</span>
                </div>
              </div>
            </div>

            {/* Share */}
            <div className={`glass-card ${styles.shareCard}`}>
              <h3 className={styles.cardTitle}>🔗 Share Certificate</h3>
              <div className={styles.shareUrl}>
                <span>{shareUrl.substring(0, 48)}...</span>
                <button onClick={() => navigator.clipboard.writeText(shareUrl)} className={styles.copyBtn}>Copy</button>
              </div>
              <div className={styles.shareButtons}>
                <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`} target="_blank" className={`${styles.shareBtn} ${styles.linkedin}`}>💼 LinkedIn</a>
                <a href={`https://wa.me/?text=${encodeURIComponent(`My blockchain-verified certificate: ${shareUrl}`)}`} target="_blank" className={`${styles.shareBtn} ${styles.whatsapp}`}>💬 WhatsApp</a>
                <a href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(`I earned a blockchain NFT certificate! 🎓⛓️`)}`} target="_blank" className={`${styles.shareBtn} ${styles.twitter}`}>🐦 Twitter</a>
              </div>
            </div>

            {/* Download */}
            <a href={`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"}/certificates/${cert.certId}/download`} className="btn-primary" style={{ display: "flex", justifyContent: "center", width: "100%" }}>
              ⬇ Download Certificate
            </a>

            <Link href="/verify" className="btn-ghost" style={{ display: "flex", justifyContent: "center", width: "100%" }}>
              🤖 Verify with AI
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
