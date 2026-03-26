// Logs tab exposes raw streamed graph messages for debugging and demos.
function LogsTab({ logs }) {
  if (!logs.length) {
    return <p className="empty-state">No logs available yet.</p>;
  }

  return (
    <div className="log-box">
      <pre>{logs.join("\n\n")}</pre>
    </div>
  );
}

export default LogsTab;
