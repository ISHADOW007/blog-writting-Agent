// Hero section summarizes the current workspace and exposes the main export actions.
function HeroSection({ blogTitle, generateImages, result, onDownloadMarkdown, bundleUrl }) {
  return (
    <section className="hero panel">
      <div className="hero-copy">
        <p className="eyebrow">Workspace</p>
        <h2>{blogTitle}</h2>
        <p className="hero-description">
          Build a full technical article with planning, evidence, markdown, assets, and execution logs in one flow.
        </p>
        <div className="hero-pills">
          <span>{generateImages ? "Images enabled" : "Images optional"}</span>
          <span>{result?.plan?.blog_kind || "Blog draft"}</span>
          <span>{result?.evidence?.length || 0} sources</span>
        </div>
      </div>
      <div className="hero-actions">
        <button className="secondary-button" type="button" disabled={!result?.final} onClick={onDownloadMarkdown}>
          Download Markdown
        </button>
        <a className={`secondary-button link-button ${!result?.final ? "disabled" : ""}`} href={result?.final ? bundleUrl : undefined}>
          Download Bundle
        </a>
      </div>
    </section>
  );
}

export default HeroSection;
