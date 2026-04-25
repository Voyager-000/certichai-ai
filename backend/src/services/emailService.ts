import nodemailer from "nodemailer";
import type Mail from "nodemailer/lib/mailer";
import * as fs from "fs";
import * as path from "path";

const EMAIL_ENABLED = process.env.EMAIL_ENABLED === "true";
const SMTP_HOST = process.env.SMTP_HOST || "smtp.gmail.com";
const SMTP_PORT = parseInt(process.env.SMTP_PORT || "587");
const SMTP_USER = process.env.SMTP_USER || "";
const SMTP_PASS = process.env.SMTP_PASS || "";
const EMAIL_FROM = process.env.EMAIL_FROM || "noreply@certichain.ai";
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000";

let transporter: nodemailer.Transporter | null = null;

if (EMAIL_ENABLED && SMTP_USER && SMTP_PASS) {
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  console.log("✅ Email service initialized");
} else {
  console.log("📧 Email service disabled (set EMAIL_ENABLED=true in .env)");
}

interface CertEmailData {
  studentName: string;
  studentEmail: string;
  course: string;
  grade: string;
  issueDate: string;
  certId: string;
  institutionName: string;
  tokenId?: number;
  txHash?: string;
  certificatePath?: string;
}

function generateEmailHTML(data: CertEmailData): string {
  const verifyUrl = `${FRONTEND_URL}/certificate/${data.certId}`;
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { margin: 0; padding: 0; background: #050a14; font-family: 'Segoe UI', sans-serif; }
    .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
    .header {
      background: linear-gradient(135deg, #0d1b3e, #0f4c81);
      border: 1px solid #00d4ff33;
      border-radius: 12px 12px 0 0;
      padding: 30px;
      text-align: center;
    }
    .logo { font-size: 28px; font-weight: 700; color: #00d4ff; letter-spacing: 2px; }
    .logo span { color: #fff; }
    .body {
      background: #0a0e1a;
      border: 1px solid #1a2a4a;
      border-top: none;
      padding: 30px;
    }
    h2 { color: #ffffff; font-size: 22px; margin: 0 0 20px; }
    p { color: #aaa; line-height: 1.6; margin: 0 0 15px; }
    .cert-card {
      background: linear-gradient(135deg, #0d1b3e, #0f2c5f);
      border: 1px solid #00d4ff33;
      border-radius: 8px;
      padding: 20px;
      margin: 20px 0;
    }
    .cert-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #1a2a4a; }
    .cert-label { color: #00d4ff; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; }
    .cert-value { color: #fff; font-weight: 500; }
    .btn {
      display: inline-block;
      background: linear-gradient(135deg, #0f4c81, #00d4ff);
      color: #fff;
      text-decoration: none;
      padding: 14px 30px;
      border-radius: 8px;
      font-weight: 600;
      font-size: 16px;
      margin: 20px 0;
    }
    .badge {
      display: inline-block;
      background: #00d4ff22;
      border: 1px solid #00d4ff44;
      color: #00d4ff;
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 12px;
    }
    .footer {
      background: #050a14;
      border: 1px solid #1a2a4a;
      border-top: none;
      border-radius: 0 0 12px 12px;
      padding: 20px;
      text-align: center;
    }
    .footer p { color: #555; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">Certi<span>Chain</span> AI</div>
      <div style="color: #aaa; font-size: 13px; margin-top: 5px;">Blockchain-Verified Certificate Platform</div>
    </div>
    <div class="body">
      <h2>🎓 Your Certificate is Ready!</h2>
      <p>Congratulations <strong style="color: #00d4ff;">${data.studentName}</strong>! Your certificate has been issued and secured on the blockchain.</p>
      <div class="cert-card">
        <div class="cert-row"><span class="cert-label">Student</span><span class="cert-value">${data.studentName}</span></div>
        <div class="cert-row"><span class="cert-label">Course</span><span class="cert-value">${data.course}</span></div>
        <div class="cert-row"><span class="cert-label">Grade</span><span class="cert-value">${data.grade}</span></div>
        <div class="cert-row"><span class="cert-label">Issue Date</span><span class="cert-value">${data.issueDate}</span></div>
        <div class="cert-row"><span class="cert-label">Institution</span><span class="cert-value">${data.institutionName}</span></div>
        ${data.tokenId ? `<div class="cert-row"><span class="cert-label">NFT Token ID</span><span class="cert-value">#${data.tokenId}</span></div>` : ""}
        <div style="padding: 10px 0 0; text-align: center;">
          <span class="badge">✅ Blockchain Verified</span>
          ${data.tokenId ? '<span class="badge" style="margin-left: 8px;">⛓️ NFT Minted</span>' : ""}
        </div>
      </div>
      <p style="text-align: center;">
        <a href="${verifyUrl}" class="btn">View & Download Certificate →</a>
      </p>
      <p style="font-size: 13px; color: #666; text-align: center;">
        Certificate ID: <code style="color: #00d4ff;">${data.certId}</code><br>
        Share this link for verification: <a href="${verifyUrl}" style="color: #00d4ff;">${verifyUrl}</a>
      </p>
    </div>
    <div class="footer">
      <p>CertiChain AI · Blockchain Certificate Platform</p>
      <p>This email was sent because a certificate was issued to this address.</p>
    </div>
  </div>
</body>
</html>`;
}

export async function sendCertificateEmail(data: CertEmailData): Promise<{ sent: boolean; reason?: string }> {
  if (!EMAIL_ENABLED || !transporter) {
    console.log(`📧 Email skipped (disabled): ${data.studentEmail}`);
    return { sent: false, reason: "Email service disabled" };
  }

  if (!data.studentEmail || !data.studentEmail.includes("@")) {
    return { sent: false, reason: "Invalid email address" };
  }

  try {
    const attachments: Mail.Attachment[] = [];
    if (data.certificatePath && fs.existsSync(data.certificatePath)) {
      attachments.push({
        filename: `certificate-${data.studentName.replace(/\s/g, "_")}.png`,
        path: data.certificatePath,
      });
    }

    await transporter.sendMail({
      from: `"CertiChain AI" <${EMAIL_FROM}>`,
      to: data.studentEmail,
      subject: `🎓 Your Certificate is Ready - ${data.course} | ${data.institutionName}`,
      html: generateEmailHTML(data),
      attachments,
    });

    console.log(`✅ Certificate email sent to ${data.studentEmail}`);
    return { sent: true };
  } catch (err: any) {
    console.error(`❌ Email failed for ${data.studentEmail}:`, err.message);
    return { sent: false, reason: err.message };
  }
}

export async function sendBatchEmails(
  certificates: CertEmailData[],
  onProgress?: (index: number, total: number) => void
): Promise<{ sent: number; failed: number }> {
  let sent = 0;
  let failed = 0;

  for (let i = 0; i < certificates.length; i++) {
    if (!certificates[i].studentEmail) { failed++; continue; }
    const result = await sendCertificateEmail(certificates[i]);
    result.sent ? sent++ : failed++;
    onProgress?.(i, certificates.length);

    // Rate limiting: 1 email per 100ms
    await new Promise((r) => setTimeout(r, 100));
  }

  return { sent, failed };
}
