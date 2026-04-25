import * as fs from "fs";
import * as path from "path";
import * as crypto from "crypto";
import QRCode from "qrcode";
import { ICertificate } from "../models/Certificate";
import { IInstitution } from "../models/Institution";

const CERTIFICATES_DIR = process.env.CERTIFICATES_DIR || "./certificates";
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000";

// Ensure directories exist
[CERTIFICATES_DIR, `${CERTIFICATES_DIR}/images`, `${CERTIFICATES_DIR}/pdfs`, `${CERTIFICATES_DIR}/qr`].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

export interface GeneratedCertificate {
  imageBuffer: Buffer;
  imagePath: string;
  qrCodeDataUrl: string;
  qrCodePath: string;
  certHash: string;
  certId: string;
}

function generateCertId(): string {
  return `CC-${Date.now()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

function generateCertHash(data: {
  studentName: string;
  enrollmentNo: string;
  course: string;
  grade: string;
  issueDate: string;
  institutionId: string;
}): string {
  const content = JSON.stringify(data);
  return crypto.createHash("sha256").update(content).digest("hex");
}

function getGradeColor(grade: string): string {
  const g = grade.toUpperCase();
  if (g.includes("A+") || g.includes("A*")) return "#FFD700";
  if (g.includes("A")) return "#00d4ff";
  if (g.includes("B+")) return "#7DF9FF";
  if (g.includes("B")) return "#90EE90";
  return "#FFFFFF";
}

function generateCertificateHTML(
  cert: {
    certId: string;
    studentName: string;
    enrollmentNo: string;
    course: string;
    grade: string;
    issueDate: string;
    certHash: string;
  },
  institution: { name: string; shortName: string; primaryColor: string; secondaryColor: string; logoUrl?: string },
  qrDataUrl: string
): string {
  const gradeColor = getGradeColor(cert.grade);
  const formattedDate = new Date(cert.issueDate).toLocaleDateString("en-US", {
    year: "numeric", month: "long", day: "numeric",
  });

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Certificate - ${cert.studentName}</title>
  <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700&family=Crimson+Text:ital,wght@0,400;0,600;1,400&family=Inter:wght@300;400;500&display=swap" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      width: 1122px; height: 794px;
      background: linear-gradient(135deg, #0a0e1a 0%, #0d1b3e 40%, #0a0e1a 100%);
      display: flex; align-items: center; justify-content: center;
      font-family: 'Crimson Text', serif;
      overflow: hidden;
    }
    .cert-outer {
      width: 1080px; height: 760px;
      border: 2px solid ${institution.primaryColor};
      padding: 3px;
      background: linear-gradient(135deg, ${institution.primaryColor}33, ${institution.secondaryColor}22);
      box-shadow: 0 0 60px ${institution.secondaryColor}44, inset 0 0 60px rgba(0,0,0,0.5);
      position: relative;
    }
    .cert-inner {
      width: 100%; height: 100%;
      border: 1px solid ${institution.secondaryColor}66;
      background: linear-gradient(135deg, #050a14ee, #0d1b3eee);
      padding: 40px 60px;
      position: relative;
      display: flex; flex-direction: column; align-items: center; justify-content: space-between;
    }
    /* Corner ornaments */
    .corner { position: absolute; width: 60px; height: 60px; }
    .corner::before, .corner::after { content: ''; position: absolute; background: ${institution.secondaryColor}; }
    .corner::before { width: 100%; height: 2px; top: 0; left: 0; }
    .corner::after { width: 2px; height: 100%; top: 0; left: 0; }
    .corner.tr { top: 10px; right: 10px; transform: rotate(90deg); }
    .corner.bl { bottom: 10px; left: 10px; transform: rotate(270deg); }
    .corner.br { bottom: 10px; right: 10px; transform: rotate(180deg); }
    .corner.tl { top: 10px; left: 10px; }

    /* Header */
    .header { text-align: center; width: 100%; }
    .institution-logo { width: 70px; height: 70px; margin: 0 auto 10px; }
    .institution-logo img { width: 100%; height: 100%; object-fit: contain; }
    .institution-name {
      font-family: 'Inter', sans-serif;
      font-size: 13px; font-weight: 300;
      color: ${institution.secondaryColor};
      letter-spacing: 4px; text-transform: uppercase;
      margin-bottom: 4px;
    }
    .cert-title {
      font-family: 'Cinzel', serif;
      font-size: 36px; font-weight: 700;
      color: #ffffff;
      letter-spacing: 3px; text-transform: uppercase;
      text-shadow: 0 0 30px ${institution.secondaryColor}88;
      margin: 8px 0 4px;
    }
    .cert-subtitle {
      font-family: 'Cinzel', serif;
      font-size: 14px; font-weight: 400;
      color: ${institution.secondaryColor};
      letter-spacing: 6px; text-transform: uppercase;
    }
    .divider {
      width: 300px; height: 1px;
      background: linear-gradient(to right, transparent, ${institution.secondaryColor}, transparent);
      margin: 12px auto;
    }

    /* Body */
    .body { text-align: center; width: 100%; }
    .presented-to {
      font-family: 'Crimson Text', serif;
      font-size: 16px; color: #aaa; font-style: italic;
      margin-bottom: 8px;
    }
    .student-name {
      font-family: 'Cinzel', serif;
      font-size: 48px; font-weight: 700;
      background: linear-gradient(135deg, #ffffff, ${institution.secondaryColor}, #ffffff);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      text-shadow: none;
      margin: 0 0 4px;
    }
    .enrollment {
      font-family: 'Inter', sans-serif;
      font-size: 12px; color: #777;
      letter-spacing: 3px; margin-bottom: 16px;
    }
    .completion-text {
      font-size: 16px; color: #ccc; font-style: italic; margin-bottom: 10px;
    }
    .course-name {
      font-family: 'Cinzel', serif;
      font-size: 24px; font-weight: 600;
      color: #fff;
      margin-bottom: 6px;
    }
    .grade-badge {
      display: inline-block;
      padding: 4px 20px;
      border: 1px solid ${gradeColor};
      border-radius: 20px;
      color: ${gradeColor};
      font-family: 'Inter', sans-serif;
      font-size: 14px; font-weight: 500;
      letter-spacing: 2px;
      box-shadow: 0 0 15px ${gradeColor}44;
      margin-bottom: 8px;
    }
    .issue-date {
      font-size: 14px; color: #888;
      font-style: italic;
    }

    /* Footer */
    .footer { width: 100%; display: flex; justify-content: space-between; align-items: flex-end; }
    .signature-block { text-align: center; }
    .sig-line {
      width: 160px; height: 1px;
      background: linear-gradient(to right, transparent, ${institution.secondaryColor}88, transparent);
      margin: 0 auto 6px;
    }
    .sig-label { font-size: 11px; color: #666; letter-spacing: 1px; }
    .sig-title { font-size: 12px; color: ${institution.secondaryColor}; font-weight: 500; }

    /* QR + cert ID */
    .qr-block { text-align: center; }
    .qr-block img { width: 80px; height: 80px; border: 1px solid ${institution.secondaryColor}44; border-radius: 4px; }
    .cert-id {
      font-family: 'Inter', sans-serif;
      font-size: 9px; color: #555;
      letter-spacing: 1px; margin-top: 4px;
    }
    .cert-hash {
      font-family: 'Inter', sans-serif;
      font-size: 7px; color: #444;
      letter-spacing: 0.5px; margin-top: 2px;
      max-width: 100px; word-break: break-all; text-align: center;
    }

    /* Blockchain badge */
    .blockchain-badge {
      position: absolute; bottom: 45px; left: 50%; transform: translateX(-50%);
      display: flex; align-items: center; gap: 6px;
      font-family: 'Inter', sans-serif;
      font-size: 9px; color: ${institution.secondaryColor}88;
      letter-spacing: 2px;
    }
    .bc-dot { width: 6px; height: 6px; background: ${institution.secondaryColor}; border-radius: 50%; }
  </style>
</head>
<body>
  <div class="cert-outer">
    <div class="cert-inner">
      <div class="corner tl"></div>
      <div class="corner tr"></div>
      <div class="corner bl"></div>
      <div class="corner br"></div>

      <div class="header">
        <div class="institution-name">${institution.name}</div>
        <div class="cert-title">Certificate</div>
        <div class="cert-subtitle">of Achievement</div>
        <div class="divider"></div>
      </div>

      <div class="body">
        <div class="presented-to">This is to certify that</div>
        <div class="student-name">${cert.studentName}</div>
        <div class="enrollment">Enrollment No: ${cert.enrollmentNo}</div>
        <div class="completion-text">has successfully completed</div>
        <div class="course-name">${cert.course}</div>
        <div class="grade-badge">Grade: ${cert.grade}</div>
        <br/>
        <div class="issue-date">Issued on ${formattedDate}</div>
      </div>

      <div class="footer">
        <div class="signature-block">
          <div class="sig-line"></div>
          <div class="sig-label">AUTHORIZED SIGNATORY</div>
          <div class="sig-title">${institution.shortName}</div>
        </div>
        <div class="signature-block">
          <div class="sig-line"></div>
          <div class="sig-label">DIRECTOR / PRINCIPAL</div>
          <div class="sig-title">${institution.name}</div>
        </div>
        <div class="qr-block">
          <img src="${qrDataUrl}" alt="Verify QR" />
          <div class="cert-id">${cert.certId}</div>
          <div class="cert-hash">${cert.certHash.substring(0, 20)}...</div>
        </div>
      </div>

      <div class="blockchain-badge">
        <div class="bc-dot"></div>
        BLOCKCHAIN VERIFIED · CERTICHAIN AI · NFT CERTIFICATE
        <div class="bc-dot"></div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

export async function generateCertificate(
  certData: {
    studentName: string;
    enrollmentNo: string;
    course: string;
    grade: string;
    issueDate: string;
    institutionId: string;
  },
  institution: IInstitution
): Promise<GeneratedCertificate> {
  const certId = generateCertId();
  const certHash = generateCertHash({ ...certData });

  // Generate QR code pointing to certificate verification page
  const verifyUrl = `${FRONTEND_URL}/certificate/${certId}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 200,
    margin: 1,
    color: {
      dark: "#00d4ff",
      light: "#00000000",
    },
  });

  // Save QR code image
  const qrPath = path.join(CERTIFICATES_DIR, "qr", `${certId}.png`);
  const qrBuffer = Buffer.from(qrDataUrl.split(",")[1], "base64");
  fs.writeFileSync(qrPath, qrBuffer);

  // Generate certificate HTML
  const html = generateCertificateHTML(
    { certId, ...certData, certHash },
    {
      name: institution.name,
      shortName: institution.shortName,
      primaryColor: institution.primaryColor || "#0f4c81",
      secondaryColor: institution.secondaryColor || "#00d4ff",
    },
    qrDataUrl
  );

  // Save HTML as a static certificate (we'll use puppeteer in production)
  // For demo mode, save the HTML file and return mock PNG
  const htmlPath = path.join(CERTIFICATES_DIR, "images", `${certId}.html`);
  fs.writeFileSync(htmlPath, html);

  // Try to use puppeteer if available, fallback to placeholder
  let imageBuffer: Buffer;
  let imagePath = path.join(CERTIFICATES_DIR, "images", `${certId}.png`);

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const puppeteer = (() => { try { return require("puppeteer-core"); } catch { return null; } })();
    if (puppeteer) {
      const browser = await puppeteer.launch({
        headless: true,
        args: ["--no-sandbox", "--disable-setuid-sandbox"],
        executablePath: process.env.CHROME_PATH || undefined,
      });
      const page = await browser.newPage();
      await page.setViewport({ width: 1122, height: 794 });
      await page.setContent(html, { waitUntil: "networkidle0" });
      imageBuffer = await page.screenshot({ type: "png" });
      await browser.close();
      fs.writeFileSync(imagePath, imageBuffer);
    } else {
      throw new Error("Puppeteer not available");
    }
  } catch {
    // Fallback: return HTML path as the certificate
    imageBuffer = Buffer.from(html);
    imagePath = htmlPath;
  }

  return {
    imageBuffer,
    imagePath,
    qrCodeDataUrl: qrDataUrl,
    qrCodePath: qrPath,
    certHash,
    certId,
  };
}

export { generateCertId, generateCertHash };
