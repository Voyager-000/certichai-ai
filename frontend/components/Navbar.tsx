"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import styles from "./Navbar.module.css";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    setLoggedIn(!!localStorage.getItem("certichain_token"));
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const logout = () => {
    localStorage.removeItem("certichain_token");
    localStorage.removeItem("certichain_user");
    setLoggedIn(false);
    window.location.href = "/";
  };

  return (
    <nav className={`${styles.nav} ${scrolled ? styles.scrolled : ""}`}>
      <div className={styles.container}>
        <Link href="/" className={styles.logo}>
          <span className={styles.logoIcon}>⛓</span>
          Certi<span className={styles.logoAccent}>Chain</span>
          <span className={styles.logoAi}> AI</span>
        </Link>

        <div className={styles.links}>
          <Link href="/" className={styles.link}>Home</Link>
          <Link href="/verify" className={styles.link}>Verify</Link>
          <Link href="/dashboard" className={styles.link}>Dashboard</Link>
          <Link href="/analytics" className={styles.link}>Analytics</Link>
        </div>

        <div className={styles.actions}>
          {loggedIn ? (
            <>
              <Link href="/dashboard" className="btn-ghost" style={{ padding: "8px 18px", fontSize: "14px" }}>Dashboard</Link>
              <button onClick={logout} className={styles.logoutBtn}>Logout</button>
            </>
          ) : (
            <>
              <Link href="/auth/login" className="btn-ghost" style={{ padding: "8px 18px", fontSize: "14px" }}>Login</Link>
              <Link href="/auth/register" className="btn-primary" style={{ padding: "8px 18px", fontSize: "14px" }}>Get Started</Link>
            </>
          )}
        </div>

        <button className={styles.hamburger} onClick={() => setMobileOpen(!mobileOpen)}>
          <span /><span /><span />
        </button>
      </div>

      {mobileOpen && (
        <div className={styles.mobileMenu}>
          <Link href="/" className={styles.mobileLink} onClick={() => setMobileOpen(false)}>Home</Link>
          <Link href="/verify" className={styles.mobileLink} onClick={() => setMobileOpen(false)}>AI Verify</Link>
          <Link href="/dashboard" className={styles.mobileLink} onClick={() => setMobileOpen(false)}>Dashboard</Link>
          <Link href="/auth/login" className={styles.mobileLink} onClick={() => setMobileOpen(false)}>Login</Link>
        </div>
      )}
    </nav>
  );
}
