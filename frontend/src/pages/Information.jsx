import usePlans from "../api/plans";
import { supportUrl } from "../components/PilotLauncher";
import { Icon } from "../components/Brand";

import excerpts from "../pilot-sources.json";

function Download({ document }) {
  const name = document === "privacy" ? "policy" : document === "acceptable-use" ? "rules" : document;
  const lines = Object.entries(excerpts).filter(([,group]) => group === name);
  if (!lines.length) return null;
  return <section className="document-copy">
    <details className="record">
      <summary>Read the {name} draft</summary>
      <ul>{lines.map(([text]) => <li key={text}>{text}</li>)}</ul>
    </details>
    <a className="button secondary" href={"/pilot/SupportPilot-" + name + ".pdf"} download>
      Download {name} draft (PDF)
    </a>
  </section>;
}

export const pages = {
  "/": "Home", "/features": "Features", "/product": "Product", "/solutions": "Solutions", "/how-it-works": "How it works",
  "/pricing": "Pricing", "/faq": "Help & FAQ", "/about": "About", "/contact": "Contact",
  "/privacy": "Privacy", "/terms": "Terms", "/acceptable-use": "Acceptable use",
};

export const steps = [
  ["file", "Upload your policies", "Add a text PDF to your workspace. Check its indexing status and choose which versions to publish."],
  ["book", "Answer with evidence", "Visitors ask in plain language. They can expand a citation to check the page and exact wording."],
  ["ticket", "Hand off to a person", "When a policy falls short, customers confirm a ticket. Your team sees the question, replies and resolves it."],
];

const copy = {
  "/product": ["One place for answers and follow-up.", "Publish a help page or add the same assistant to your website.", [
    ["file", "Policy library", "Replace outdated PDFs and explicitly select the versions visitors can search."],
    ["chat", "Branded help", "Choose a name, greeting, logo and support hours. Preview them before publishing."],
    ["chart", "Support reports", "Review question volume, delivery failures, handoffs and resolved tickets from your workspace."],
  ]],
  "/solutions": ["Help for everyday questions.", "Examples of how teams can connect a policy to a support decision.", [
    ["ticket", "Retail returns", "Explain the return window from a published policy. Route gift exceptions to the store."],
    ["chat", "Service teams", "Answer common booking questions. Keep private changes and account details with a verified team member."],
    ["book", "Product support", "Point customers to instructions in a manual. Pass unresolved problems to the inbox with context."],
  ]],
  "/how-it-works": ["From PDF to a resolved ticket.", "Start with a workspace and a readable text PDF.", steps],
  "/about": ["Why we built SupportPilot.", "Customers deserve to see where an answer came from and who can help if it falls short.", [
    ["book", "Traceable answers", "The source passage stays close to the answer so visitors can check the details."],
    ["file", "Control over publication", "Businesses decide which indexed documents can appear in guest answers."],
    ["ticket", "A clear next step", "A confirmed handoff gives the customer a reference and the team a record to resolve."],
  ]],
};

const policies = {
  "/privacy": [
    ["Account information", "Signing in uses an email address and a browser session. The service stores memberships, documents, conversations and tickets."],
    ["What is shared", "Guest questions are checked against published documents. A ticket gives the business access to the question and related conversation. Its reply may trigger email."],
    ["Protect your information", "Keep private tracking links to yourself. Close tracking and sign out on shared devices. Contact the business directly about its records."],
  ],
  "/terms": [
    ["Workspace responsibilities", "Use your own account. Only publish content you have permission to share and keep your policies current."],
    ["Answers and decisions", "Answers can be incomplete. Review the cited page and ask the business to confirm exceptions before relying on a response."],
    ["Service limits", "Workspace limits depend on the plan. Commercial terms and live payments are pending approval."],
  ],
  "/acceptable-use": [
    ["Respect access controls", "Only access businesses and records you are authorized to use. Never share private links or use another person’s identity."],
    ["Protect customers", "Keep passwords, payment details and sensitive personal records out of public documents and questions."],
    ["Use support responsibly", "Do not send spam, harass support teams or interfere with the service. Report problems without posting personal details publicly."],
  ],
};

const questions = [
  ["Can I ask Pilot without an account?", "Yes. Open Ask Pilot to ask a public question. For private workspace access, sign in with the address your business invited."],
  ["How do I check an answer?", "Expand the page citation below an answer to read the supporting excerpt. A question without enough evidence can be handed to a person."],
  ["How do I track a ticket?", "Guest tracking requires the private link sent by email. A reference alone cannot open a ticket. Members can open My tickets in their workspace."],
  ["Why can’t I publish?", "Check that a text PDF is indexed, select a version and enter an allowed origin. Contact the operator if your website origin is unavailable."],
  ["How do I add chat to a website?", "After publication, copy the embed snippet from Assistant setup. Add it once to a page on an allowed website."],
];

function Pricing() {
  const {catalog, error, retry} = usePlans();
  return <>
    <h1 tabIndex={-1}>Pricing and plan limits</h1>
    <p className="lead">Requests count by UTC calendar month. A replaced document counts as one active version.</p>
    {error ? <p role="alert">Plan limits are unavailable. <button className="text-button" onClick={retry}>Retry plans</button></p>
      : !catalog ? <p role="status">Checking current plans…</p> :
      <div className="plans">{["free","pro"].map(key => <article className="panel" key={key}>
        <h2>{key === "pro" ? "Pro" : "Free"}</h2>
        <strong>{catalog.plans[key].monthly_requests.toLocaleString("en-US")}</strong> requests per month
        <p>{catalog.plans[key].documents} active documents</p>
      </article>)}</div>}
    <p>Commercial terms are pending approval. Live checkout is unavailable.</p>
    {catalog && (catalog.plans.free.documents === 5 && catalog.plans.free.monthly_requests === 100 &&
      catalog.plans.pro.documents === 100 && catalog.plans.pro.monthly_requests === 5000
      ? <Download document="pricing" /> : <p>Pricing document under revision. Use the current limits above.</p>)}
  </>;
}

export function Cards({ items }) {
  return <div className="feature-grid">{items.map(([icon, title, text]) =>
    <article key={title}><Icon name={icon} /><h2>{title}</h2><p>{text}</p></article>)}</div>;
}

export function ContactOption() {
  return <p className="contact-option">Can’t reach chat? <a href="https://github.com/mudassirmunir-dev/Support-Pilot/issues/new">Report a public issue on GitHub</a>. Leave out personal details.</p>;
}

export default function Information({ path, ask, create }) {
  const content = copy[path === "/features" ? "/product" : path];
  const policy = policies[path];
  if (policy) return <article className="reading">
    <h1 tabIndex={-1}>{pages[path]}</h1>
    <p className="badge">Draft · Awaiting approval</p>
    {policy.map(([title,text]) => <section key={title}><h2>{title}</h2><p>{text}</p></section>)}
    <Download document={path.slice(1)} />
    <a href="/contact">Contact SupportPilot</a>
  </article>;
  if (path === "/contact") return <article className="reading">
    <h1 tabIndex={-1}>Contact SupportPilot</h1>
    <p>Ask about the product or send the team a question. For help with an order, use the business’s own support link.</p>
    <div className="actions">{ask}<a className="button secondary" href={supportUrl + "#contact"}>Contact the team</a></div>
    <h2>Contact your store</h2>
    <form className="form" onSubmit={e=>{e.preventDefault(); location.assign("/help/"+encodeURIComponent(e.currentTarget.elements.store.value)+"#contact");}}>
          <label>Store address after /help/<input name="store" placeholder="north-store" required pattern="[a-z0-9][a-z0-9\-]{1,62}" title="Use lowercase letters, numbers and hyphens"/></label>
          <button className="button secondary">Contact your store</button>
        </form>
    <ContactOption />
  </article>;
  if (!content && !["/pricing","/faq"].includes(path)) return <article className="reading">
    <h1 tabIndex={-1}>404 · Page not found</h1>
    <p>Check the address or <a href="/">return home</a>.</p>
  </article>;
  return <section className="subpage">
    <span className="eyebrow">{pages[path]}</span>
    {content ? <><h1 tabIndex={-1}>{content[0]}</h1><p className="lead">{content[1]}</p><Cards items={content[2]} /></>
      : path === "/pricing" ? <Pricing /> : <>
        <h1 tabIndex={-1}>How can we help?</h1>
        {questions.map(([q,a]) => <details className="record" key={q}><summary>{q}</summary><p>{a}</p></details>)}
        <a href="/contact">Contact support</a>
      </>}
    <div className="button-row">{create}{ask}</div>
  </section>;
}
