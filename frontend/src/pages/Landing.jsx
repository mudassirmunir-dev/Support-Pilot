import { useEffect, useRef, useState } from "react";
import Brand, { Icon } from "../components/Brand";
import PilotLauncher, { supportUrl } from "../components/PilotLauncher";
import Information, { Cards, pages, steps } from "./Information";

function Orbit() {
  return <div className="orbit" aria-hidden="true">
    <svg viewBox="-650 -350 1300 700" preserveAspectRatio="xMidYMid slice">
      {Array.from({ length: 54 }, (_, n) =>
        <ellipse key={n} rx={265+n*11} ry={145+n*6} transform={"rotate("+(-29+n*.76)+")"} />)}
    </svg>
    <div className="float pdf"><Icon name="file"/><div>Returns.pdf<small>✓ Indexed</small></div></div>
    <div className="float answer"><Icon name="book"/><div>Page 2<small>Policy citation</small></div></div>
    <div className="float inbox"><Icon name="ticket"/><div>Support inbox<small>Reply to customer</small></div></div>
    <div className="float trend"><Icon name="chart"/><div>Analytics<small>Question trends</small></div></div>
    <div className="float bubble"><Icon name="chat"/></div>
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
    <section className="flight" onPointerMove={move}>
      <Orbit />
      <div className="flight-copy">
        <span className="pilot-mark"><Icon name="plane"/></span>
        <h1 tabIndex={-1}>Policy answers.<br/><em>Human follow-up.</em></h1>
        <p>Upload your PDFs. Give customers answers with page citations and turn unresolved questions into support tickets.</p>
        <div className="actions">{create}{ask}</div>
      </div>
    </section>
    <section className="demo reveal">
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
  return path === "/help" ? "/faq" : path;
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
      link.origin !== location.origin || !Object.hasOwn(pages, link.pathname)) return;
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
  return <div className="site" onClick={follow} onKeyDown={e => {
    if (menu && e.key === "Escape") { setMenu(false); menuButton.current.focus(); }
  }}>
    <header className="mast">
      <a href="/" aria-label="SupportPilot home"><Brand/></a>
      <button className="menu-toggle" aria-expanded={menu} aria-controls="links" ref={menuButton}
        onClick={() => setMenu(!menu)}>{menu ? "Close" : "Menu"}</button>
      <nav id="links" className={menu ? "shown" : ""} aria-label="Primary">
        {["/product","/solutions","/how-it-works","/pricing","/faq","/contact"].map(link)}
      </nav>
      <button className="button secondary" onClick={() => onNavigate("login")}>{signedIn ? "Dashboard" : "Sign in"}</button>
    </header>
    <main key={path}>{path === "/" ? <Home create={create} ask={ask}/> :
      <Information path={path} create={create} ask={ask}/>}</main>
    <footer><Brand/><nav aria-label="All pages">{Object.keys(pages).map(link)}</nav>
      {!signedIn && <button className="text-button" onClick={() => onNavigate("customer")}>Customer access and invitations →</button>}
    </footer>
    {widget && <PilotLauncher control={control}/>}
  </div>;
}
