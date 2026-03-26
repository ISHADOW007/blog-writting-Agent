import { prettyNodeName } from "../utils/blog";

// Small card used by the Plan tab to visualize one LangGraph node update.
function WorkflowCard({ entry, index }) {
  const summary = entry.summary || {};
  const payload = entry.payload || {};

  return (
    <article className="workflow-card">
      <div className="workflow-head">
        <div>
          <span className="workflow-step">Step {index + 1}</span>
          <h4>{prettyNodeName(entry.node)}</h4>
        </div>
        <span className="workflow-kind">{entry.kind}</span>
      </div>

      <div className="workflow-metrics">
        <span>Mode: {summary.mode || "-"}</span>
        <span>Research: {summary.needs_research === undefined ? "-" : summary.needs_research ? "Yes" : "No"}</span>
        <span>Queries: {(summary.queries || []).length}</span>
        <span>Evidence: {summary.evidence_count ?? 0}</span>
        <span>Tasks: {summary.tasks ?? 0}</span>
        <span>Images: {summary.images ?? 0}</span>
        <span>Sections: {summary.sections_done ?? 0}</span>
      </div>

      <details className="workflow-details">
        <summary>View node payload</summary>
        <pre>{JSON.stringify(payload, null, 2)}</pre>
      </details>
    </article>
  );
}

export default WorkflowCard;
