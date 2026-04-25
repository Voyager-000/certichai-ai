import mongoose, { Document, Schema } from "mongoose";

export interface ICertificate extends Document {
  certId: string;
  studentName: string;
  enrollmentNo: string;
  course: string;
  grade: string;
  issueDate: string;
  institutionId: mongoose.Types.ObjectId;
  institutionName: string;
  
  // Blockchain
  tokenId?: number;
  txHash?: string;
  blockNumber?: number;
  contractAddress?: string;
  walletAddress?: string;
  
  // IPFS
  ipfsImageHash?: string;
  ipfsMetadataHash?: string;
  ipfsImageUrl?: string;
  ipfsMetadataUrl?: string;
  
  // Certificate files
  certificateImagePath?: string;
  certificatePdfPath?: string;
  qrCodeData?: string;
  qrCodePath?: string;
  
  // Security
  certHash: string;
  
  // Status
  status: "pending" | "generating" | "uploading" | "minting" | "active" | "revoked" | "failed";
  mintingStep?: string;
  errorMessage?: string;
  
  // Revocation
  revokedAt?: Date;
  revokedBy?: mongoose.Types.ObjectId;
  revokeReason?: string;
  
  // Analytics
  verificationCount: number;
  lastVerifiedAt?: Date;
  downloadCount: number;
  
  // Email
  emailSent: boolean;
  emailSentAt?: Date;
  
  createdAt: Date;
  updatedAt: Date;
}

const CertificateSchema = new Schema<ICertificate>(
  {
    certId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    studentName: { type: String, required: true, index: true },
    enrollmentNo: { type: String, required: true, index: true },
    course: { type: String, required: true },
    grade: { type: String, required: true },
    issueDate: { type: String, required: true },
    
    institutionId: { type: Schema.Types.ObjectId, ref: "Institution", required: true },
    institutionName: { type: String, required: true },

    // Blockchain
    tokenId: { type: Number },
    txHash: { type: String },
    blockNumber: { type: Number },
    contractAddress: { type: String },
    walletAddress: { type: String },

    // IPFS
    ipfsImageHash: { type: String },
    ipfsMetadataHash: { type: String },
    ipfsImageUrl: { type: String },
    ipfsMetadataUrl: { type: String },

    // Files
    certificateImagePath: { type: String },
    certificatePdfPath: { type: String },
    qrCodeData: { type: String },
    qrCodePath: { type: String },

    // Security
    certHash: { type: String, required: true, unique: true },

    // Status
    status: {
      type: String,
      enum: ["pending", "generating", "uploading", "minting", "active", "revoked", "failed"],
      default: "pending",
    },
    mintingStep: { type: String },
    errorMessage: { type: String },

    // Revocation
    revokedAt: { type: Date },
    revokedBy: { type: Schema.Types.ObjectId, ref: "User" },
    revokeReason: { type: String },

    // Analytics
    verificationCount: { type: Number, default: 0 },
    lastVerifiedAt: { type: Date },
    downloadCount: { type: Number, default: 0 },

    // Email
    emailSent: { type: Boolean, default: false },
    emailSentAt: { type: Date },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Text index for search
CertificateSchema.index({ studentName: "text", enrollmentNo: "text", course: "text" });
// Compound index for common queries
CertificateSchema.index({ institutionId: 1, status: 1 });
CertificateSchema.index({ certId: 1, status: 1 });

export const Certificate = mongoose.model<ICertificate>("Certificate", CertificateSchema);
