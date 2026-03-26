// These cards show the latest run snapshots emitted by the streaming API.
function SummaryStrip({ summaries }) {
  if (!summaries.length) {
    return null;
  }

  return (
    <section className="summary-strip">
      {summaries.slice(-3).map((summary, index) => (
        <div className="summary-card panel" key={`${summary.mode || "summary"}-${index}`}>
          <span className="summary-label">Run Snapshot</span>
          <strong>{summary.mode || "pending"}</strong>
          <span>{summary.evidence_count} evidence</span>
          <span>{summary.sections_done} sections</span>
          <span>Images: {summary.image_status || "pending"}</span>
        </div>
      ))}
    </section>
  );
}

export default SummaryStrip;
