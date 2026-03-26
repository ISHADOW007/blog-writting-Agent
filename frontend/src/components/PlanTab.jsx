import WorkflowCard from "./WorkflowCard";

// Plan tab combines the live workflow trace with the final structured writing plan.
function PlanTab({ result, nodeTrace }) {
  const plan = result?.plan;

  return (
    <div className="stack">
      {nodeTrace?.length ? (
        <section className="workflow-panel">
          <div className="section-header-block">
            <h3>Graph Workflow</h3>
            <p className="muted">Router, research, planning, worker execution, and reducer/image phases in run order.</p>
          </div>
          <div className="workflow-list">
            {nodeTrace.map((entry, index) => (
              <WorkflowCard entry={entry} index={index} key={`${entry.node || "update"}-${index}`} />
            ))}
          </div>
        </section>
      ) : null}

      {plan ? (
        <>
          <div className="meta-grid">
            <div className="meta-card">
              <span>Title</span>
              <strong>{plan.blog_title}</strong>
            </div>
            <div className="meta-card">
              <span>Audience</span>
              <strong>{plan.audience}</strong>
            </div>
            <div className="meta-card">
              <span>Tone</span>
              <strong>{plan.tone}</strong>
            </div>
            <div className="meta-card">
              <span>Blog kind</span>
              <strong>{plan.blog_kind || "explainer"}</strong>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Title</th>
                  <th>Target Words</th>
                  <th>Research</th>
                  <th>Citations</th>
                  <th>Code</th>
                  <th>Tags</th>
                </tr>
              </thead>
              <tbody>
                {(plan.tasks || []).map((task) => (
                  <tr key={task.id}>
                    <td>{task.id}</td>
                    <td>{task.title}</td>
                    <td>{task.target_words}</td>
                    <td>{task.requires_research ? "Yes" : "No"}</td>
                    <td>{task.requires_citations ? "Yes" : "No"}</td>
                    <td>{task.requires_code ? "Yes" : "No"}</td>
                    <td>{(task.tags || []).join(", ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="task-details-card">
            <h3>Task Details</h3>
            <pre>{JSON.stringify(plan.tasks || [], null, 2)}</pre>
          </div>
        </>
      ) : nodeTrace?.length ? (
        <p className="empty-state">Plan is still building. Workflow updates are shown above as each node finishes.</p>
      ) : (
        <p className="empty-state">No plan found in output.</p>
      )}
    </div>
  );
}

export default PlanTab;
