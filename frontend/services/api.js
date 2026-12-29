import axios from "axios";

import { getToken } from "../utils/auth";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
});

api.interceptors.request.use((config) => {
  const token = getToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export async function registerUser(payload) {
  const { data } = await api.post("/auth/register", payload);
  return data;
}

export async function sendVerificationCode(payload) {
  const { data } = await api.post("/auth/send-code", payload);
  return data;
}

export async function loginUser(payload) {
  const { data } = await api.post("/auth/login", payload);
  return data;
}

export async function adminLoginUser(payload) {
  const { data } = await api.post("/auth/admin/login", payload);
  return data;
}

export async function googleLoginUser(payload) {
  const { data } = await api.post("/auth/google", payload);
  return data;
}

export async function analyzeSubmission(payload) {
  const hasFile = Boolean(payload.file);

  if (hasFile) {
    const formData = new FormData();
    formData.append("title", payload.title || "");
    formData.append("text", payload.text || "");
    formData.append("url", payload.url || "");
    formData.append("file", payload.file);

    const { data } = await api.post("/analyze", formData, {
      headers: {
        "Content-Type": "multipart/form-data"
      }
    });

    return data;
  }

  const { data } = await api.post("/analyze", {
    title: payload.title,
    text: payload.text,
    url: payload.url
  });

  return data;
}

/**
 * Analyze a video — uploaded file OR social media/web URL
 * Supported URLs: YouTube, Instagram, Facebook, Twitter/X, TikTok, Vimeo, etc.
 */
export async function analyzeVideoSubmission(payload) {
  const formData = new FormData();
  formData.append("title", payload.title || "");

  if (payload.file) {
    // Uploaded video file
    formData.append("file", payload.file);
  } else if (payload.videoUrl) {
    // Social media / web URL
    formData.append("videoUrl", payload.videoUrl);
  }

  const { data } = await api.post("/analyze/video", formData, {
    headers: { "Content-Type": "multipart/form-data" }
  });

  return data;
}

/**
 * Analyze an audio file — any format
 * Supported: mp3, wav, ogg, m4a, aac, flac, webm, aiff, wma, opus, etc.
 */
export async function analyzeAudioSubmission(payload) {
  const formData = new FormData();
  formData.append("title", payload.title || "");
  formData.append("file", payload.file);

  const { data } = await api.post("/analyze/audio", formData, {
    headers: { "Content-Type": "multipart/form-data" }
  });

  return data;
}

export async function fetchHistory() {
  const { data } = await api.get("/history");
  return data;
}

export async function fetchArticleDetails(id) {
  const { data } = await api.get(`/article/${id}`);
  return data;
}

export async function fetchAdminOverview() {
  const { data } = await api.get("/admin/overview");
  return data;
}

export async function fetchAllUsers() {
  const { data } = await api.get("/admin/users");
  return data;
}

export async function fetchUserDetails(userId) {
  const { data } = await api.get(`/admin/users/${userId}`);
  return data;
}

export async function fetchDatabaseStats() {
  const { data } = await api.get("/admin/database-stats");
  return data;
}

export async function syncDataToSupabase() {
  const { data } = await api.post("/admin/sync-to-supabase");
  return data;
}

// ─── Payments ─────────────────────────────────────────────────────────────────

export async function submitUpiPayment(utrNumber) {
  const { data } = await api.post("/payments/verify-upi", { utrNumber });
  return data;
}

export async function fetchPendingPayments() {
  const { data } = await api.get("/payments/admin/pending");
  return data;
}

export async function approvePayment(id) {
  const { data } = await api.post(`/payments/admin/${id}/approve`);
  return data;
}

export async function rejectPayment(id, reason) {
  const { data } = await api.post(`/payments/admin/${id}/reject`, { reason });
  return data;
}

export default api;
