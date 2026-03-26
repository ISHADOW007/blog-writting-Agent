const API_BASE = import.meta.env.VITE_API_BASE || "http://127.0.0.1:8000";

// Shared fetch helpers keep API error handling consistent across the UI.
async function readJson(response) {
  if (!response.ok) {
    let message = "Request failed.";
    try {
      const payload = await response.json();
      message = payload.detail || message;
    } catch {
      message = response.statusText || message;
    }
    throw new Error(message);
  }
  return response.json();
}

export async function fetchBlogs() {
  // Sidebar blog list endpoint.
  const response = await fetch(`${API_BASE}/api/blogs`);
  return readJson(response);
}

export async function fetchBlog(filename) {
  // Load one saved markdown file and whatever metadata exists for it.
  const response = await fetch(`${API_BASE}/api/blogs/${encodeURIComponent(filename)}`);
  return readJson(response);
}

export async function generateBlog({ topic, asOf, generateImages = true }) {
  // Convenience non-streaming request if we ever need a single final payload.
  const response = await fetch(`${API_BASE}/api/generate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      topic,
      as_of: asOf,
      generate_images: generateImages,
    }),
  });
  return readJson(response);
}

export async function streamGenerateBlog({ topic, asOf, generateImages = true, onProgress }) {
  // The main UI path uses NDJSON streaming so tabs can update while the graph runs.
  const response = await fetch(`${API_BASE}/api/generate/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      topic,
      as_of: asOf,
      generate_images: generateImages,
    }),
  });

  if (!response.ok) {
    await readJson(response);
  }

  if (!response.body) {
    throw new Error("Streaming is not supported in this browser.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finalPayload = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) {
        continue;
      }
      const parsed = JSON.parse(trimmed);
      if (parsed.type === "progress" && onProgress) {
        onProgress(parsed);
      }
      if (parsed.type === "final") {
        finalPayload = parsed;
      }
    }
  }

  if (!finalPayload) {
    throw new Error("Generation ended without a final response.");
  }

  return finalPayload;
}

export function getBundleUrl(filename) {
  // Build download URLs in one place so component code stays presentational.
  return `${API_BASE}/api/download/bundle/${encodeURIComponent(filename)}`;
}

export function getImagesZipUrl() {
  return `${API_BASE}/api/download/images`;
}

export function resolveAssetUrl(src) {
  // Convert relative markdown image paths into full backend URLs.
  if (!src) {
    return src;
  }
  if (src.startsWith("http://") || src.startsWith("https://")) {
    return src;
  }
  return `${API_BASE}/${src.replace(/^\.?\//, "")}`;
}
