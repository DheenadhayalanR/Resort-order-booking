import React, { Suspense, lazy, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import "./showcase.css";
const App = lazy(() => import("./App.jsx"));
const RestaurantScene = lazy(() => import("./RestaurantScene.jsx"));
if ("serviceWorker" in navigator && import.meta.env.PROD) navigator.serviceWorker.register("/sw.js").catch(() => {});
const loadingScreen = <div className="app-loading">✳ &nbsp; The Waterfall Restaurant</div>;
const nativeFetch = window.fetch.bind(window);
window.fetch = (url, init = {}) => nativeFetch(url, { ...init, headers: { ...(sessionStorage.getItem("saffronToken") ? { Authorization: `Bearer ${sessionStorage.getItem("saffronToken")}` } : {}), ...(init.headers || {}) } });
function Gate() {
  const [authenticated, setAuthenticated] = useState(!!sessionStorage.getItem("saffronToken"));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (new URLSearchParams(location.search).has("table")) return <App />;
  const isStaffRoute = location.pathname === "/staff" || location.pathname.startsWith("/staff/");
  if (!isStaffRoute && location.pathname !== "/kitchen") return <Suspense fallback={loadingScreen}><RestaurantScene onStaff={() => { location.href = "/staff"; }} onOrder={() => {}} /></Suspense>;
  if (authenticated) return <Suspense fallback={loadingScreen}><App /></Suspense>;
  async function login(event) {
    event.preventDefault(); setError(""); setBusy(true);
    const data = new FormData(event.currentTarget);
    try {
      const response = await nativeFetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: data.get("email"), password: data.get("password") }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Sign in failed");
      sessionStorage.setItem("saffronToken", result.token);
      sessionStorage.setItem("saffronUser", JSON.stringify(result.user));
      setAuthenticated(true);
    } catch (e) { setError(e.message === "Failed to fetch" ? "Could not reach the server. Start the API and MongoDB, then try again." : e.message); }
    finally { setBusy(false); }
  }
  return <main className="login-page"><section className="login-art"><div className="login-brand"><i>✳</i><span><b>The Waterfall Restaurant</b><small>RESTAURANT OS</small></span></div><div className="login-message"><span>THE WATERFALL RESTAURANT · INDIRANAGAR</span><h1>Good service<br/>starts <em>together.</em></h1><p>Your dining room, your kitchen, all in sync.</p></div><small className="login-footer">HOSPITALITY, MADE A LITTLE SIMPLER.</small></section><section className="login-form-side"><form className="login-form" onSubmit={login}><span className="eyebrow">WELCOME BACK</span><h2>Sign in to your workspace</h2><p>Manage orders and take care of your guests.</p><label>Work email<input type="email" name="email" required defaultValue="admin@saffrontable.test"/></label><label>Password<input type="password" name="password" required defaultValue="Hotel123!"/></label>{error&&<div className="login-error">{error}</div>}<button className="primary-btn full" disabled={busy}>{busy?"Signing in…":"Sign in to The Waterfall Restaurant"}</button><div className="demo-hint"><b>Demo workspace</b><span>admin@saffrontable.test · Hotel123!</span><small>Run the server seed command to create demo access.</small></div></form></section></main>;
}
createRoot(document.getElementById("root")).render(<React.StrictMode><Gate /></React.StrictMode>);
