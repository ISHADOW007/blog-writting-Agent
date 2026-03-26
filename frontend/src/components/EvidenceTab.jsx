import { extractEvidenceFromTrace } from "../utils/blog";

// Evidence is displayed from the final result when possible, with a trace fallback for streamed runs.
function EvidenceTab({ result, nodeTrace }) {
  const evidence = (result?.evidence && result.evidence.length ? result.evidence : extractEvidenceFromTrace(nodeTrace)) || [];

  if (evidence.length === 0) {
    return <p className="empty-state">No evidence returned for this blog. For saved markdown files, evidence is not stored unless it came from a fresh generated run.</p>;
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Title</th>
            <th>Published</th>
            <th>Source</th>
            <th>URL</th>
          </tr>
        </thead>
        <tbody>
          {evidence.map((item, index) => (
            <tr key={`${item.url}-${index}`}>
              <td>{item.title}</td>
              <td>{item.published_at || "-"}</td>
              <td>{item.source || "-"}</td>
              <td>
                <a href={item.url} target="_blank" rel="noreferrer">
                  Open source
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default EvidenceTab;
