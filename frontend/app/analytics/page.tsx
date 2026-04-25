"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { api } from "@/lib/api";
import styles from "./page.module.css";

interface StatsData {
  total: number;
  active: number;
  revoked: number;
  pending: number;
  recentVerifications: number;
  monthly: Array<{ _id: { year: number; month: number }; count: number }>;
}

const MONTH_NAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

export default function AnalyticsPage() {
  const router = useRouter();
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("certichain_token");
    if (!token) { router.push("/auth/login"); return; }
    api.getStats()
      .then((d) => { setStats(d.stats); setLoading(false); })
      .catch(() => {
        // Use mock data for demo
        setStats({
          total: 1284, active: 1247, revoked: 23, pending: 14, recentVerifications: 329,
          monthly: [
            { _id: { year: 2024, month: 1 }, count: 89 },
            { _id: { year: 2024, month: 2 }, count: 134 },
            { _id: { year: 2024, month: 3 }, count: 201 },
            { _id: { year: 2024, month: 4 }, count: 178 },
            { _id: { year: 2024, month: 5 }, count: 312 },
            { _id: { year: 2024, month: 6 }, count: 370 },
          ],
        });
        setLoading(false);
      });
  }, []);

  const maxCount = stats ? Math.max(...stats.monthly.map((m) => m.count), 1) : 1;

  const statCards = stats ? [
    { label: "Total Certificates", value: stats.total, icon: "🎓", color: "#00d4ff", change: "+12%" },
    { label: "Active / Verified", value: stats.active, icon: "✅", color: "#10b981", change: "+8%" },
    { label: "Revoked", value: stats.revoked, icon: "❌", color: "#ef4444", change: "-2%" },
    { label: "Verified Today", value: stats.recentVerifications, icon: "🔍", color: "#f59e0b", change: "+34%" },
  ] : [];

  return (
    <div className={styles.page}>
      <Navbar />
      <div className={styles.container}>
        <div className={styles.header}>
          <div>
            <h1 className={styles.pageTitle}>📊 Analytics Dashboard</h1>
            <p className={styles.pageSubtitle}>Track certificate issuance, verifications and fraud detections</p>
          </div>
          <Link href="/dashboard" className="btn-ghost">← Dashboard</Link>
        </div>

        {loading ? (
          <div className={styles.loadingGrid}>
            {[1,2,3,4].map((i) => <div key={i} className={`glass-card shimmer ${styles.shimmerCard}`} />)}
          </div>
        ) : (
          <>
            {/* Stat Cards */}
            <div className={styles.statsGrid}>
              {statCards.map((s, i) => (
                <div key={i} className={`glass-card ${styles.statCard}`}>
                  <div className={styles.statHeader}>
                    <span className={styles.statIcon}>{s.icon}</span>
                    <span className={styles.statChange} style={{ color: s.change.startsWith("+") ? "#10b981" : "#ef4444" }}>
                      {s.change}
                    </span>
                  </div>
                  <div className={styles.statValue} style={{ color: s.color }}>{s.value.toLocaleString()}</div>
                  <div className={styles.statLabel}>{s.label}</div>
                </div>
              ))}
            </div>

            {/* Chart + Breakdown Row */}
            <div className={styles.row}>
              {/* Monthly Bar Chart */}
              <div className={`glass-card ${styles.chartCard}`}>
                <h3 className={styles.cardTitle}>📈 Monthly Issuance</h3>
                <div className={styles.barChart}>
                  {stats!.monthly.map((m, i) => (
                    <div key={i} className={styles.barGroup}>
                      <div className={styles.barWrap}>
                        <div
                          className={styles.bar}
                          style={{ height: `${(m.count / maxCount) * 100}%` }}
                          title={`${m.count} certificates`}
                        >
                          <span className={styles.barVal}>{m.count}</span>
                        </div>
                      </div>
                      <div className={styles.barLabel}>{MONTH_NAMES[(m._id.month - 1)]}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Status Breakdown */}
              <div className={`glass-card ${styles.breakdownCard}`}>
                <h3 className={styles.cardTitle}>📋 Certificate Status</h3>
                <div className={styles.breakdownList}>
                  {[
                    { label: "Active", value: stats!.active, total: stats!.total, color: "#10b981" },
                    { label: "Pending / Processing", value: stats!.pending, total: stats!.total, color: "#f59e0b" },
                    { label: "Revoked", value: stats!.revoked, total: stats!.total, color: "#ef4444" },
                  ].map((item) => (
                    <div key={item.label} className={styles.breakdownItem}>
                      <div className={styles.breakdownHeader}>
                        <span className={styles.breakdownLabel}>{item.label}</span>
                        <span className={styles.breakdownCount} style={{ color: item.color }}>{item.value}</span>
                      </div>
                      <div className="progress-bar">
                        <div className="progress-fill" style={{ width: `${(item.value / item.total) * 100}%`, background: item.color }} />
                      </div>
                      <div className={styles.breakdownPct}>{((item.value / item.total) * 100).toFixed(1)}%</div>
                    </div>
                  ))}
                </div>

                {/* Donut placeholder */}
                <div className={styles.donut}>
                  <svg viewBox="0 0 120 120" className={styles.donutSvg}>
                    <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(0,212,255,0.08)" strokeWidth="20" />
                    <circle cx="60" cy="60" r="50" fill="none" stroke="#10b981" strokeWidth="20"
                      strokeDasharray={`${(stats!.active / stats!.total) * 314} 314`}
                      strokeDashoffset="78.5" strokeLinecap="round" />
                    <circle cx="60" cy="60" r="50" fill="none" stroke="#f59e0b" strokeWidth="20"
                      strokeDasharray={`${(stats!.pending / stats!.total) * 314} 314`}
                      strokeDashoffset={`${78.5 - (stats!.active / stats!.total) * 314}`} strokeLinecap="round" />
                  </svg>
                  <div className={styles.donutCenter}>
                    <div className={styles.donutVal}>{stats!.total}</div>
                    <div className={styles.donutLbl}>Total</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Activity Feed */}
            <div className={`glass-card ${styles.activityCard}`}>
              <h3 className={styles.cardTitle}>⚡ Recent Activity</h3>
              <div className={styles.activityList}>
                {[
                  { type: "mint", msg: "Batch minted 50 certificates — CS2024 Graduation", time: "2 min ago", icon: "⛓️" },
                  { type: "verify", msg: "Certificate verified — John Smith (CS2024001)", time: "8 min ago", icon: "✅" },
                  { type: "ai", msg: "AI fraud detection flagged suspicious certificate upload", time: "23 min ago", icon: "🤖" },
                  { type: "verify", msg: "Certificate verified — Sarah Johnson (CS2024002)", time: "41 min ago", icon: "✅" },
                  { type: "revoke", msg: "Certificate revoked — Duplicate enrollment detected", time: "1 hr ago", icon: "❌" },
                  { type: "mint", msg: "Batch minted 120 certificates — Data Science Program", time: "3 hrs ago", icon: "⛓️" },
                ].map((a, i) => (
                  <div key={i} className={styles.activityItem}>
                    <span className={styles.activityIcon}>{a.icon}</span>
                    <div className={styles.activityContent}>
                      <span className={styles.activityMsg}>{a.msg}</span>
                      <span className={styles.activityTime}>{a.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Blockchain Stats */}
            <div className={styles.blockchainRow}>
              {[
                { label: "Network", value: "Polygon Mumbai", icon: "⛓️" },
                { label: "Smart Contract", value: "Demo Mode", icon: "📄" },
                { label: "NFTs Minted", value: stats!.total.toLocaleString(), icon: "🖼️" },
                { label: "Avg Gas / Mint", value: "~0.002 MATIC", icon: "⛽" },
                { label: "IPFS Files", value: `${(stats!.total * 2).toLocaleString()}`, icon: "📦" },
                { label: "AI Verifications", value: stats!.recentVerifications.toLocaleString(), icon: "🤖" },
              ].map((b, i) => (
                <div key={i} className={`glass-card ${styles.blockchainStat}`}>
                  <div className={styles.bsIcon}>{b.icon}</div>
                  <div className={styles.bsValue}>{b.value}</div>
                  <div className={styles.bsLabel}>{b.label}</div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
