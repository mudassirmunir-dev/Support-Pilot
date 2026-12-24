import Brand, { Icon } from "../components/Brand";
import Citation from "../components/Citation";

const steps = [
  ["file", "Upload a policy", "Add a text PDF to your business workspace. Check when it’s indexed and ready."],
  ["chat", "Answer with sources", "Customers can open a citation to read the exact passage and page behind an answer."],
  ["ticket", "Resolve exceptions", "Customers confirm a ticket when they need help. Owners reply and resolve it in the queue."],
];

export default function Landing({ onNavigate }) {
  return (
    <main className="app-shell landing-shell">
      <nav className="nav" aria-label="Primary navigation">
        <Brand />
        <a className="how-link" href="#how">How it works</a>
        <button className="button secondary" onClick={() => onNavigate("login")}>Sign in</button>
      </nav>
      <section className="hero">
        <div>
          <h1 tabIndex={-1}>Customer answers.<br /><em>Backed by policy.</em></h1>
          <p className="lead">Upload your business policies. Customers get answers with page citations and can turn unresolved questions into support tickets.</p>
          <div className="button-row">
            <button className="button primary" onClick={() => onNavigate("register")}>
              Create your workspace <Icon name="arrow" />
            </button>
            <button className="text-button" onClick={() => onNavigate("login")}>Sign in</button>
          </div>
          <button className="text-button" onClick={() => onNavigate("customer")}>Customer access and invitations →</button>
        </div>
        <section className="preview" aria-label="Example cited answer">
          <div className="sample">
            <div className="sample-title"><Icon name="chat" /> Policy chat <span>Example</span></div>
            <p className="question">How long do I have to return an item?</p>
            <p>You can return unused items within <strong>14 days</strong> of delivery.</p>
            <Citation expanded source={{ file: "Returns policy.pdf", page: 1,
              excerpt: "Return unused items within 14 days of delivery." }} />
          </div>
        </section>
      </section>
      <section id="how" tabIndex={-1} aria-label="How it works">
        {steps.map(([icon, title, text]) => (
          <div key={icon}><Icon name={icon} /><h2>{title}</h2><p>{text}</p></div>
        ))}
      </section>
    </main>
  );
}
