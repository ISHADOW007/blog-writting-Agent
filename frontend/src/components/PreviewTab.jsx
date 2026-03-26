import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { resolveAssetUrl } from "../api";

// Preview tab renders the final markdown using the same image paths returned by the backend.
function PreviewTab({ result }) {
  const markdown = result?.final || "";
  if (!markdown) {
    return <p className="empty-state">No final markdown found.</p>;
  }

  return (
    <article className="markdown-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          img: ({ src = "", alt = "" }) => <img src={resolveAssetUrl(src)} alt={alt} loading="lazy" />,
          a: ({ href = "", children }) => (
            <a href={href} target="_blank" rel="noreferrer">
              {children}
            </a>
          ),
        }}
      >
        {markdown}
      </ReactMarkdown>
    </article>
  );
}

export default PreviewTab;
