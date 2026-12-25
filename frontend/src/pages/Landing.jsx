import { pilotSlug } from "../components/SitePilot";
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
        <div className="site-links">
          <a href="#features">Features</a><a href="#how">How it works</a>
          <a href="#pricing">Pricing</a><a href="#about">About</a><a href="#contact">Contact</a>
        </div>
        <button className="button secondary" onClick={() => onNavigate("login")}>Sign in</button>
      </nav>
      <section className="hero" id="features">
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
            <div className="handoff"><Icon name="ticket" /> Gift without a receipt? Ask the team to review your return.</div>
          </div>
        </section>
      </section>
      <section id="how" tabIndex={-1} aria-label="How it works">
        {steps.map(([icon, title, text]) => (
          <div key={icon}><Icon name={icon} /><h2>{title}</h2><p>{text}</p></div>
        ))}
      </section>
      <footer className="site-footer">
        <section id="about"><h2>About</h2><p>SupportPilot helps small teams answer policy questions and keep the exceptions in one shared inbox.</p></section>
        <section id="pricing"><h2>Pricing</h2><p>Free includes 100 questions per month and 5 documents. Pro includes 5,000 questions per month and 100 documents. Pro pricing is pending approval. Live checkout is unavailable.</p></section>
        <section id="contact"><h2>Contact</h2>
          <p><a href={"/help/" + pilotSlug + "#contact"}>Contact SupportPilot</a></p>
          <form className="form" onSubmit={event => {
            event.preventDefault();
            const slug = event.currentTarget.elements.store.value;
            location.assign("/help/" + encodeURIComponent(slug) + "#contact");
          }}>
            <label>Store address after /help/
              <input name="store" placeholder="e.g. north-store" required pattern="[a-z0-9]([a-z0-9]|-){1,62}"
                title="Enter your store’s published address without /help/" />
            </label>
            <button className="button secondary">Contact your store</button>
          </form>
          <p><a href="https://github.com/mudassirmunir-dev/Support-Pilot/issues/new">Ask the project team on GitHub</a>. Issues are public. Keep private details in your store’s support chat.</p></section>
        <div className="site-links"><a href="/privacy">Privacy</a><a href="/terms">Terms</a>
          {["policy", "rules", "pricing"].map(key => <a key={key} href={"/pilot/SupportPilot-" + key + ".pdf"}>{key} draft (PDF)</a>)}</div>
      </footer>
    </main>
  );
}
