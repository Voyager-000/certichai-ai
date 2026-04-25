import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import path from "path";
import fs from "fs";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000";

// Ensure required directories exist
const dirs = [
  process.env.UPLOAD_DIR || "./uploads",
  process.env.CERTIFICATES_DIR || "./certificates",
  "./certificates/images",
  "./certificates/pdfs",
  "./certificates/qr",
  "./certificates/mock-ipfs",
];
dirs.forEach((dir) => { if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true }); });

// Middleware
app.use(cors({
  origin: [FRONTEND_URL, "http://localhost:3000", "http://localhost:3001"],
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Static files
app.use("/certificates", express.static(path.join(process.cwd(), "certificates")));
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

// Routes
import authRoutes from "./routes/auth";
import certificateRoutes from "./routes/certificates";
import uploadRoutes from "./routes/upload";
import searchRoutes from "./routes/search";
import verifyRoutes from "./routes/verify";

app.use("/api/auth", authRoutes);
app.use("/api/certificates", certificateRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/verify", verifyRoutes);

// Health check
app.get("/api/health", (_, res) => {
  res.json({
    status: "ok",
    service: "CertiChain AI Backend",
    version: "1.0.0",
    demoMode: process.env.DEMO_MODE === "true",
    aiMockMode: process.env.AI_MOCK_MODE === "true",
    timestamp: new Date().toISOString(),
    mongodb: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  });
});

// Global error handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("❌ Unhandled error:", err.message);
  res.status(err.status || 500).json({ success: false, message: err.message || "Internal server error" });
});

// Connect to MongoDB and start server
async function start() {
  try {
    let mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/certichain";

    // If using local MongoDB and it might not be running, try in-memory fallback
    const isLocalMongo = mongoUri.includes("localhost") || mongoUri.includes("127.0.0.1");
    
    try {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 3000 });
      console.log("✅ MongoDB connected:", mongoUri.replace(/\/\/.*@/, "//***@"));
    } catch (mongoErr) {
      if (isLocalMongo) {
        console.log("⚠️  Local MongoDB not found — starting in-memory MongoDB (dev only)...");
        try {
          const { MongoMemoryServer } = await import("mongodb-memory-server");
          const memServer = await MongoMemoryServer.create();
          mongoUri = memServer.getUri();
          await mongoose.connect(mongoUri);
          console.log("✅ In-memory MongoDB started (data resets on restart)");
        } catch (memErr) {
          console.error("❌ Could not start in-memory MongoDB:", memErr);
          console.error("   → Install MongoDB locally or set MONGODB_URI to an Atlas connection string");
          process.exit(1);
        }
      } else {
        throw mongoErr;
      }
    }

    // Seed demo institution if none exists
    const { Institution } = await import("./models/Institution");
    const { User } = await import("./models/User");
    const instCount = await Institution.countDocuments();
    if (instCount === 0) {
      const demoInst = await Institution.create({
        name: "Demo University of Technology",
        shortName: "DUT",
        email: "admin@dut.edu",
        primaryColor: "#0f4c81",
        secondaryColor: "#00d4ff",
        templateId: "default",
        demoMode: true,
        autoEmail: false,
      });
      await User.create({
        name: "Demo Teacher",
        email: "teacher@dut.edu",
        password: "teacher123",
        role: "teacher",
        institutionId: demoInst._id,
      });
      console.log("🌱 Demo institution seeded. Login: teacher@dut.edu / teacher123");
    }

    app.listen(PORT, () => {
      console.log(`\n🚀 CertiChain AI Backend running on port ${PORT}`);
      console.log(`   Mode: ${process.env.DEMO_MODE === "true" ? "DEMO" : "PRODUCTION"}`);
      console.log(`   Health: http://localhost:${PORT}/api/health`);
      console.log(`   Frontend: ${FRONTEND_URL}\n`);
    });
  } catch (err) {
    console.error("❌ Failed to start:", err);
    process.exit(1);
  }
}

start();

export default app;
