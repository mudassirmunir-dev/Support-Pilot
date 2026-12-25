import { pilotSlug } from "../components/SitePilot";
import Brand, { Icon } from "../components/Brand";
import "../marketing.css";

export const sections = { features: "Features", pricing: "Pricing", about: "About", contact: "Contact" };
const help = "/help/" + encodeURIComponent(pilotSlug);
const steps = [
  ["file", "Add your policies", "Upload text PDFs to your workspace. Check that each document is indexed before you publish your help page."],
  ["chat", "Answer with evidence", "Share your help link or embed the widget. Customers can open the cited page and read the passage behind an answer."],
  ["ticket", "Bring in a person", "When a question needs judgment, the customer can confirm a ticket. Your team can reply and resolve it in the shared inbox."],
];

function Devices() {
  return <div className="devices" role="img" aria-label="Example of a customer asking about returns on a phone alongside the team inbox">
    <div className="tablet">
      <div className="rail"><Brand />Overview<b>Inbox</b>Documents<br/>Reports<br/>Settings</div>
      <div className="inbox"><small>North Store　 /　 Support</small><h3>Team inbox</h3>
        <div className="counts">{["Open","In review","Resolved"].map((item,i)=><div key={item}>{item}<strong>{[12,5,38][i]}</strong></div>)}</div>
        <b>Recent tickets</b>
        {["Return window","Order status","Change delivery address","Gift receipt"].map((item,i)=><div className="mail" key={item}><i>{["AM","SK","JL","NH"][i]}</i>{item}<small>{[2,8,14,18][i]}m</small></div>)}
      </div>
    </div>
    <div className="phone">
      <div className="notch"/><b><Icon name="plane"/> North Store</b><small>● Online</small>
      <div className="bubble">How long do I have to return an item?</div>
      <div className="reply">You can return unused items within <strong>14 days</strong> of delivery.</div>
      <div className="source"><Icon name="file"/> Returns.pdf · p. 1</div>
      <div className="compose-preview">Ask a question <Icon name="plane"/></div>
    </div>
    <div className="resolved"><span>✓</span> Ticket resolved</div>
  </div>;
}

function Steps() {
  return <div className="sp-grid">{steps.map(([icon,title,text])=><article key={icon}>
    <Icon name={icon}/><h3>{title}</h3><p>{text}</p>
  </article>)}</div>;
}

function Pricing({ start }) {
  return <>
    <h1>Plans for your support team</h1>
    <p>Start with Free. Compare the monthly question allowance and the number of documents each workspace can hold.</p>
    <div className="sp-grid plans">
      <article><h2>Free</h2><strong>$0 <small>/ month</small></strong>
        <p>For a small team publishing its first help center.</p>
        <ul><li>100 questions per month</li><li>5 documents</li></ul>{start}</article>
      <article><h2>Pro</h2><strong>Coming soon</strong>
        <p>For larger policy libraries and higher question volume.</p>
        <ul><li>5,000 questions per month</li><li>100 documents</li></ul>
        <p>Pricing is pending approval. Checkout is unavailable.</p><a href={help+"#contact"}>Ask about Pro →</a></article>
    </div>
    <h2>Before you choose</h2>
    <details open><summary>Which limit matters for my team?</summary><p>Count your policy PDFs, then estimate how many questions customers ask each month. Four PDFs and 80 monthly questions fit within Free. Six PDFs exceed its document limit even at the same volume.</p></details>
    <details><summary>Can I upgrade today?</summary><p>Only Free is available for signup. If you need more capacity, contact us before moving your support workflow.</p></details>
    <a href="/pilot/SupportPilot-pricing.pdf">Read the draft pricing guide (PDF)</a>
  </>;
}

function Contact() {
  return <><h1>How can we help?</h1><p>Choose the team that should receive your question.</p>
    <div className="sp-grid plans">
      <article><h2>SupportPilot support</h2><p>Ask about our plans, rules or features. To request a personal reply, confirm a ticket with our team.</p>
        <a className="button primary" href={help}>Ask Pilot <Icon name="arrow"/></a><p><a href={help+"#contact"}>Contact SupportPilot</a></p></article>
      <article><h2>Contact your store</h2><p>For orders and returns, use the address your store shared with you.</p>
        <form className="form" onSubmit={e=>{e.preventDefault(); location.assign("/help/"+encodeURIComponent(e.currentTarget.elements.store.value)+"#contact");}}>
          <label>Store address after /help/<input name="store" placeholder="north-store" required pattern="[a-z0-9][a-z0-9\-]{1,62}" title="Use lowercase letters, numbers and hyphens"/></label>
          <button className="button secondary">Contact your store</button>
        </form></article>
    </div><p>Have an invitation? <a href="/customer">Open customer access</a>. Keep passwords and payment details out of messages.</p></>;
}

export default function Landing({ onNavigate, signedIn, section }) {
  const start = <button className="button primary" onClick={()=>signedIn ? location.assign("/") : onNavigate("register")}>{signedIn ? "Open workspace" : "Create your workspace"} <Icon name="arrow"/></button>;
  return <main className="marketing">
    <div className="glass">
      <nav aria-label="Primary navigation">
        <a href="/home"><Brand/></a>
        <div>{Object.entries(sections).map(([key,label])=><a key={key} href={"/"+key} aria-current={section===key?"page":undefined}>{label}</a>)}</div>
        <aside>{!signedIn && <button onClick={()=>onNavigate("login")}>Sign in</button>}
        <a className="button primary" href={signedIn?"/":"/register"}>{signedIn?"Workspace":"Get started"}</a></aside>
      </nav>
      {!section ? <section className="sp-hero">
        <div className="pitch"><a href={help} className="eyebrow">✦　Try our AI assistant <Icon name="arrow"/></a>
          <h1>Customer support,<br/><span>on autopilot.</span></h1>
          <p>Turn your policy PDFs into instant answers with page citations. Send the tricky questions to your team.</p>
          {start}<a className="invited" href="/customer">Customer access and invitations →</a>
        </div><Devices/>
        <a href="#workflow" className="scroll-link">↓　How it works</a>
      </section> : <section className="inside">
        <div className="kicker">SupportPilot　 /　 {sections[section]}</div>
        {section==="pricing" && <Pricing start={start}/>}
        {section==="contact" && <Contact/>}
        {section==="features" && <><h1>From policy to reply</h1><p>Give customers a public help page and your team a private place to manage the answers.</p><Steps/>
          <h2>What happens when a policy falls short?</h2><p>A return policy might specify 14 days but say nothing about a missing receipt. A customer can send that exception to your team, then use their tracking link to follow the reply.</p>
          <a href={help}>Try the SupportPilot help center →</a></>}
        {section==="about" && <><h1>About SupportPilot</h1><p>We built SupportPilot for small teams that spend hours answering the same questions about returns, shipping and account rules.</p>
          <h2>Why we show the source</h2><p>When a customer asks about a deadline, the exact wording matters. Pilot searches the business’s documents and shows the relevant passage so the customer can verify it.</p>
          <h2>Who controls the answers?</h2><p>Each business manages its own documents and tickets. Owners choose what to publish and handle exceptions. Customers can ask through a public link or join a workspace by invitation.</p>
          <h2>We use it here, too</h2><p>Our own Pilot uses our policy, rules and pricing PDFs. Ask it how many documents the Free plan supports, then open the citation.</p><a className="button primary" href={help}>Ask our Pilot →</a></>}
      </section>}
    </div>
    {!section && <section id="workflow"><h2>How it works</h2><Steps/><a href="/features">Explore features →</a></section>}
    <footer><a href="/home"><Brand/></a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/customer">Customer access</a>
      {["policy","rules","pricing"].map(key=><a key={key} href={"/pilot/SupportPilot-"+key+".pdf"}>{key} draft (PDF)</a>)}
    </footer>
  </main>;
}
