"use client";
import { useState, useCallback } from "react";
import Navbar from "@/components/Navbar";
import { api } from "@/lib/api";
import styles from "./page.module.css";

export default function VerifyPage() {
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [progress, setProgress] = useState(0);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) { setFile(f); setResult(null); }
  }, []);

  const handleVerify = async () => {
    if (!file) return;
    setVerifying(true); setResult(null); setProgress(0);

    // Animate progress
    const interval = setInterval(() => {
      setProgress((p) => (p < 85 ? p + Math.random() * 12 : p));
    }, 400);

    try {
      const data = await api.verifyAI(file);
      setProgress(100);
      setResult(data.result);
    } catch (err: any) {
      setResult({ authentic: false, confidence: 0, issues: [err.message], demo: true });
    } finally {
      clearInterval(interval);
      setVerifying(false);
    }
  };

  return (
    <div className={styles.page}>
      <Navbar />
      <div className={styles.container}>
        <div style={{ textAlign: "center", marginBottom: 48, paddingTop: 100 }}>
          <div className={styles.pageBadge}>🤖 AI-Powered Fraud Detection</div>
          <h1 className={styles.pageTitle}>
            Verify <span className="text-neon">Certificate Authenticity</span>
          </h1>
          <p className={styles.pageSubtitle}>
            Upload a certificate image or PDF. Our AI will extract text, compare it with blockchain records, and detect any tampering.
          </p>
        </div>

        <div className={styles.verifyLayout}>
          {/* Upload Panel */}
          <div className={`glass-card ${styles.uploadPanel}`}>
            <h2 className={styles.panelTitle}>📂 Upload Certificate</h2>
            <div
              className={`${styles.dropzone} ${dragging ? styles.dragging : ""}`}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={() => document.getElementById("ai-file-input")?.click()}
              id="ai-verify-dropzone"
            >
              <input
                id="ai-file-input" type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                style={{ display: "none" }}
                onChange={(e) => { setFile(e.target.files?.[0] || null); setResult(null); }}
              />
              {file ? (
                <div className={styles.filePreview}>
                  <div className={styles.fileIcon}>{file.type.includes("pdf") ? "📄" : "🖼️"}</div>
                  <div className={styles.fileName}>{file.name}</div>
                  <div className={styles.fileSize}>{(file.size / 1024).toFixed(1)} KB</div>
                </div>
              ) : (
                <div>
                  <div className={styles.dropIcon}>🔍</div>
                  <div className={styles.dropText}>Drop certificate here</div>
                  <div className={styles.dropHint}>JPG, PNG, WebP, or PDF · Max 20MB</div>
                </div>
              )}
            </div>

            {file && !verifying && !result && (
              <button className="btn-primary" onClick={handleVerify} id="verify-btn" style={{ width: "100%", marginTop: 16, padding: "14px", fontSize: "16px", justifyContent: "center" }}>
                🤖 Analyze with AI
              </button>
            )}

            {verifying && (
              <div className={styles.analyzingBox}>
                <div className={styles.analyzingTitle}>
                  <span className={styles.aiPulse} />
                  AI Analyzing...
                </div>
                <div className="progress-bar" style={{ margin: "12px 0" }}>
                  <div className="progress-fill" style={{ width: `${progress}%` }} />
                </div>
                <div className={styles.analyzingSteps}>
                  {["Extracting text with OCR", "Comparing with blockchain", "Running anomaly detection", "Generating fraud score"].map((step, i) => (
                    <div key={i} className={`${styles.aStep} ${progress > (i + 1) * 22 ? styles.aStepDone : progress > i * 22 ? styles.aStepActive : ""}`}>
                      <span className={styles.aStepDot}>{progress > (i + 1) * 22 ? "✓" : i + 1}</span>
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Capabilities */}
            <div className={styles.capabilities}>
              <h3>What AI Checks:</h3>
              {["OCR text extraction", "Blockchain hash comparison", "Font consistency analysis", "Layout anomaly detection", "Digital signature verification", "Metadata integrity check"].map((c, i) => (
                <div key={i} className={styles.capability}>
                  <span style={{ color: "#00d4ff" }}>◆</span> {c}
                </div>
              ))}
            </div>
          </div>

          {/* Result Panel */}
          <div className={styles.resultPanel}>
            {!result && !verifying && (
              <div className={`glass-card ${styles.resultPlaceholder}`}>
                <div style={{ fontSize: 64 }}>🛡️</div>
                <h3>Verification Results</h3>
                <p>Upload a certificate to see the AI analysis results here</p>
              </div>
            )}

            {result && (
              <div className={`glass-card ${styles.resultCard} ${result.authentic ? styles.authentic : styles.fake}`}>
                {/* Verdict */}
                <div className={styles.verdict}>
                  <div className={styles.verdictIcon}>{result.authentic ? "✅" : "❌"}</div>
                  <div>
                    <div className={styles.verdictTitle}>{result.authentic ? "AUTHENTIC" : "FAKE / TAMPERED"}</div>
                    <div className={styles.verdictSubtitle}>
                      {result.authentic ? "Certificate matches blockchain records" : "Certificate appears to be tampered or fraudulent"}
                    </div>
                  </div>
                </div>

                {/* Confidence */}
                <div className={styles.confidenceSection}>
                  <div className={styles.confidenceHeader}>
                    <span>Confidence Score</span>
                    <span className={styles.confidenceVal} style={{ color: result.authentic ? "#10b981" : "#ef4444" }}>
                      {result.confidence}%
                    </span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${result.confidence}%`, background: result.authentic ? "linear-gradient(135deg, #10b981, #00d4ff)" : "linear-gradient(135deg, #ef4444, #f59e0b)" }} />
                  </div>
                </div>

                {/* Metrics */}
                <div className={styles.metrics}>
                  {[
                    { label: "Blockchain Match", val: result.blockchain_match ? "✅ Match" : "❌ Mismatch", ok: result.blockchain_match },
                    { label: "OCR Confidence", val: `${result.ocr_confidence || result.confidence}%`, ok: (result.ocr_confidence || result.confidence) > 70 },
                    { label: "Anomaly Score", val: result.anomaly_score ? `${(result.anomaly_score * 100).toFixed(1)}%` : "N/A", ok: result.anomaly_score < 0.3 },
                    { label: "Font Consistent", val: result.font_consistency !== false ? "✅ Yes" : "❌ No", ok: result.font_consistency !== false },
                  ].map((m, i) => (
                    <div key={i} className={styles.metric}>
                      <span className={styles.metricLabel}>{m.label}</span>
                      <span className={styles.metricVal} style={{ color: m.ok ? "#10b981" : "#ef4444" }}>{m.val}</span>
                    </div>
                  ))}
                </div>

                {/* Extracted Text */}
                {result.extracted_text && (
                  <div className={styles.extractedSection}>
                    <h4>Extracted Data</h4>
                    {Object.entries(result.extracted_text).filter(([k]) => k !== "raw_text").map(([k, v]: any) => (
                      <div key={k} className={styles.extracted}>
                        <span className={styles.extractedKey}>{k.replace(/_/g, " ")}</span>
                        <span className={styles.extractedVal}>{v}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Issues */}
                {result.issues?.length > 0 && (
                  <div className={styles.issuesSection}>
                    <h4>⚠️ Issues Detected</h4>
                    {result.issues.map((issue: string, i: number) => (
                      <div key={i} className={styles.issue}>❌ {issue}</div>
                    ))}
                  </div>
                )}

                {result.demo && <div className={styles.demoNote}><span className="badge badge-demo">🔧 Demo Mode</span> Results are simulated for demonstration</div>}

                <button className="btn-ghost" onClick={() => { setResult(null); setFile(null); }} style={{ width: "100%", justifyContent: "center", marginTop: 8 }}>
                  Verify Another Certificate
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
