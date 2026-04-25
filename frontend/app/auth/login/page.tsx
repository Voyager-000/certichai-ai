"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { api } from "@/lib/api";
import styles from "./page.module.css";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("teacher@dut.edu");
  const [password, setPassword] = useState("teacher123");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      const data = await api.login(email, password);
      localStorage.setItem("certichain_token", data.token);
      localStorage.setItem("certichain_user", JSON.stringify(data.user));
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <Navbar />
      <div className={styles.container}>
        <div className={`glass-card ${styles.authCard}`}>
          <div className={styles.authHeader}>
            <div className={styles.authLogo}>⛓</div>
            <h1 className={styles.authTitle}>Welcome Back</h1>
            <p className={styles.authSubtitle}>Sign in to your CertiChain AI account</p>
          </div>

          <div className={styles.demoNote}>
            🔑 <strong>Demo Login:</strong> teacher@dut.edu / teacher123
          </div>

          <form onSubmit={handleLogin} className={styles.form}>
            <div className={styles.field}>
              <label>Email Address</label>
              <input id="login-email" type="email" className="input-field" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="teacher@institution.edu" />
            </div>
            <div className={styles.field}>
              <label>Password</label>
              <input id="login-password" type="password" className="input-field" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="••••••••" />
            </div>
            {error && <div className={styles.error}>{error}</div>}
            <button type="submit" className="btn-primary" id="login-btn" disabled={loading} style={{ width: "100%", justifyContent: "center", padding: "14px" }}>
              {loading ? <><span className="spinner" /> Signing in...</> : "Sign In →"}
            </button>
          </form>

          <p className={styles.authSwitch}>
            Don't have an account? <Link href="/auth/register">Register here</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
