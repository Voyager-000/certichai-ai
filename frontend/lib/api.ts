const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

async function apiFetch(path: string, options?: RequestInit) {
  const token = typeof window !== "undefined" ? localStorage.getItem("certichain_token") : null;
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.headers || {}),
    },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    apiFetch("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  register: (body: any) =>
    apiFetch("/auth/register", { method: "POST", body: JSON.stringify(body) }),
  me: () => apiFetch("/auth/me"),

  // Search (public)
  search: (q: string) => apiFetch(`/search?q=${encodeURIComponent(q)}`),

  // Certificates
  getCertificates: (params?: string) => apiFetch(`/certificates?${params || ""}`),
  getCertificate: (certId: string) => apiFetch(`/certificates/${certId}`),
  revokeCertificate: (certId: string, reason: string) =>
    apiFetch(`/certificates/${certId}/revoke`, { method: "POST", body: JSON.stringify({ reason }) }),
  getStats: () => apiFetch("/certificates/stats/overview"),

  // Upload
  uploadCSV: async (file: File) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("certichain_token") : null;
    const formData = new FormData();
    formData.append("csv", file);
    const res = await fetch(`${API_BASE}/upload/csv`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Upload failed");
    return data;
  },
  getJobStatus: (jobId: string) => apiFetch(`/upload/job/${jobId}`),
  getSampleCSV: () => `${API_BASE}/upload/sample-csv`,

  // AI Verify
  verifyAI: async (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(`${API_BASE}/verify/ai`, { method: "POST", body: formData });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Verification failed");
    return data;
  },
};
