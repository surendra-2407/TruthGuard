import Head from "next/head";
import { useRouter } from "next/router";
import { useRef, useState } from "react";

import ProtectedRoute from "../components/ProtectedRoute";
import AnalysisProgress from "../components/AnalysisProgress";
import { analyzeSubmission, analyzeVideoSubmission, analyzeAudioSubmission } from "../services/api";
import { useAuth } from "../utils/auth";

// ─── Tab config ───────────────────────────────────────────────────────────────

const TABS = [
  { id: "text",   label: "Text Analysis" },
  { id: "url",    label: "URL Analysis" },
  { id: "upload", label: "Image / File" },
  { id: "video",  label: "🎬 Video" },
  { id: "audio",  label: "🎵 Audio" }
];

// ─── Social media platform detector (client-side display only) ────────────────

function detectPlatformLabel(url) {
  if (!url) return "";
  const lower = url.toLowerCase();
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) return "YouTube";
  if (lower.includes("instagram.com")) return "Instagram";
  if (lower.includes("facebook.com") || lower.includes("fb.watch")) return "Facebook";
  if (lower.includes("twitter.com") || lower.includes("x.com")) return "Twitter / X";
  if (lower.includes("tiktok.com")) return "TikTok";
  if (lower.includes("reddit.com")) return "Reddit";
  if (lower.includes("vimeo.com")) return "Vimeo";
  return "Web Video";
}

// ─── Drag-drop zone ───────────────────────────────────────────────────────────

function DropZone({ accept, label, hint, icon, selectedFile, onFileChange, inputId }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileChange(file);
  }

  return (
    <div
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className="cursor-pointer rounded-[1.5rem] border-2 border-dashed p-6 transition-all"
      style={{
        borderColor: dragging ? "var(--accent)" : "var(--border-strong)",
        background: dragging ? "var(--accent-soft)" : "var(--surface-alt)"
      }}
    >
      <div className="flex flex-col items-center gap-3 text-center pointer-events-none">
        <span className="text-4xl">{icon}</span>
        <p className="text-sm font-medium">{label}</p>
        <p className="theme-text-secondary text-xs leading-6">{hint}</p>
        {selectedFile ? (
          <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold theme-accent-pill">
            ✓ {selectedFile.name}
          </span>
        ) : (
          <span className="theme-ghost-button rounded-full px-4 py-2 text-xs font-medium mt-1">
            Choose {accept.includes("video") ? "video" : "audio"} file
          </span>
        )}
      </div>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => onFileChange(e.target.files?.[0] || null)}
      />
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function AnalyzePage() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const fileInputRef = useRef(null);

  const [submitError, setSubmitError] = useState("");
  const [submittingMode, setSubmittingMode] = useState("");
  const [activeTab, setActiveTab] = useState("text");
  const [activeJobId, setActiveJobId] = useState(null);

  // Form states
  const [textForm, setTextForm]   = useState({ title: "", text: "" });
  const [urlForm,  setUrlForm]    = useState({ title: "", url: "" });
  const [uploadForm, setUploadForm] = useState({ title: "", file: null });
  const [videoForm,  setVideoForm]  = useState({ title: "", file: null, videoUrl: "" });
  const [audioForm,  setAudioForm]  = useState({ title: "", file: null });
  const [ocrStatus, setOcrStatus]   = useState("");

  // Derived
  const detectedPlatform = detectPlatformLabel(videoForm.videoUrl);

  // ── Generic runner ────────────────────────────────────────────────────────

  const runAnalysis = async (mode, payload) => {
    setSubmitError("");
    setSubmittingMode(mode);
    try {
      const result = await analyzeSubmission(payload);
      if (result?.id) {
        router.push(`/results/${result.id}`);
      } else {
        throw new Error("Invalid response from server");
      }
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Analysis failed. Please try again.");
    } finally {
      setSubmittingMode("");
    }
  };

  // ── Text ──────────────────────────────────────────────────────────────────

  const handleTextAnalyze = async (e) => {
    e.preventDefault();
    if (!textForm.text.trim()) { setSubmitError("Please enter some text to analyze"); return; }
    await runAnalysis("text", { title: textForm.title, text: textForm.text });
  };

  // ── URL ───────────────────────────────────────────────────────────────────

  const handleUrlAnalyze = async (e) => {
    e.preventDefault();
    if (!urlForm.url.trim()) { setSubmitError("Please enter a URL to analyze"); return; }
    await runAnalysis("url", { title: urlForm.title, url: urlForm.url });
  };

  // ── Image/File upload ─────────────────────────────────────────────────────

  const handleUploadAnalyze = async (e) => {
    e.preventDefault();
    if (!uploadForm.file) { setSubmitError("Please select a file to analyze"); return; }

    const file = uploadForm.file;
    const isImage = file.type.startsWith("image/");

    if (isImage) {
      setOcrStatus("Reading image text...");
      setSubmittingMode("upload");
      try {
        const { createWorker } = await import("tesseract.js");
        const worker = await createWorker("eng");
        const imageUrl = URL.createObjectURL(file);
        const { data } = await worker.recognize(imageUrl);
        await worker.terminate();
        URL.revokeObjectURL(imageUrl);
        const extractedText = (data.text || "").trim();
        setOcrStatus("");
        if (extractedText.length > 20) {
          await runAnalysis("upload", { title: uploadForm.title || file.name, text: extractedText });
        } else {
          await runAnalysis("upload", { title: uploadForm.title, file: uploadForm.file });
        }
      } catch (ocrErr) {
        setOcrStatus("");
        await runAnalysis("upload", { title: uploadForm.title, file: uploadForm.file });
      }
    } else {
      await runAnalysis("upload", { title: uploadForm.title, file: uploadForm.file });
    }
  };

  // ── Video ─────────────────────────────────────────────────────────────────

  const handleVideoAnalyze = async (e) => {
    e.preventDefault();
    setSubmitError("");

    if (!videoForm.file && !videoForm.videoUrl.trim()) {
      setSubmitError("Please upload a video file or enter a video URL (YouTube, Instagram, Facebook, Twitter/X, TikTok, etc.)");
      return;
    }

    setSubmittingMode("video");
    try {
      const payload = { title: videoForm.title };
      if (videoForm.file) {
        payload.file = videoForm.file;
      } else {
        payload.videoUrl = videoForm.videoUrl.trim();
      }
      const result = await analyzeVideoSubmission(payload);
      if (result?.jobId) {
        setActiveJobId(result.jobId);
      } else if (result?.id) {
        router.push(`/results/${result.id}`);
      } else {
        throw new Error("Invalid response from server");
      }
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Video analysis failed. Please try again.");
      setSubmittingMode("");
    } 
  };

  // ── Audio ─────────────────────────────────────────────────────────────────

  const handleAudioAnalyze = async (e) => {
    e.preventDefault();
    setSubmitError("");

    if (!audioForm.file) {
      setSubmitError("Please upload an audio file to analyze");
      return;
    }

    setSubmittingMode("audio");
    try {
      const result = await analyzeAudioSubmission({
        title: audioForm.title,
        file: audioForm.file
      });
      if (result?.jobId) {
        setActiveJobId(result.jobId);
      } else if (result?.id) {
        router.push(`/results/${result.id}`);
      } else {
        throw new Error("Invalid response from server");
      }
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Audio analysis failed. Please try again.");
      setSubmittingMode("");
    }
  };


  // ─────────────────────────────────────────────────────────────────────────

  return (
    <ProtectedRoute>
      <Head>
        <title>Analyze | TruthGuard</title>
      </Head>

      <div className="w-full">
        <section className="w-full theme-panel p-6 sm:p-8">
          <div className="w-full">
            <p className="theme-accent text-xs font-semibold uppercase tracking-[0.35em]">ANALYSIS DASHBOARD</p>
            <h1 className="mt-3 font-display text-3xl sm:text-4xl">
              Check news by text, URL, image, video, or audio
            </h1>
            <p className="theme-text-secondary mt-4 text-sm leading-7 sm:text-base">
              Select a tab below. Every modality produces a detailed credibility report with AI-powered verification.
            </p>
          </div>

          {/* ── Tab bar ── */}
          <div className="mt-6 w-full">
            <div
              className="flex flex-wrap gap-1 border-b"
              style={{ borderColor: "var(--border-strong)" }}
            >
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => { setActiveTab(tab.id); setSubmitError(""); }}
                  className={`px-5 py-3 text-sm font-semibold transition border-b-2 ${
                    activeTab === tab.id
                      ? "theme-accent border-current"
                      : "theme-text-secondary border-transparent hover:theme-text-primary"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* ── Error banner ── */}
          {submitError && (
            <div className="mt-6 rounded-3xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {submitError}
            </div>
          )}

          {/* ── Tab panels ── */}
          <div className="mt-8 w-full">

            {activeJobId ? (
              <AnalysisProgress
                jobId={activeJobId}
                onComplete={(result) => {
                  if (result?.id) {
                    router.push(`/results/${result.id}`);
                  }
                }}
                onError={(errMessage) => {
                  setSubmitError(errMessage);
                  setActiveJobId(null);
                  setSubmittingMode("");
                }}
              />
            ) : (
              <>
                {/* TEXT */}
            {activeTab === "text" && (
              <div className="w-full theme-panel p-6 rounded-[1.6rem]">
                <h2 className="text-xl font-semibold mb-2">Text Analysis</h2>
                <p className="theme-text-secondary mb-6 text-sm leading-6">
                  Paste article text or claims to verify their authenticity.
                </p>
                <form className="w-full max-w-2xl mx-auto grid gap-4" onSubmit={handleTextAnalyze}>
                  <div>
                    <label className="label" htmlFor="text-title">Title</label>
                    <input
                      id="text-title"
                      value={textForm.title}
                      onChange={(e) => setTextForm(c => ({ ...c, title: e.target.value }))}
                      className="input-shell w-full"
                      placeholder="Short headline"
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="text-body">News text</label>
                    <textarea
                      id="text-body"
                      value={textForm.text}
                      onChange={(e) => setTextForm(c => ({ ...c, text: e.target.value }))}
                      rows={8}
                      className="input-shell w-full min-h-[180px] resize-y"
                      placeholder="Paste the article text or the full claim here."
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submittingMode === "text"}
                    className="theme-primary-button rounded-full px-6 py-3 text-sm font-semibold disabled:opacity-70 w-full sm:w-auto"
                  >
                    {submittingMode === "text" ? "Analyzing text..." : "Analyze text"}
                  </button>
                </form>
              </div>
            )}

            {/* URL */}
            {activeTab === "url" && (
              <div className="w-full theme-panel p-6 rounded-[1.6rem]">
                <h2 className="text-xl font-semibold mb-2">URL Analysis</h2>
                <p className="theme-text-secondary mb-6 text-sm leading-6">
                  Enter a news article URL and TruthGuard will analyze the content for credibility.
                </p>
                <form className="w-full max-w-2xl mx-auto grid gap-4" onSubmit={handleUrlAnalyze}>
                  <div>
                    <label className="label" htmlFor="url-title">Optional title</label>
                    <input
                      id="url-title"
                      value={urlForm.title}
                      onChange={(e) => setUrlForm(c => ({ ...c, title: e.target.value }))}
                      className="input-shell w-full"
                      placeholder="Optional headline"
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="url-input">Article URL</label>
                    <input
                      id="url-input"
                      type="url"
                      value={urlForm.url}
                      onChange={(e) => setUrlForm(c => ({ ...c, url: e.target.value }))}
                      className="input-shell w-full"
                      placeholder="https://example.com/news-story"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submittingMode === "url"}
                    className="theme-primary-button rounded-full px-6 py-3 text-sm font-semibold disabled:opacity-70 w-full sm:w-auto"
                  >
                    {submittingMode === "url" ? "Reading URL..." : "Analyze URL"}
                  </button>
                </form>
              </div>
            )}

            {/* IMAGE / FILE */}
            {activeTab === "upload" && (
              <div className="w-full theme-panel p-6 rounded-[1.6rem]">
                <h2 className="text-xl font-semibold mb-2">Image / File Upload</h2>
                <p className="theme-text-secondary mb-6 text-sm leading-6">
                  Upload images, PDFs, or documents for comprehensive analysis and verification.
                </p>
                <form className="w-full max-w-2xl mx-auto grid gap-4" onSubmit={handleUploadAnalyze}>
                  <div>
                    <label className="label" htmlFor="upload-title">Optional title</label>
                    <input
                      id="upload-title"
                      value={uploadForm.title}
                      onChange={(e) => setUploadForm(c => ({ ...c, title: e.target.value }))}
                      className="input-shell w-full"
                      placeholder="Optional file title"
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="upload-file">Upload file</label>
                    <div
                      className="theme-card-alt rounded-[1.5rem] border border-dashed p-4"
                      style={{ borderColor: "var(--border-strong)" }}
                    >
                      <p className="text-sm font-medium">Choose a file to analyze</p>
                      <p className="theme-text-secondary mt-2 text-sm leading-6">
                        Supported: JPG, JPEG, PNG, WEBP, GIF, BMP, TIFF, SVG, PDF, TXT, and similar formats.
                      </p>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="theme-ghost-button mt-4 rounded-full px-4 py-2 text-sm font-medium"
                      >
                        Choose file
                      </button>
                      <input
                        ref={fileInputRef}
                        id="upload-file"
                        type="file"
                        accept="image/*,.pdf,.txt,.md,.rtf,.csv,.json"
                        className="hidden"
                        onChange={(e) => setUploadForm(c => ({ ...c, file: e.target.files?.[0] || null }))}
                      />
                      <p className="theme-text-secondary mt-3 text-sm">
                        {uploadForm.file ? `Selected: ${uploadForm.file.name}` : "No file selected yet."}
                      </p>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={submittingMode === "upload" || !uploadForm.file}
                    className="theme-primary-button rounded-full px-6 py-3 text-sm font-semibold disabled:opacity-70 w-full sm:w-auto"
                  >
                    {ocrStatus ? ocrStatus : submittingMode === "upload" ? "Analyzing file..." : "Analyze upload"}
                  </button>
                </form>
              </div>
            )}

            {/* VIDEO */}
            {activeTab === "video" && (
              <div className="w-full theme-panel p-6 rounded-[1.6rem]">
                <h2 className="text-xl font-semibold mb-1">Video Analysis</h2>
                <p className="theme-text-secondary mb-6 text-sm leading-6">
                  Upload a video file <strong>or</strong> paste a link from YouTube, Instagram, Facebook,
                  Twitter/X, TikTok, Vimeo, Reddit, or any other platform. TruthGuard will detect
                  deepfake artifacts, facial manipulation, and verify claims.
                </p>

                <form className="w-full max-w-2xl mx-auto grid gap-5" onSubmit={handleVideoAnalyze}>
                  <div>
                    <label className="label" htmlFor="video-title">Optional title</label>
                    <input
                      id="video-title"
                      value={videoForm.title}
                      onChange={(e) => setVideoForm(c => ({ ...c, title: e.target.value }))}
                      className="input-shell w-full"
                      placeholder="e.g. Viral clip about XYZ"
                    />
                  </div>

                  {/* Divider choice */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    {/* Drop zone */}
                    <div>
                      <p className="label mb-3">Upload a video file</p>
                      <DropZone
                        inputId="video-file"
                        accept="video/*,.mp4,.mov,.avi,.mkv,.webm,.flv,.wmv,.m4v,.3gp,.ts,.mpeg"
                        icon="🎬"
                        label="Drag & drop or click to upload"
                        hint="MP4, MOV, AVI, MKV, WEBM, FLV, WMV and more · Max 50 MB"
                        selectedFile={videoForm.file}
                        onFileChange={(file) => setVideoForm(c => ({ ...c, file, videoUrl: "" }))}
                      />
                    </div>

                    {/* URL input */}
                    <div className="flex flex-col">
                      <p className="label mb-3">Or paste a video URL</p>
                      <div className="flex-1 flex flex-col gap-3">
                        <input
                          id="video-url"
                          type="url"
                          value={videoForm.videoUrl}
                          onChange={(e) => setVideoForm(c => ({ ...c, videoUrl: e.target.value, file: null }))}
                          className="input-shell w-full"
                          placeholder="https://youtube.com/watch?v=... or instagram.com/p/..."
                        />

                        {/* Platform pills */}
                        <div className="flex flex-wrap gap-2">
                          {["YouTube", "Instagram", "Facebook", "Twitter/X", "TikTok", "Vimeo", "Reddit"].map(p => (
                            <span
                              key={p}
                              className="rounded-full px-2.5 py-1 text-xs font-medium theme-accent-pill"
                            >
                              {p}
                            </span>
                          ))}
                        </div>

                        {detectedPlatform && (
                          <p className="theme-text-secondary text-xs">
                            Detected: <strong>{detectedPlatform}</strong>
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Info box */}
                  <div className="rounded-2xl border px-4 py-3 text-xs leading-6 theme-text-secondary"
                    style={{ borderColor: "var(--accent-border)", background: "var(--accent-soft)" }}>
                    <strong className="theme-accent">What gets analyzed:</strong> frame-by-frame deepfake detection,
                    facial artifact scanning, lip-sync verification, speech transcription, claim extraction
                    and fact-checking against live sources.
                  </div>

                  <button
                    type="submit"
                    disabled={submittingMode === "video" || (!videoForm.file && !videoForm.videoUrl.trim())}
                    className="theme-primary-button rounded-full px-6 py-3 text-sm font-semibold disabled:opacity-70 w-full sm:w-auto"
                  >
                    {submittingMode === "video" ? "Analyzing video…" : "Analyze video"}
                  </button>
                </form>
              </div>
            )}

            {/* AUDIO */}
            {activeTab === "audio" && (
              <div className="w-full theme-panel p-6 rounded-[1.6rem]">
                <h2 className="text-xl font-semibold mb-1">Audio Analysis</h2>
                <p className="theme-text-secondary mb-6 text-sm leading-6">
                  Upload any audio recording. TruthGuard will detect synthetic speech, voice cloning,
                  audio splicing, and verify spoken claims for misinformation.
                </p>

                <form className="w-full max-w-2xl mx-auto grid gap-5" onSubmit={handleAudioAnalyze}>
                  <div>
                    <label className="label" htmlFor="audio-title">Optional title</label>
                    <input
                      id="audio-title"
                      value={audioForm.title}
                      onChange={(e) => setAudioForm(c => ({ ...c, title: e.target.value }))}
                      className="input-shell w-full"
                      placeholder="e.g. Podcast clip / Interview recording"
                    />
                  </div>

                  <div>
                    <p className="label mb-3">Upload audio file</p>
                    <DropZone
                      inputId="audio-file"
                      accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac,.webm,.aiff,.aif,.wma,.opus,.amr"
                      icon="🎵"
                      label="Drag & drop or click to upload"
                      hint="MP3, WAV, OGG, M4A, AAC, FLAC, WEBM, AIFF, WMA, OPUS, AMR and more · Max 50 MB"
                      selectedFile={audioForm.file}
                      onFileChange={(file) => setAudioForm(c => ({ ...c, file }))}
                    />
                  </div>

                  {/* Audio signals info */}
                  <div className="rounded-2xl border px-4 py-3 text-xs leading-6 theme-text-secondary"
                    style={{ borderColor: "var(--accent-border)", background: "var(--accent-soft)" }}>
                    <strong className="theme-accent">What gets analyzed:</strong> synthetic voice patterns,
                    voice cloning fingerprints, audio splicing artifacts, speech transcription, claim
                    extraction and real-time fact verification.
                  </div>

                  <button
                    type="submit"
                    disabled={submittingMode === "audio" || !audioForm.file}
                    className="theme-primary-button rounded-full px-6 py-3 text-sm font-semibold disabled:opacity-70 w-full sm:w-auto"
                  >
                    {submittingMode === "audio" ? "Analyzing audio…" : "Analyze audio"}
                  </button>
                </form>
              </div>
            )}
              </>
            )}

          </div>
        </section>
      </div>
    </ProtectedRoute>
  );
}
