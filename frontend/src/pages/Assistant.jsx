import { useEffect, useState } from "react";
import { listDocuments, request, apiUrl } from "../api/client";

export function Publishing({ workspaceId }) {
  const path = "/workspaces/" + workspaceId + "/assistant";
  const [config, set] = useState(null);
  const [docs, setDocs] = useState([]);
  const [notice, notify] = useState("");
  const [busy, wait] = useState(false);
  async function refresh() {
    try {
      const [data, policies] = await Promise.all([request(path), listDocuments(workspaceId)]);
      setDocs(policies);
      set({ slug: "", documents: [], origins: [location.origin], greeting: "How can we help?",
        hours: "", logo: "", theme: "#125f50", escalation: true, published: false, ...data });
      notify("");
    } catch (error) { notify(error.message); }
  }

  async function save(published) {
    wait(true);
    try {
      await request(path, { method: "PUT", body: JSON.stringify({ ...config,
        logo: config.logo || null, published }) });
      set({ ...config, published });
      notify(published ? "Published. Only selected policies are public." : "Unpublished. Guest sessions ended.");
    } catch (error) { notify(error.message); }
    finally { wait(false); }
  }
  return <section className="panel">
    <h2>Public assistant</h2>
    <button className="text-button" disabled={busy} onClick={refresh}>{config ? "Reload policies and settings" : "Manage publishing"}</button>
    {config && <form className="form" onSubmit={e => { e.preventDefault(); save(true); }}>
      <fieldset disabled={busy} className="form">
        {["slug", "greeting", "hours", "logo", "theme"].map(key =>
          <label key={key}>{{slug:"Public address · /help/", greeting:"Greeting", hours:"Opening hours",
            logo:"Logo URL (HTTPS)", theme:"Accent colour"}[key]}
            <input type={key==="theme"?"color":key==="logo"?"url":"text"} required={key==="slug"}
              value={config[key] || ""} onChange={e => set({...config, [key]: e.target.value})} />
          </label>)}
        <label>Allowed origins, separated by commas
          <input required value={config.origins.join(",")} onChange={e=>set({...config, origins:e.target.value.split(",").map(s=>s.trim())})}/>
        </label>
        <label><input type="checkbox" checked={config.escalation} onChange={e=>set({...config, escalation:e.target.checked})}/> Allow tickets</label>
        <strong>Public policies</strong>
        {!docs.length && <p>Upload a policy, then reload this list.</p>}
        {docs.map(doc=><label key={doc.id} aria-label={'Select '+doc.filename}><input type="checkbox" checked={config.documents.includes(doc.id)}
          onChange={e=>set({...config,documents:e.target.checked?[...config.documents,doc.id]:config.documents.filter(d=>d!==doc.id)})}/>
          Public · {doc.filename}</label>)}
        <button className="button primary" disabled={!config.documents.length}>Publish selected policies</button>
        {config.published && <><a href={"/help/"+config.slug}>Open assistant</a>
          <button type="button" className="text-button" onClick={()=>save(false)}>Unpublish</button></>}
      </fieldset>
    </form>}
    <p role="status">{notice}</p>
  </section>;
}

async function send(path, data) {
  const res = await fetch(apiUrl+path, {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(data)});
  if (!res.ok) throw new Error(res.status===429?"Request limit reached. Please try later.":"This request is unavailable. Check the link or reload.");
  return res.json();
}

export default function Assistant({ slug, tracking }) {
  const path="/help/"+encodeURIComponent(slug);
  const [info, set] = useState(null);
  const [answer, show] = useState(null);
  const [notice, notify] = useState("");
  const [busy, wait] = useState(false);
  useEffect(()=>{
    let active=true;
    const token=tracking || sessionStorage.getItem("support-track");
    if (tracking) {
      sessionStorage.setItem("support-track",tracking);
      history.replaceState(null,"","/track");
    }
    send(slug?path+"/sessions":"/track",slug?{}:{token})
      .then(data=>{if(active)set(data);}).catch(e=>{if(active)notify(e.message);});
    return ()=>{active=false;};
  },[slug,tracking]);
  async function submit(event, action) {
    event.preventDefault();
    const data=Object.fromEntries(new FormData(event.currentTarget));
    if (action==="tickets") data.message_id=answer.message_id;
    wait(true); notify("");
    if(action==="chat") show(null);
    try {
      const result=await send(path+"/"+action,{...data,token:info.token});
      if(action==="chat") show(result);
      else notify("Ticket "+result.reference+" created. Tracking requires an emailed link.");
    } catch (error) {notify(error.message);}
    finally {wait(false);}
  }
  return <main className="app-shell"><section className="panel form">
    <h1>{info?.name || "SupportPilot"}</h1>
    {!info && !notice && <p>Loading support…</p>}
    {info && !slug && <>
      <h2>Ticket {info.reference} · {info.status}</h2><p>{info.question}</p>
      {info.events.map(e=><p key={e.id}>{e.author_role} · {e.text}</p>)}
      <button onClick={()=>{sessionStorage.removeItem("support-track");location.replace("/");}}>Close private view</button>
    </>}
    {info && slug && <>
      {info.logo && <img src={info.logo} referrerPolicy="no-referrer" width="80" alt=""/>}
      <h2>{info.greeting}</h2><p>{info.hours}</p>
      <form className="form" onSubmit={e=>submit(e,"chat")}>
        <label>Ask about our policies<input name="question" required maxLength={500}/></label>
        <button className="button primary" style={{backgroundColor:info.theme}} disabled={busy}>Ask</button>
      </form>
      {answer && <article aria-live="polite"><p>{answer.text}</p>
        {answer.sources.map((s,i)=><blockquote key={i}>Page {s.page} · {s.excerpt}</blockquote>)}</article>}
      {info.escalation && <form className="form" onSubmit={e=>submit(e,answer?"tickets":"contact")}>
        <h2>Contact support</h2>
        {!answer && <label>Message<textarea name="question" maxLength={500} required/></label>}
        <label>Email<input name="email" type="email" required/></label>
        <button className="button primary" disabled={busy}>Open ticket</button>
      </form>}
    </>}
    <p role="status">{notice}</p>
  </section></main>;
}
