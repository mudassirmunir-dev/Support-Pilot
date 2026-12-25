import { useEffect, useRef, useState } from "react";
import Brand, { Icon } from "../components/Brand";
import PilotLauncher, { supportUrl } from "../components/PilotLauncher";
import Information, { Cards, pages, steps } from "./Information";

import "../marketing.css";
import "../studio.css";
function Devices() {
  return <div className="devices" role="img" aria-label="Example of a customer asking about returns on a phone alongside the team inbox">
    <div className="tablet">
      <div className="rail"><Brand />Overview<b>Inbox</b>Documents<br/>Reports<br/>Settings</div>
      <div className="device-inbox"><small>North Store　 /　 Support</small><h3>Team inbox</h3>
        <div className="counts">{["Open","In review","Resolved"].map((item,i)=><div key={item}>{item}<strong>{[12,5,38][i]}</strong></div>)}</div>
        <b>Recent tickets</b>
        {["Return window","Order status","Change delivery address","Gift receipt"].map((item,i)=><div className="mail" key={item}><i>{["AM","SK","JL","NH"][i]}</i>{item}<small>{[2,8,14,18][i]}m</small></div>)}
      </div>
    </div>
    <div className="phone">
      <div className="notch"/><b><Icon name="plane"/> North Store</b><small>● Online</small>
      <div className="device-bubble">How long do I have to return an item?</div>
      <div className="reply">You can return unused items within <strong>14 days</strong> of delivery.</div>
      <div className="source"><Icon name="file"/> Returns.pdf · p. 1</div>
      <div className="compose-preview">Ask a question <Icon name="plane"/></div>
    </div>
    <div className="resolved"><span>✓</span> Ticket resolved</div>
  </div>;
}

function Home({ create, ask }) {
  function move(event) {
    if (event.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--drift", ((event.clientX-rect.left)/rect.width-.5)*18+"px");
  }
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.add("seen");
        observer.unobserve(entry.target);
      }
    });
    document.querySelectorAll(".reveal").forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, []);
  return <>
    <section className="sp-hero" onPointerMove={move}>
      <div className="pitch">
        {ask}
        <h1 tabIndex={-1}>Customer support,<br/><span>on autopilot.</span></h1>
        <p>Turn your policy PDFs into instant answers with page citations. Send the tricky questions to your team.</p>
        {create}
        <a className="invited" href="/contact">Get customer support →</a>
      </div>
      <Devices/>
      <a href="#workflow" className="scroll-link">↓　How it works</a>
    </section>
    <section id="workflow" className="demo reveal">
      <div><p className="eyebrow">How it works</p><h2>From a question<br/>to a clear next step.</h2>
        <p>Customers can check the source before they decide whether to ask your team for help.</p>
        <a href="/how-it-works">See the full process →</a>
      </div>
      <div className="sample" aria-label="Illustrative conversation">
        <div className="sample-title"><Icon name="chat"/> Policy chat <span>Example</span></div>
        <p className="question">Can I return a gift?</p>
        <p>Unused gifts can be returned within 14 days.</p>
        <p className="source"><Icon name="book"/> Returns.pdf · Page 2</p>
        <div className="handoff"><Icon name="ticket"/> Missing receipt · Sent to the team</div>
      </div>
    </section>
    <section className="reveal"><Cards items={steps}/></section>
  </>;
}

function currentPath() {
  const path = location.pathname.replace(/\/+$/, "") || "/";
  return path === "/home" ? "/" : path === "/help" ? "/faq" : path;
}

export default function Landing({ onNavigate, signedIn }) {
  const [path, setPath] = useState(currentPath);
  const [menu, setMenu] = useState(false);
  const menuButton = useRef(null);
  const control = useRef(null);
  const widget = location.pathname !== "/help" && import.meta.env.VITE_WIDGET !== "false" && import.meta.env.VITE_PUBLIC_HELP !== "false";
  useEffect(() => {
    function back() { setPath(currentPath()); setMenu(false); }
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  useEffect(() => {
    document.title = (pages[path] || "Page not found") + " · SupportPilot";
    document.querySelector(".site h1")?.focus({preventScroll:true});
    window.scrollTo(0,0);
    return () => { document.title = "SupportPilot"; };
  }, [path]);
  function follow(event) {
    const link = event.target.closest("a");
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
      link.hash || link.origin !== location.origin || !Object.hasOwn(pages, link.pathname)) return;
    event.preventDefault();
    setMenu(false);
    if (link.pathname !== path) history.pushState(null,"",link.pathname);
    setPath(link.pathname);
    window.scrollTo(0,0);
  }
  const create = <button className="button primary" onClick={() => onNavigate("register")}>
    {signedIn ? "Open dashboard" : "Create your workspace"} <Icon name="arrow"/></button>;
  const ask = <button className="button secondary" onClick={() => {
    if (widget && control.current) control.current();
    else location.assign(supportUrl);
  }}><Icon name="chat"/>Ask Pilot</button>;
  const link = href => <a key={href} href={href} aria-current={path === href ? "page" : undefined}>{pages[href]}</a>;
  return <div className="site marketing" onClick={follow} onKeyDown={e => {
    if (menu && e.key === "Escape") { setMenu(false); menuButton.current.focus(); }
  }}>
    <div className="glass"><header className="mast">
      <a href="/" aria-label="SupportPilot home"><Brand/></a>
      <button className="menu-toggle" aria-expanded={menu} aria-controls="links" ref={menuButton}
        onClick={() => setMenu(!menu)}>{menu ? "Close" : "Menu"}</button>
      <nav id="links" className={menu ? "shown" : ""} aria-label="Primary">
        {["/","/features","/pricing","/about","/faq","/contact"].map(link)}
      </nav>
      <div className="mast-actions">
        <button className="button secondary" onClick={() => onNavigate("login")}>{signedIn ? "Dashboard" : "Sign in"}</button>
        {!signedIn && <button className="button primary" onClick={() => onNavigate("register")}>Get started <Icon name="arrow"/></button>}
      </div>
    </header>
    <main key={path}>{path === "/" ? <Home create={create} ask={ask}/> :
      <Information path={path} create={create} ask={ask}/>}</main></div>
    <footer className="site-end">
      <div className="footer-intro"><Brand/>
        <p>Give customers answers they can check and a direct line to your team.</p>
        <button onClick={() => signedIn ? onNavigate("dashboard") : location.assign("/contact")}>
          {signedIn ? "Open dashboard" : "Get support"} <Icon name="arrow"/>
        </button>
      </div>
      {[["Product", ["/product","/features","/solutions","/how-it-works","/pricing"]],
        ["Support", ["/","/about","/faq","/contact"]],
        ["Legal", ["/privacy","/terms","/acceptable-use"]]].map(([title,links]) =>
        <nav key={title} aria-label={title}><h2>{title}</h2>{links.map(link)}</nav>)}
      <div className="footer-base"><span>© {new Date().getFullYear()} SupportPilot</span>
        <button onClick={()=>window.scrollTo({top:0})}>Back to top ↑</button></div>
    </footer>
    {widget && <PilotLauncher control={control}/>}
  </div>;
}
