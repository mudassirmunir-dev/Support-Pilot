export default function Citation({ source, expanded = false }) {
  return (
    <details className="citation" open={expanded}>
      <summary>{source.file} &middot; Page {source.page}</summary>
      <blockquote>{source.excerpt}</blockquote>
    </details>
  );
}
