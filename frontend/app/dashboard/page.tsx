"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { api } from "@/lib/api";
import styles from "./page.module.css";

const MINT_STEPS = [
  { key: "parse", label: "Parsing CSV", icon: "📋" },
  { key: "generate", label: "Generating Certificates", icon: "⚡" },
  { key: "ipfs", label: "Uploading to IPFS", icon: "📤" },
  { key: "mint", label: "Minting NFTs", icon: "⛓️" },
  { key: "save", label: "Saving to Database", icon: "💾" },
  { key: "done", label: "Complete!", icon: "✅" },
];

export default function DashboardPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [user, setUser] = useState<any>(null);
  const [dragging, setDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const [jobStatus, setJobStatus] = useState<any>(null);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<"upload" | "certificates" | "settings">("upload");
  const [revokeModal, setRevokeModal] = useState<{ certId: string; name: string } | null>(null);
  const [revokeReason, setRevokeReason] = useState("");
  const [uploadError, setUploadError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("certichain_token");
    if (!token) { router.push("/auth/login"); return; }
    const u = localStorage.getItem("certichain_user");
    if (u) setUser(JSON.parse(u));
    loadData();
  }, []);

  // Poll job status — every 800ms for snappy UI
  useEffect(() => {
    if (!jobId || jobStatus?.status === "done" || jobStatus?.status === "failed") return;
    const interval = setInterval(async () => {
      try {
        const data = await api.getJobStatus(jobId);
        setJobStatus(data);
        if (data.status === "done") { loadData(); clearInterval(interval); }
        if (data.status === "failed") clearInterval(interval);
      } catch {}
    }, 800);
    return () => clearInterval(interval);
  }, [jobId, jobStatus?.status]);

  const loadData = async () => {
    try {
      const [certsData, statsData] = await Promise.all([api.getCertificates(), api.getStats()]);
      setCertificates(certsData.certificates || []);
      setStats(statsData.stats || {});
    } catch {}
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file?.name.endsWith(".csv")) setSelectedFile(file);
  }, []);

  const handleUpload = async () => {
    if (!selectedFile) return;
    setUploading(true);
    // Show immediate feedback — backend responds after CSV parse
    setJobStatus({ status: "processing", progress: 5, step: "Uploading CSV...", total: 0, certificates: [], errors: [] });
    try {
      const data = await api.uploadCSV(selectedFile);
      setJobId(data.jobId);
      // Update with real server state (already at 10%)
      setJobStatus({ status: "processing", progress: data.total > 0 ? 10 : 5, step: `Parsed ${data.total} rows — generating certificates...`, total: data.total, certificates: [], errors: [] });
    } catch (err: any) {
      setJobStatus(null);
      setUploadError(err.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleRevoke = async () => {
    if (!revokeModal) return;
    try {
      await api.revokeCertificate(revokeModal.certId, revokeReason);
      setRevokeModal(null);
      setRevokeReason("");
      loadData();
    } catch (err: any) {
      alert("Revoke failed: " + err.message);
    }
  };

  const getCurrentStep = () => {
    if (!jobStatus) return -1;
    const step = jobStatus.step?.toLowerCase() || "";
    if (step.includes("pars") || step.includes("start")) return 0;
    if (step.includes("generat")) return 1;
    if (step.includes("ipfs") || step.includes("upload")) return 2;
    if (step.includes("mint")) return 3;
    if (step.includes("sav") || step.includes("database")) return 4;
    if (jobStatus.status === "done") return 5;
    return 1;
  };

  return (
    <div className={styles.page}>
      <Navbar />
      <div className={styles.layout}>
        {/* Sidebar */}
        <aside className={styles.sidebar}>
          <div className={styles.sidebarUser}>
            <div className={styles.avatar}>{user?.name?.[0] || "T"}</div>
            <div>
              <div className={styles.userName}>{user?.name || "Teacher"}</div>
              <div className={styles.userRole}>Teacher · {user?.institution?.name || "Institution"}</div>
            </div>
          </div>
          <nav className={styles.sidebarNav}>
            {[
              { key: "upload", icon: "📁", label: "Upload CSV" },
              { key: "certificates", icon: "🎓", label: "Certificates" },
              { key: "settings", icon: "⚙️", label: "Settings" },
            ].map((item) => (
              <button
                key={item.key}
                className={`${styles.navItem} ${activeTab === item.key ? styles.navItemActive : ""}`}
                onClick={() => setActiveTab(item.key as any)}
                id={`nav-${item.key}`}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          {/* Stats sidebar */}
          {stats && (
            <div className={styles.sidebarStats}>
              <div className={styles.sidebarStat}>
                <span className={styles.sidebarStatVal}>{stats.total || 0}</span>
                <span className={styles.sidebarStatLbl}>Total</span>
              </div>
              <div className={styles.sidebarStat}>
                <span className={styles.sidebarStatVal} style={{ color: "#10b981" }}>{stats.active || 0}</span>
                <span className={styles.sidebarStatLbl}>Active</span>
              </div>
              <div className={styles.sidebarStat}>
                <span className={styles.sidebarStatVal} style={{ color: "#ef4444" }}>{stats.revoked || 0}</span>
                <span className={styles.sidebarStatLbl}>Revoked</span>
              </div>
            </div>
          )}
        </aside>

        {/* Main Content */}
        <main className={styles.content}>
          {activeTab === "upload" && (
            <div>
              <h1 className={styles.pageTitle}>Upload Certificates</h1>
              <p className={styles.pageSubtitle}>Upload a CSV file to bulk-generate and mint NFT certificates</p>

              {uploadError && (
                <div style={{ padding: "14px 18px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 12, color: "#ef4444", marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span>⚠️ {uploadError}</span>
                  <button onClick={() => setUploadError("")} style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer", fontSize: 18 }}>×</button>
                </div>
              )}

              {/* Dropzone */}
              {!jobStatus && (
                <div
                  className={`${styles.dropzone} ${dragging ? styles.dragging : ""}`}
                  onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  id="csv-dropzone"
                >
                  <input
                    ref={fileInputRef} type="file" accept=".csv"
                    style={{ display: "none" }}
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  />
                  <div className={styles.dropzoneIcon}>📁</div>
                  {selectedFile ? (
                    <div>
                      <div className={styles.fileName}>✅ {selectedFile.name}</div>
                      <div className={styles.fileSize}>{(selectedFile.size / 1024).toFixed(1)} KB</div>
                    </div>
                  ) : (
                    <div>
                      <div className={styles.dropzoneText}>Drop your CSV file here or click to browse</div>
                      <div className={styles.dropzoneHint}>Columns: Name, EnrollmentNo, Course, Grade, Date, Email (optional)</div>
                    </div>
                  )}
                </div>
              )}

              {selectedFile && !jobStatus && (
                <div className={styles.uploadActions}>
                  <a href={api.getSampleCSV()} download className="btn-ghost">⬇ Download Sample CSV</a>
                  <button
                    className="btn-primary"
                    onClick={handleUpload}
                    disabled={uploading}
                    id="upload-btn"
                    style={{ padding: "14px 36px", fontSize: "16px" }}
                  >
                    {uploading ? <><span className="spinner" />Processing...</> : "⚡ Generate & Mint NFTs"}
                  </button>
                </div>
              )}

              {/* Minting Progress */}
              {jobStatus && (
                <div className={`glass-card ${styles.mintProgress}`}>
                  <div className={styles.mintHeader}>
                    <h3>NFT Minting Progress</h3>
                    <div className={styles.mintMeta}>
                      {jobStatus.total} certificates · {jobStatus.status === "done" ? "Complete" : "Processing"}
                    </div>
                  </div>

                  <div className="progress-bar" style={{ margin: "20px 0" }}>
                    <div className="progress-fill" style={{ width: `${jobStatus.progress || 0}%` }} />
                  </div>
                  <div className={styles.progressLabel}>{jobStatus.step} · {jobStatus.progress || 0}%</div>

                  <div className={styles.steps}>
                    {MINT_STEPS.map((step, i) => {
                      const current = getCurrentStep();
                      const isDone = i < current;
                      const isActive = i === current;
                      return (
                        <div key={step.key} className={`step-item ${isActive ? "active" : isDone ? "done" : ""}`}>
                          <div className={`step-dot ${isActive ? "active" : isDone ? "done" : "pending"}`}>
                            {isDone ? "✓" : isActive ? <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> : i + 1}
                          </div>
                          <div>
                            <div className={styles.stepLabel}>{step.icon} {step.label}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {jobStatus.status === "done" && (
                    <div className={styles.mintSuccess}>
                      <div style={{ fontSize: 40 }}>🎉</div>
                      <h3>Minting Complete!</h3>
                      <p>{jobStatus.certificates?.length || 0} NFT certificates minted successfully</p>
                      <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 16 }}>
                        <button className="btn-primary" onClick={() => { setJobStatus(null); setSelectedFile(null); setJobId(null); setActiveTab("certificates"); }}>
                          View Certificates →
                        </button>
                        <button className="btn-ghost" onClick={() => { setJobStatus(null); setSelectedFile(null); setJobId(null); }}>
                          Upload Another
                        </button>
                      </div>
                    </div>
                  )}

                  {jobStatus.errors?.length > 0 && (
                    <div className={styles.errorList}>
                      <h4>⚠️ Warnings ({jobStatus.errors.length})</h4>
                      {jobStatus.errors.slice(0, 5).map((e: string, i: number) => (
                        <div key={i} className={styles.errorItem}>{e}</div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* CSV format help */}
              {!jobStatus && !selectedFile && (
                <div className={`glass-card ${styles.csvHelp}`}>
                  <h3>📋 CSV Format</h3>
                  <div className={styles.csvExample}>
                    <code>Name,EnrollmentNo,Course,Grade,Date,Email</code>
                    <code>John Smith,CS2024001,Bachelor of CS,A+,2024-05-15,john@student.edu</code>
                    <code>Sarah Johnson,CS2024002,Bachelor of CS,A,2024-05-15,sarah@student.edu</code>
                  </div>
                  <a href={api.getSampleCSV()} download className="btn-ghost" style={{ marginTop: 16, display: "inline-flex" }}>
                    ⬇ Download Sample CSV
                  </a>
                </div>
              )}
            </div>
          )}

          {activeTab === "certificates" && (
            <div>
              <h1 className={styles.pageTitle}>Certificates</h1>
              <p className={styles.pageSubtitle}>{certificates.length} certificates issued by your institution</p>
              <div className={styles.certTable}>
                {certificates.length === 0 ? (
                  <div className={styles.emptyState}>
                    <div style={{ fontSize: 48 }}>🎓</div>
                    <h3>No certificates yet</h3>
                    <p>Upload a CSV to generate your first batch of NFT certificates</p>
                    <button className="btn-primary" onClick={() => setActiveTab("upload")}>Upload CSV →</button>
                  </div>
                ) : (
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Course</th>
                        <th>Grade</th>
                        <th>NFT Token</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {certificates.map((cert) => (
                        <tr key={cert.certId}>
                          <td>
                            <div style={{ color: "white", fontWeight: 600 }}>{cert.studentName}</div>
                            <div style={{ fontSize: 12, color: "#475569" }}>{cert.enrollmentNo}</div>
                          </td>
                          <td style={{ maxWidth: 200 }}>{cert.course}</td>
                          <td style={{ color: "#00d4ff", fontWeight: 600 }}>{cert.grade}</td>
                          <td>{cert.tokenId ? <span className="badge badge-neon">#{cert.tokenId}</span> : "—"}</td>
                          <td>
                            {cert.status === "active" && <span className="badge badge-verified">✅ Active</span>}
                            {cert.status === "revoked" && <span className="badge badge-revoked">❌ Revoked</span>}
                            {!["active","revoked"].includes(cert.status) && <span className="badge badge-pending">⏳ {cert.status}</span>}
                          </td>
                          <td>
                            <div style={{ display: "flex", gap: 8 }}>
                              <a href={`/certificate/${cert.certId}`} target="_blank" className="btn-ghost" style={{ padding: "6px 12px", fontSize: 12 }}>View</a>
                              {cert.status === "active" && (
                                <button onClick={() => setRevokeModal({ certId: cert.certId, name: cert.studentName })} style={{ padding: "6px 12px", fontSize: 12, background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444", borderRadius: 8, cursor: "pointer", fontFamily: "inherit" }}>
                                  Revoke
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {activeTab === "settings" && (
            <div>
              <h1 className={styles.pageTitle}>Institution Settings</h1>
              <p className={styles.pageSubtitle}>Configure your institution's branding and preferences</p>
              <div className={`glass-card ${styles.settingsCard}`}>
                <h3>Branding</h3>
                <div className={styles.settingsGrid}>
                  <div>
                    <label>Institution Name</label>
                    <input className="input-field" defaultValue={user?.institution?.name} style={{ marginTop: 8 }} />
                  </div>
                  <div>
                    <label>Short Name</label>
                    <input className="input-field" defaultValue={user?.institution?.shortName} style={{ marginTop: 8 }} />
                  </div>
                  <div>
                    <label>Primary Color</label>
                    <input type="color" defaultValue="#0f4c81" style={{ marginTop: 8, width: "100%", height: 44, borderRadius: 8, border: "1px solid rgba(0,212,255,0.2)", background: "none", cursor: "pointer" }} />
                  </div>
                  <div>
                    <label>Accent Color</label>
                    <input type="color" defaultValue="#00d4ff" style={{ marginTop: 8, width: "100%", height: 44, borderRadius: 8, border: "1px solid rgba(0,212,255,0.2)", background: "none", cursor: "pointer" }} />
                  </div>
                </div>
                <button className="btn-primary" style={{ marginTop: 24 }}>Save Settings</button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Revoke Modal */}
      {revokeModal && (
        <div className={styles.modalOverlay}>
          <div className={`glass-card ${styles.modal}`}>
            <h3>Revoke Certificate</h3>
            <p>Revoke certificate for <strong style={{ color: "#00d4ff" }}>{revokeModal.name}</strong>? This action will be recorded on blockchain.</p>
            <textarea
              className="input-field"
              placeholder="Reason for revocation..."
              value={revokeReason}
              onChange={(e) => setRevokeReason(e.target.value)}
              style={{ marginTop: 16, minHeight: 80, resize: "none" }}
            />
            <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", marginTop: 20 }}>
              <button className="btn-ghost" onClick={() => setRevokeModal(null)}>Cancel</button>
              <button onClick={handleRevoke} style={{ padding: "11px 24px", background: "rgba(239,68,68,0.2)", border: "1px solid rgba(239,68,68,0.4)", color: "#ef4444", borderRadius: 8, cursor: "pointer", fontFamily: "inherit", fontWeight: 600 }}>
                Revoke Certificate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
