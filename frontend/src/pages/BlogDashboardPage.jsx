import { useEffect, useMemo, useState } from "react";
import { fetchBlog, fetchBlogs, getBundleUrl, streamGenerateBlog } from "../api";
import BlogSidebar from "../components/BlogSidebar";
import HeroSection from "../components/HeroSection";
import SummaryStrip from "../components/SummaryStrip";
import PlanTab from "../components/PlanTab";
import EvidenceTab from "../components/EvidenceTab";
import PreviewTab from "../components/PreviewTab";
import ImagesTab from "../components/ImagesTab";
import LogsTab from "../components/LogsTab";
import { downloadTextFile, extractTitle, slugify } from "../utils/blog";

// Central page composition for the blog dashboard.
const TABS = [
  { id: "plan", label: "Plan" },
  { id: "evidence", label: "Evidence" },
  { id: "preview", label: "Markdown Preview" },
  { id: "images", label: "Images" },
  { id: "logs", label: "Logs" },
];

const today = new Date().toISOString().slice(0, 10);

function BlogDashboardPage() {
  // This page acts as the top-level UI orchestrator for the React app.
  // It keeps the main run state here and passes smaller slices down to presentational components.
  const [theme, setTheme] = useState(() => window.localStorage.getItem("bwa-theme") || "light");
  const [topic, setTopic] = useState("");
  const [asOf, setAsOf] = useState(today);
  const [blogs, setBlogs] = useState([]);
  const [selectedBlog, setSelectedBlog] = useState("");
  const [result, setResult] = useState(null);
  const [generateImages, setGenerateImages] = useState(false);
  const [logs, setLogs] = useState([]);
  const [summaries, setSummaries] = useState([]);
  const [nodeTrace, setNodeTrace] = useState([]);
  const [markdownFilename, setMarkdownFilename] = useState("blog.md");
  const [activeTab, setActiveTab] = useState("preview");
  const [loadingBlogs, setLoadingBlogs] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadBlogs();
  }, []);

  useEffect(() => {
    window.localStorage.setItem("bwa-theme", theme);
  }, [theme]);

  async function loadBlogs() {
    // Past blog metadata is fetched separately so the sidebar can stay useful
    // even before a new generation run starts.
    setLoadingBlogs(true);
    try {
      const items = await fetchBlogs();
      setBlogs(items);
      if (!selectedBlog && items[0]) {
        setSelectedBlog(items[0].filename);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingBlogs(false);
    }
  }

  async function handleGenerate(event) {
    event.preventDefault();
    if (!topic.trim()) {
      setError("Please enter a topic.");
      return;
    }

    setGenerating(true);
    setError("");
    setActiveTab("preview");
    setResult(null);
    setLogs([]);
    setSummaries([]);
    setNodeTrace([]);

    try {
      // During generation we keep updating local state from the streaming API
      // so the workflow/evidence/log tabs can render progressively.
      setActiveTab("plan");
      const payload = await streamGenerateBlog({
        topic: topic.trim(),
        asOf,
        generateImages,
        onProgress: (streamEvent) => {
          if (streamEvent.summary) {
            setSummaries((prev) => [...prev, streamEvent.summary]);
          }
          if (streamEvent.node_trace_entry) {
            setNodeTrace((prev) => [...prev, streamEvent.node_trace_entry]);
          }
          if (streamEvent.log) {
            setLogs((prev) => [...prev, streamEvent.log]);
          }
          if (streamEvent.state) {
            // The stream sends partial graph state snapshots; merge them into the
            // current result so each tab can render whatever data is available so far.
            setResult((prev) => ({
              plan: streamEvent.state.plan ?? prev?.plan ?? null,
              evidence: streamEvent.state.evidence ?? prev?.evidence ?? [],
              image_specs: streamEvent.state.image_specs ?? prev?.image_specs ?? [],
              image_status: streamEvent.state.image_status ?? prev?.image_status ?? null,
              image_message: streamEvent.state.image_message ?? prev?.image_message ?? null,
              final: streamEvent.state.final ?? prev?.final ?? "",
            }));
          }
        },
      });
      setResult(payload.result);
      setLogs(payload.logs || []);
      setNodeTrace(payload.node_trace || []);
      setMarkdownFilename(payload.markdown_filename || "blog.md");
      setActiveTab("preview");
      await loadBlogs();
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  }

  async function handleLoadBlog() {
    if (!selectedBlog) {
      return;
    }

    setError("");
    try {
      // Loading an older markdown file behaves differently from a fresh run:
      // only persisted file content is guaranteed to exist, not the full graph trace.
      const payload = await fetchBlog(selectedBlog);
      setResult(payload);
      setLogs([]);
      setSummaries([]);
      setNodeTrace([]);
      setMarkdownFilename(selectedBlog);
      setTopic(extractTitle(payload.final, selectedBlog.replace(/\.md$/i, "")));
      setActiveTab("preview");
    } catch (err) {
      setError(err.message);
    }
  }

  const imageFiles = useMemo(() => {
    // Images are referenced from markdown, so derive the gallery from the final content
    // instead of assuming every generated spec produced a visible asset.
    const finalMd = result?.final || "";
    return Array.from(finalMd.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g))
      .map((match) => match[1])
      .filter((src) => src && !src.startsWith("http://") && !src.startsWith("https://"));
  }, [result]);

  const blogTitle = useMemo(() => {
    // Prefer the planned title when available; otherwise fall back to the rendered markdown heading.
    if (result?.plan?.blog_title) {
      return result.plan.blog_title;
    }
    return extractTitle(result?.final || "", "blog");
  }, [result]);

  const fallbackFilename = `${slugify(blogTitle)}.md`;
  const currentFilename = markdownFilename || fallbackFilename;

  return (
    <div className="page-shell" data-theme={theme}>
      <BlogSidebar
        theme={theme}
        setTheme={setTheme}
        topic={topic}
        setTopic={setTopic}
        asOf={asOf}
        setAsOf={setAsOf}
        generateImages={generateImages}
        setGenerateImages={setGenerateImages}
        handleGenerate={handleGenerate}
        generating={generating}
        loadingBlogs={loadingBlogs}
        loadBlogs={loadBlogs}
        blogs={blogs}
        selectedBlog={selectedBlog}
        setSelectedBlog={setSelectedBlog}
        handleLoadBlog={handleLoadBlog}
      />

      <main className="content">
        <HeroSection
          blogTitle={blogTitle}
          generateImages={generateImages}
          result={result}
          onDownloadMarkdown={() => downloadTextFile(currentFilename, result?.final || "")}
          bundleUrl={getBundleUrl(currentFilename)}
        />

        {error ? <div className="alert error">{error}</div> : null}
        {result?.image_message ? (
          <div className={`alert ${result.image_status === "failed" ? "warning" : "info"}`}>{result.image_message}</div>
        ) : null}

        <SummaryStrip summaries={summaries} />

        <section className="panel tabs-panel">
          <div className="tabs" role="tablist" aria-label="Result sections">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                className={`tab-button ${activeTab === tab.id ? "active" : ""}`}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="tab-body">
            {activeTab === "plan" ? <PlanTab result={result} nodeTrace={nodeTrace} /> : null}
            {activeTab === "evidence" ? <EvidenceTab result={result} nodeTrace={nodeTrace} /> : null}
            {activeTab === "preview" ? <PreviewTab result={result} /> : null}
            {activeTab === "images" ? <ImagesTab result={result} imageFiles={imageFiles} /> : null}
            {activeTab === "logs" ? <LogsTab logs={logs} /> : null}
          </div>
        </section>
      </main>
    </div>
  );
}

export default BlogDashboardPage;
