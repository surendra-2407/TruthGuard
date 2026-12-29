export function formatDate(value) {
  if (!value) {
    return "Unknown date";
  }

  return new Date(value).toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short"
  });
}

export function verdictTone(verdict) {
  if (verdict === "Real") {
    return "bg-emerald-100 text-emerald-800";
  }

  if (verdict === "Fake") {
    return "bg-rose-100 text-rose-800";
  }

  return "bg-amber-100 text-amber-900";
}

export function formatInputType(value) {
  if (value === "url") return "URL check";
  if (value === "image") return "Image upload";
  if (value === "file") return "File upload";
  if (value === "mixed") return "Mixed input";
  if (value === "video") return "🎬 Video";
  if (value === "audio") return "🎵 Audio";
  return "Text check";
}

export function deepfakeRiskColor(level) {
  if (level === "High") return "#ef4444";
  if (level === "Medium") return "#f59e0b";
  return "#22c55e";
}

export function deepfakeRiskTone(level) {
  if (level === "High") return "bg-rose-100 text-rose-800";
  if (level === "Medium") return "bg-amber-100 text-amber-900";
  return "bg-emerald-100 text-emerald-800";
}

export function authenticityTone(result) {
  if (result === "Authentic") return "bg-emerald-100 text-emerald-800";
  if (result === "Likely Manipulated") return "bg-rose-100 text-rose-800";
  return "bg-amber-100 text-amber-900";
}
