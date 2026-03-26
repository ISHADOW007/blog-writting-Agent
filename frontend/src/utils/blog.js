// Shared blog helpers used across the page and tab components.
export function slugify(title) {
  return (
    title
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9 _-]+/g, "")
      .replace(/\s+/g, "_")
      .replace(/^_+|_+$/g, "") || "blog"
  );
}

export function extractTitle(markdown, fallback = "blog") {
  const heading = markdown
    .split("\n")
    .find((line) => line.startsWith("# "))
    ?.slice(2)
    ?.trim();
  return heading || fallback;
}

export function downloadTextFile(filename, content) {
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function prettyNodeName(node) {
  if (!node) {
    return "Graph Update";
  }
  return node
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function extractEvidenceFromTrace(nodeTrace) {
  // Evidence may still exist in streamed node payloads even if the final result object is sparse.
  for (let index = nodeTrace.length - 1; index >= 0; index -= 1) {
    const payload = nodeTrace[index]?.payload;
    if (payload?.research?.evidence?.length) {
      return payload.research.evidence;
    }
    if (payload?.evidence?.length) {
      return payload.evidence;
    }
  }
  return [];
}
