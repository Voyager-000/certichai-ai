import mongoose, { Document, Schema } from "mongoose";

export interface IInstitution extends Document {
  name: string;
  shortName: string;
  email: string;
  website?: string;
  address?: string;
  logoUrl?: string;
  logoPath?: string;
  
  // Branding
  primaryColor: string;
  secondaryColor: string;
  templateId: string;
  
  // Blockchain
  walletAddress?: string;
  contractAddress?: string;
  
  // Stats
  totalCertificates: number;
  activeCertificates: number;
  revokedCertificates: number;
  
  // Settings
  autoEmail: boolean;
  demoMode: boolean;
  
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const InstitutionSchema = new Schema<IInstitution>(
  {
    name: { type: String, required: true, unique: true },
    shortName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    website: { type: String },
    address: { type: String },
    logoUrl: { type: String },
    logoPath: { type: String },
    
    // Branding
    primaryColor: { type: String, default: "#0f4c81" },
    secondaryColor: { type: String, default: "#00d4ff" },
    templateId: { type: String, default: "default" },
    
    // Blockchain
    walletAddress: { type: String },
    contractAddress: { type: String },
    
    // Stats
    totalCertificates: { type: Number, default: 0 },
    activeCertificates: { type: Number, default: 0 },
    revokedCertificates: { type: Number, default: 0 },
    
    // Settings
    autoEmail: { type: Boolean, default: false },
    demoMode: { type: Boolean, default: true },
    
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Institution = mongoose.model<IInstitution>("Institution", InstitutionSchema);
