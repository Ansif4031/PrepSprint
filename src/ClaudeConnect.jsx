import React, { useState } from "react";

export default function ClaudeConnect({ user }) {
  const [busy, setBusy] = useState(false);
  const [error, report] = useState("");
  const params = Object.fromEntries(new URLSearchParams(location.search));
  if (
    window.top !== window.self ||
    location.origin !== "https://prepsprint-gamma.vercel.app"
  )
    return <p>Open the connector from Claude on PrepSprint’s hosted site.</p>;
  async function approve() {
    setBusy(true);
    try {
      await user.getIdToken();
      const response = await fetch("/api/authorize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ params, refresh: user.refreshToken }),
      });
      if (!response.ok) throw Error();
      const { redirect } = await response.json();
      location.replace(redirect);
    } catch {
      report(
        "Could not connect. Open your plan first, then restart the connection from Claude.",
      );
      setBusy(false);
    }
  }
  return (
    <div className="loginPage">
      <section className="loginPanel">
        <div className="brand">
          <img src="/prepsprint.svg" width="40" alt="" />
          PrepSprint
        </div>
        <h1>Connect Claude?</h1>
        <p>{user.email}</p>
        <p>
          Claude will be able to read, create, edit and delete entries in your
          plan, including job contacts, notes and salary details. This replaces
          any previous Claude connection.
        </p>
        <p>You can disconnect in Settings.</p>
        <button
          className="primary w-full mt-6"
          onClick={approve}
          disabled={busy}
        >
          {busy ? "Connecting…" : "Allow Claude access"}
        </button>
        <a className="justify-center mt-4" href="/">
          Cancel and return to PrepSprint
        </a>
        {error && <p role="alert">{error}</p>}
      </section>
    </div>
  );
}
