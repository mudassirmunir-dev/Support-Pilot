import Brand from "../components/Brand";

export default function Information({ privacy }) {
  return <main className="app-shell reading">
    <nav className="nav"><Brand /><a href="/">Home</a></nav>
    <h1 tabIndex={-1}>{privacy ? "Privacy" : "Terms"}</h1>
    <p className="badge">Draft · Awaiting review</p>
    {privacy ? <>
      <h2>What you share</h2>
      <p>Signing in uses your email and a browser session. The service stores workspace memberships,
        policy documents, questions, answers and tickets. An answer may include a passage from a policy.</p>
      <h2>Who sees a ticket?</h2>
      <p>Confirming a ticket shares the question with the workspace owner. Avoid sending passwords,
        payment details or sensitive records. Sign out on shared devices.</p>
      <p>Contact your business directly about its records. Never post account details on GitHub.</p>
    </> : <>
      <h2>Using a workspace</h2>
      <p>Only upload policies you have permission to use. Keep private data out of customer-facing documents.
        Use your own account and access only workspaces you are authorized to use.</p>
      <h2>Check the source</h2>
      <p>Answers can be incomplete. Check the cited page and ask the business to review exceptions
        before relying on an answer.</p>
    </>}
  </main>;
}
