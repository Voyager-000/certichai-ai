from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import asyncio
import random
import time
import os
from typing import Optional

app = FastAPI(
    title="CertiChain AI Service",
    description="AI-based certificate OCR and fraud detection",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MOCK_MODE = os.getenv("AI_MOCK_MODE", "true").lower() == "true"

# Try importing real AI deps
try:
    import easyocr
    import cv2
    import numpy as np
    from PIL import Image
    import io
    HAS_REAL_AI = True
    reader = easyocr.Reader(['en'], gpu=False)
    print("✅ Real AI mode: EasyOCR + OpenCV loaded")
except ImportError:
    HAS_REAL_AI = False
    print("ℹ️ Real AI deps not installed. Running in smart mock mode.")


def analyze_certificate_mock(file_size: int, filename: str) -> dict:
    """Smart mock that generates realistic AI responses"""
    start = time.time()
    
    # Simulate processing time
    time.sleep(random.uniform(1.5, 3.0))
    
    # Determine authenticity based on file characteristics
    is_pdf = filename.lower().endswith('.pdf')
    authentic = random.random() > 0.25  # 75% chance authentic in demo
    
    confidence = random.randint(85, 98) if authentic else random.randint(22, 55)
    anomaly_score = random.uniform(0.02, 0.18) if authentic else random.uniform(0.55, 0.92)
    
    issues = []
    if not authentic:
        possible_issues = [
            "Font inconsistency detected in header region (expected: Cinzel, found: Arial clone)",
            "Digital watermark hash mismatch (expected: 0xA3F2...B91, found: corrupted)",
            "Layout bounding box deviation: ±23px from template baseline",
            "Metadata timestamp inconsistency (file modified after issuance)",
            "QR code payload mismatch with certificate data",
            "Color profile deviation detected in institutional seal area",
        ]
        issues = random.sample(possible_issues, random.randint(2, 4))
    
    processing_time = round(time.time() - start, 2)
    
    return {
        "authentic": authentic,
        "confidence": confidence,
        "anomaly_score": round(anomaly_score, 4),
        "extracted_text": {
            "student_name": "John Smith" if authentic else "J0hn Sm1th",
            "enrollment_no": "CS2024001",
            "course": "Bachelor of Computer Science",
            "grade": "A+",
            "issue_date": "2024-05-15",
            "institution_name": "Demo University of Technology",
            "certificate_id": "CC-1714012800-A3F2",
        },
        "blockchain_match": authentic,
        "ocr_confidence": random.randint(88, 97),
        "layout_score": round(random.uniform(0.88, 0.99) if authentic else random.uniform(0.45, 0.72), 4),
        "font_consistency": authentic,
        "watermark_valid": authentic,
        "issues": issues,
        "processing_time": processing_time,
        "model": "CertiChain-FraudNet-v1.2 (mock)",
        "demo": True,
    }


def analyze_certificate_real(image_bytes: bytes, filename: str) -> dict:
    """Real AI analysis using EasyOCR + OpenCV"""
    if not HAS_REAL_AI:
        raise RuntimeError("Real AI dependencies not installed")
    
    start = time.time()
    
    # Convert to PIL Image
    image = Image.open(io.BytesIO(image_bytes)).convert('RGB')
    img_array = np.array(image)
    
    # OCR
    results = reader.readtext(img_array)
    extracted_text = " ".join([r[1] for r in results])
    ocr_confidence = sum([r[2] for r in results]) / len(results) if results else 0
    
    # Basic fraud detection with OpenCV
    gray = cv2.cvtColor(img_array, cv2.COLOR_RGB2GRAY)
    
    # Check for noise/manipulation artifacts
    laplacian = cv2.Laplacian(gray, cv2.CV_64F)
    noise_level = float(laplacian.var())
    
    # Check image quality
    authentic = ocr_confidence > 0.7 and noise_level < 500
    confidence = int(ocr_confidence * 100)
    
    # Extract specific fields (simplified)
    extracted = {
        "raw_text": extracted_text[:500],
        "ocr_confidence": round(float(ocr_confidence), 4),
        "noise_level": round(noise_level, 2),
    }
    
    processing_time = round(time.time() - start, 2)
    
    return {
        "authentic": authentic,
        "confidence": confidence,
        "anomaly_score": round(1 - ocr_confidence, 4),
        "extracted_text": extracted,
        "blockchain_match": None,  # Would need DB lookup
        "ocr_confidence": confidence,
        "issues": [] if authentic else ["Low OCR confidence — potential tampering"],
        "processing_time": processing_time,
        "model": "CertiChain-FraudNet-v1.2 (EasyOCR+OpenCV)",
        "demo": False,
    }


@app.get("/")
async def root():
    return {
        "service": "CertiChain AI Service",
        "version": "1.0.0",
        "mode": "real" if (HAS_REAL_AI and not MOCK_MODE) else "mock",
        "endpoints": ["/verify", "/health"]
    }


@app.get("/health")
async def health():
    return {
        "status": "ok",
        "real_ai_available": HAS_REAL_AI,
        "mock_mode": MOCK_MODE or not HAS_REAL_AI,
    }


@app.post("/verify")
async def verify_certificate(file: UploadFile = File(...)):
    """
    Verify a certificate image/PDF using AI
    Returns: authenticity, confidence, extracted text, issues
    """
    if not file.content_type in ["image/jpeg", "image/png", "image/webp", "application/pdf"]:
        raise HTTPException(status_code=400, detail="Unsupported file type. Use JPG, PNG, or PDF.")
    
    contents = await file.read()
    
    if len(contents) > 20 * 1024 * 1024:  # 20MB limit
        raise HTTPException(status_code=413, detail="File too large. Maximum 20MB.")
    
    if HAS_REAL_AI and not MOCK_MODE:
        try:
            result = analyze_certificate_real(contents, file.filename or "cert")
        except Exception as e:
            print(f"Real AI failed: {e}, falling back to mock")
            result = analyze_certificate_mock(len(contents), file.filename or "cert")
    else:
        result = analyze_certificate_mock(len(contents), file.filename or "cert")
    
    return result


if __name__ == "__main__":
    port = int(os.getenv("PORT", "8001"))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
