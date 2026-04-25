import express from "express";
import jwt from "jsonwebtoken";
import { User } from "../models/User";
import { Institution } from "../models/Institution";

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "certichain_secret";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

function generateToken(userId: string, role: string): string {
  return jwt.sign({ id: userId, role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN } as any);
}

// POST /api/auth/register
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role, institutionName, institutionShortName } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: "Name, email and password are required" });
    }

    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ success: false, message: "Email already registered" });

    // Create institution if teacher registering
    let institutionId;
    if (role === "teacher" && institutionName) {
      const inst = await Institution.findOne({ name: institutionName }) ||
        await Institution.create({
          name: institutionName,
          shortName: institutionShortName || institutionName.substring(0, 10),
          email,
        });
      institutionId = inst._id;
    }

    const user = await User.create({ name, email, password, role: role || "teacher", institutionId });
    const token = generateToken(user._id.toString(), user.role);

    res.status(201).json({
      success: true,
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role, institutionId },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: "Email and password required" });

    const user = await User.findOne({ email }).select("+password");
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    if (!user.isActive) return res.status(403).json({ success: false, message: "Account deactivated" });

    user.lastLogin = new Date();
    await user.save();

    const token = generateToken(user._id.toString(), user.role);
    const institution = user.institutionId ? await Institution.findById(user.institutionId) : null;

    res.json({
      success: true,
      token,
      user: {
        id: user._id, name: user.name, email: user.email, role: user.role,
        institution: institution ? { id: institution._id, name: institution.name, shortName: institution.shortName } : null,
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/auth/me
router.get("/me", async (req, res) => {
  try {
    const token = req.headers.authorization?.replace("Bearer ", "");
    if (!token) return res.status(401).json({ success: false, message: "No token" });

    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; role: string };
    const user = await User.findById(decoded.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    const institution = user.institutionId ? await Institution.findById(user.institutionId) : null;
    res.json({ success: true, user: { ...user.toJSON(), institution } });
  } catch {
    res.status(401).json({ success: false, message: "Invalid token" });
  }
});

export default router;
