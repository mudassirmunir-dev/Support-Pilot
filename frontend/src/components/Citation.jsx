export default function Citation({ source }) {
  return (
    <details className="citation">
      <summary>{source.file} &middot; Page {source.page}</summary>
      <blockquote>{source.excerpt}</blockquote>
    </details>
  );
}
