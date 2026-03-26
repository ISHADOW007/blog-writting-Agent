// Sidebar owns the generation form and the saved-blog picker.
function BlogSidebar({
  theme,
  setTheme,
  topic,
  setTopic,
  asOf,
  setAsOf,
  generateImages,
  setGenerateImages,
  handleGenerate,
  generating,
  loadingBlogs,
  loadBlogs,
  blogs,
  selectedBlog,
  setSelectedBlog,
  handleLoadBlog,
}) {
  return (
    <aside className="sidebar">
      <div className="panel brand-panel">
        <div className="brand-topline">
          <p className="eyebrow">LangGraph + React</p>
          <button className="ghost-button theme-toggle" type="button" onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
            {theme === "light" ? "Dark Theme" : "Light Theme"}
          </button>
        </div>
        <h1>Blog Writing Agent</h1>
        <p className="muted">
          Generate research-backed technical posts, review the plan, and export the final bundle.
        </p>
        <div className="brand-orbit" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </div>

      <form className="panel form-panel" onSubmit={handleGenerate}>
        <div className="section-heading">
          <h2>Generate New Blog</h2>
        </div>

        <label className="field">
          <span>Topic</span>
          <textarea
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
            placeholder="Write a topic for the blog"
            rows={6}
          />
        </label>

        <label className="field">
          <span>As-of date</span>
          <input type="date" value={asOf} onChange={(event) => setAsOf(event.target.value)} />
        </label>

        <label className="field-check">
          <input
            type="checkbox"
            checked={generateImages}
            onChange={(event) => setGenerateImages(event.target.checked)}
          />
          <span>Generate images with Gemini</span>
        </label>
        <p className="muted helper-text">
          Keep this off if your Gemini image quota is exhausted. The blog can still generate normally.
        </p>

        <button className="primary-button" type="submit" disabled={generating}>
          {generating ? "Generating..." : "Generate Blog"}
        </button>
      </form>

      <div className="panel history-panel">
        <div className="section-heading">
          <h2>Past Blogs</h2>
          <button className="ghost-button" type="button" onClick={loadBlogs} disabled={loadingBlogs}>
            Refresh
          </button>
        </div>

        {loadingBlogs ? <p className="muted">Loading saved blogs...</p> : null}
        {!loadingBlogs && blogs.length === 0 ? <p className="muted">No saved blogs found.</p> : null}

        {!loadingBlogs && blogs.length > 0 ? (
          <>
            <div className="blog-list" role="radiogroup" aria-label="Saved blogs">
              {blogs.slice(0, 50).map((blog) => (
                <label key={blog.filename} className={`blog-option ${selectedBlog === blog.filename ? "active" : ""}`}>
                  <input
                    type="radio"
                    name="saved-blog"
                    value={blog.filename}
                    checked={selectedBlog === blog.filename}
                    onChange={() => setSelectedBlog(blog.filename)}
                  />
                  <span className="blog-option-title">{blog.title}</span>
                  <span className="blog-option-meta">{blog.filename}</span>
                </label>
              ))}
            </div>

            <button className="secondary-button" type="button" onClick={handleLoadBlog}>
              Load Selected Blog
            </button>
          </>
        ) : null}
      </div>
    </aside>
  );
}

export default BlogSidebar;
