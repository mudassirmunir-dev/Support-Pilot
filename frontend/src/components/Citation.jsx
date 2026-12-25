export default function Citation({ source, expanded = false }) {
  return (
    <details className="citation" open={expanded}>
      <summary>{source.file || "Policy"} &middot; Page {source.page}</summary>
      {source.version && <p className="hint" title={source.version}>Cited version {String(source.version).slice(0, 8)}</p>}
      <blockquote>{source.excerpt}</blockquote>
    </details>
  );
}
