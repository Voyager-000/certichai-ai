"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import ParticleBackground from "@/components/ParticleBackground";
import Navbar from "@/components/Navbar";
import { api } from "@/lib/api";
import styles from "./page.module.css";

interface SearchResult {
  certId: string;
  studentName: string;
  enrollmentNo: string;
  course: string;
  grade: string;
  issueDate: string;
  institutionName: string;
  status: string;
  tokenId?: number;
  txHash?: string;
  verificationStatus: string;
}

const STATS = [
  { label: "Certificates Issued", value: "12,847", icon: "🎓" },
  { label: "NFTs Minted", value: "12,847", icon: "⛓️" },
  { label: "Verifications Today", value: "3,291", icon: "✅" },
  { label: "Institutions", value: "147", icon: "🏛️" },
];

const FEATURES = [
  { icon: "📁", title: "CSV Bulk Upload", desc: "Upload hundreds of certificates instantly. Smart column detection handles any CSV format." },
  { icon: "⛓️", title: "NFT Minting", desc: "Each certificate becomes a tamper-proof NFT on Polygon blockchain with IPFS metadata." },
  { icon: "🤖", title: "AI Verification", desc: "OCR + anomaly detection verifies authenticity and flags tampered certificates." },
  { icon: "🔍", title: "Public Search", desc: "Anyone can verify any certificate instantly — no account required." },
  { icon: "📱", title: "QR Code Proof", desc: "Every certificate has a QR code linking to blockchain-verified public proof." },
  { icon: "🔐", title: "Fraud Detection", desc: "Advanced ML detects font changes, layout tampering, and metadata inconsistencies." },
];

export default function HomePage() {
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!query.trim() || query.trim().length < 2) return;
    setSearching(true);
    setError("");
    setSearched(false);
    try {
      const data = await api.search(query.trim());
      setResults(data.results || []);
      setSearched(true);
    } catch (err: any) {
      setError(err.message || "Search failed");
      setResults([]);
      setSearched(true);
    } finally {
      setSearching(false);
    }
  };

  return (
    <main className={styles.main}>
      <ParticleBackground />
      <Navbar />

      {/* Hero */}
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <div className={styles.heroBadge}>
            <span className="pulse-dot" />
            <span>Polygon Mumbai Testnet · IPFS · AI Powered</span>
          </div>

          <h1 className={styles.heroTitle}>
            The Future of
            <br />
            <span className="text-neon">Certificate Verification</span>
          </h1>

          <p className={styles.heroSubtitle}>
            Issue tamper-proof NFT certificates. Verified by AI. Secured by blockchain.
            Anyone can verify — no account needed.
          </p>

          {/* Search Bar */}
          <div className={styles.searchWrapper}>
            <form className={styles.searchBar} onSubmit={handleSearch}>
              <div className={styles.searchIcon}>🔍</div>
              <input
                ref={inputRef}
                id="certificate-search"
                type="text"
                className={styles.searchInput}
                placeholder="Search by student name, enrollment no, or certificate ID..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                autoComplete="off"
              />
              <button
                type="submit"
                className={styles.searchBtn}
                disabled={searching}
                id="search-submit-btn"
              >
                {searching ? <span className="spinner" style={{ width: 18, height: 18 }} /> : "Verify →"}
              </button>
            </form>
            <p className={styles.searchHint}>
              Try: <button onClick={() => { setQuery("John Smith"); }} className={styles.hintBtn}>"John Smith"</button>
              <button onClick={() => { setQuery("CS2024001"); }} className={styles.hintBtn}>"CS2024001"</button>
            </p>
          </div>

          {/* Search Results */}
          {searched && (
            <div className={styles.resultsSection}>
              {error ? (
                <div className={styles.errorBox}>⚠️ {error}</div>
              ) : results.length === 0 ? (
                <div className={styles.noResults}>
                  <div style={{ fontSize: 48 }}>🔍</div>
                  <h3>No Certificate Found</h3>
                  <p>No certificates match "<strong>{query}</strong>". Please check the name or ID.</p>
                  <span className="badge badge-revoked">❌ Not Found / Invalid</span>
                </div>
              ) : (
                <div className={styles.resultsList}>
                  <h3 className={styles.resultsTitle}>
                    Found {results.length} certificate{results.length > 1 ? "s" : ""}
                  </h3>
                  {results.map((r) => (
                    <div key={r.certId} className={`glass-card ${styles.resultCard}`}>
                      <div className={styles.resultHeader}>
                        <div>
                          <h4 className={styles.resultName}>{r.studentName}</h4>
                          <p className={styles.resultEnroll}>Enrollment: {r.enrollmentNo}</p>
                        </div>
                        <div className={styles.resultBadges}>
                          {r.verificationStatus === "verified" && (
                            <span className="badge badge-verified">✅ Verified</span>
                          )}
                          {r.verificationStatus === "revoked" && (
                            <span className="badge badge-revoked">❌ Revoked</span>
                          )}
                          {r.verificationStatus === "pending" && (
                            <span className="badge badge-pending">⏳ Pending</span>
                          )}
                          {r.tokenId && (
                            <span className="badge badge-neon">NFT #{r.tokenId}</span>
                          )}
                        </div>
                      </div>
                      <div className={styles.resultDetails}>
                        <div className={styles.resultDetail}>
                          <span className={styles.detailLabel}>Course</span>
                          <span className={styles.detailValue}>{r.course}</span>
                        </div>
                        <div className={styles.resultDetail}>
                          <span className={styles.detailLabel}>Institution</span>
                          <span className={styles.detailValue}>{r.institutionName}</span>
                        </div>
                        <div className={styles.resultDetail}>
                          <span className={styles.detailLabel}>Grade</span>
                          <span className={styles.detailValue} style={{ color: "#00d4ff" }}>{r.grade}</span>
                        </div>
                        <div className={styles.resultDetail}>
                          <span className={styles.detailLabel}>Issued</span>
                          <span className={styles.detailValue}>{r.issueDate}</span>
                        </div>
                      </div>
                      <div className={styles.resultFooter}>
                        {r.txHash && (
                          <span className={styles.txHash}>
                            TX: {r.txHash.substring(0, 18)}...
                          </span>
                        )}
                        <Link
                          href={`/certificate/${r.certId}`}
                          className="btn-primary"
                          style={{ padding: "8px 20px", fontSize: "13px" }}
                        >
                          View Full Certificate →
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* CTA Buttons */}
          {!searched && (
            <div className={styles.ctaButtons}>
              <Link href="/dashboard" className="btn-primary">
                🎓 Issue Certificates
              </Link>
              <Link href="/verify" className="btn-ghost">
                🤖 AI Verify Certificate
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Stats */}
      <section className={styles.statsSection}>
        <div className="container">
          <div className={styles.statsGrid}>
            {STATS.map((s) => (
              <div key={s.label} className={`glass-card ${styles.statCard}`}>
                <div className={styles.statIcon}>{s.icon}</div>
                <div className={styles.statValue}>{s.value}</div>
                <div className={styles.statLabel}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="section">
        <div className="container">
          <div style={{ textAlign: "center", marginBottom: 56 }}>
            <h2 className="section-title text-neon">Everything You Need</h2>
            <p className="section-subtitle">Blockchain security meets AI intelligence — built for institutions that demand the best.</p>
          </div>
          <div className="grid-3">
            {FEATURES.map((f, i) => (
              <div key={i} className={`glass-card ${styles.featureCard}`}>
                <div className={styles.featureIcon}>{f.icon}</div>
                <h3 className={styles.featureTitle}>{f.title}</h3>
                <p className={styles.featureDesc}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="section" style={{ background: "rgba(0,0,0,0.3)" }}>
        <div className="container">
          <div style={{ textAlign: "center", marginBottom: 56 }}>
            <h2 className="section-title">How It <span className="text-neon">Works</span></h2>
            <p className="section-subtitle">From CSV upload to blockchain-verified NFT in seconds</p>
          </div>
          <div className={styles.howSteps}>
            {[
              { n: "01", title: "Upload CSV", desc: "Upload your student data CSV. Our parser handles any format automatically.", icon: "📁" },
              { n: "02", title: "AI Generation", desc: "Beautiful certificates are generated with your institution's branding and QR codes.", icon: "⚡" },
              { n: "03", title: "IPFS Upload", desc: "Certificate images and metadata are pinned to IPFS permanently.", icon: "📤" },
              { n: "04", title: "NFT Minted", desc: "Each certificate is minted as an ERC-721 NFT on Polygon blockchain.", icon: "⛓️" },
            ].map((step, i) => (
              <div key={i} className={styles.howStep}>
                <div className={styles.stepNumber}>{step.n}</div>
                <div className={styles.stepIcon}>{step.icon}</div>
                <h3 className={styles.stepTitle}>{step.title}</h3>
                <p className={styles.stepDesc}>{step.desc}</p>
                {i < 3 && <div className={styles.stepArrow}>→</div>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className={styles.ctaBanner}>
        <div className="container" style={{ textAlign: "center" }}>
          <h2 className="section-title">Ready to Issue Blockchain Certificates?</h2>
          <p className="section-subtitle" style={{ margin: "16px auto 32px", maxWidth: 520 }}>
            Join 147+ institutions using CertiChain AI to secure their certificates on blockchain.
          </p>
          <div style={{ display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap" }}>
            <Link href="/auth/register" className="btn-primary" style={{ padding: "14px 36px", fontSize: "16px" }}>
              Get Started Free →
            </Link>
            <Link href="/verify" className="btn-ghost" style={{ padding: "14px 36px", fontSize: "16px" }}>
              Try AI Verification
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className={styles.footer}>
        <div className="container">
          <div className={styles.footerContent}>
            <div className={styles.footerBrand}>
              <div className={styles.footerLogo}>⛓ CertiChain <span style={{ color: "#00d4ff" }}>AI</span></div>
              <p>Blockchain-secured certificates for the modern world.</p>
            </div>
            <div className={styles.footerLinks}>
              <Link href="/verify">AI Verify</Link>
              <Link href="/dashboard">Dashboard</Link>
              <Link href="/analytics">Analytics</Link>
              <Link href="/auth/login">Login</Link>
            </div>
          </div>
          <div className={styles.footerBottom}>
            <p>© 2024 CertiChain AI · Built on Polygon · Powered by AI</p>
            <div className={styles.footerBadges}>
              <span className="badge badge-neon">⛓ Polygon</span>
              <span className="badge badge-demo">🤖 AI</span>
              <span className="badge badge-verified">🔒 IPFS</span>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
