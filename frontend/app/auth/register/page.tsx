"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { api } from "@/lib/api";
import styles from "../login/page.module.css";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", institutionName: "", institutionShortName: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      const data = await api.register({ ...form, role: "teacher" });
      localStorage.setItem("certichain_token", data.token);
      localStorage.setItem("certichain_user", JSON.stringify(data.user));
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "Registration failed");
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
            <h1 className={styles.authTitle}>Create Account</h1>
            <p className={styles.authSubtitle}>Join CertiChain AI — issue NFT certificates in minutes</p>
          </div>
          <form onSubmit={handleRegister} className={styles.form}>
            <div className={styles.field}>
              <label>Full Name</label>
              <input id="reg-name" type="text" className="input-field" value={form.name} onChange={(e) => set("name", e.target.value)} required placeholder="Prof. John Smith" />
            </div>
            <div className={styles.field}>
              <label>Email Address</label>
              <input id="reg-email" type="email" className="input-field" value={form.email} onChange={(e) => set("email", e.target.value)} required placeholder="you@institution.edu" />
            </div>
            <div className={styles.field}>
              <label>Password</label>
              <input id="reg-password" type="password" className="input-field" value={form.password} onChange={(e) => set("password", e.target.value)} required placeholder="Min 6 characters" minLength={6} />
            </div>
            <div className={styles.field}>
              <label>Institution Name</label>
              <input id="reg-institution" type="text" className="input-field" value={form.institutionName} onChange={(e) => set("institutionName", e.target.value)} placeholder="e.g. MIT, IIT Delhi" />
            </div>
            <div className={styles.field}>
              <label>Short Name / Abbreviation</label>
              <input id="reg-short" type="text" className="input-field" value={form.institutionShortName} onChange={(e) => set("institutionShortName", e.target.value)} placeholder="e.g. MIT, IITD" />
            </div>
            {error && <div className={styles.error}>{error}</div>}
            <button type="submit" className="btn-primary" id="register-btn" disabled={loading} style={{ width: "100%", justifyContent: "center", padding: "14px" }}>
              {loading ? <><span className="spinner" /> Creating account...</> : "Create Account →"}
            </button>
          </form>
          <p className={styles.authSwitch}>
            Already have an account? <Link href="/auth/login">Sign in here</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
