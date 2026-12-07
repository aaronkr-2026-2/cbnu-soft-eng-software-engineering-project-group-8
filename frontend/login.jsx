import { useContext, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { AuthContext } from "./auth-context.js";
import "./homepage.css";
import "./login.css";

export default function Login() {
  const { user, loading, login, register } = useContext(AuthContext);
  const [registering, setRegistering] = useState(false);
  const [name, setName] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (user) return <Navigate to="/" replace />;
  const submit = async event => {
    event.preventDefault();
    if (registering && password !== confirmation) { setError("Mật khẩu xác nhận không khớp."); return; }
    setBusy(true); setError("");
    try {
      if (registering) await register(name.trim(), email.trim(), password);
      else await login(email.trim(), password);
      navigate("/", { replace: true });
    }
    catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  };
  return <div className="homepage login-page">
    <header className="home-header"><Link className="home-logo" to="/">Student<span>AI</span></Link><Link to="/">← Back to home</Link></header>
    <main className="login-main">
      <section className="login-intro"><span className="home-badge">WELCOME BACK</span><h1>Continue exploring<br /><span>your learning journey.</span></h1><p>Sign in to StudentAI and explore the student data analysis system.</p></section>
      <section className="login-card" aria-labelledby="login-title"><h2 id="login-title">{registering ? "Create account" : "Sign in"}</h2><p>{registering ? "Create your StudentAI account to get started." : "Enter your details to get started."}</p><form onSubmit={submit} aria-busy={busy}>
        {registering && <><label htmlFor="register-name">Name</label><input id="register-name" autoComplete="name" maxLength={100} required value={name} disabled={busy} onChange={event => setName(event.target.value)} /></>}
        <label htmlFor="login-email">Email</label><input id="login-email" type="email" autoComplete="username" maxLength={254} required value={email} disabled={busy} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" />
        <label htmlFor="login-password">Password{registering ? " (8–128 characters)" : ""}</label><div className="password-control"><input id="login-password" type={showPassword ? "text" : "password"} autoComplete={registering ? "new-password" : "current-password"} minLength={registering ? 8 : undefined} maxLength={128} required value={password} disabled={busy} onChange={event => setPassword(event.target.value)} /><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}>{showPassword ? "Hide" : "Show"}</button></div>
        {registering && <><label htmlFor="register-confirmation">Confirm password</label><input id="register-confirmation" type={showPassword ? "text" : "password"} autoComplete="new-password" maxLength={128} required value={confirmation} disabled={busy} onChange={event => setConfirmation(event.target.value)} /></>}
        {error && <p className="login-error" role="alert">{error}</p>}
        <button className="login-submit" type="submit" disabled={busy || loading}>{busy ? "Please wait…" : loading ? "Checking session…" : registering ? "Create account →" : "Sign in →"}</button>
      </form><div className="login-alternative"><p className="login-note">{registering ? "Already have an account?" : "New to StudentAI?"}</p><button className="login-switch" type="button" disabled={busy || loading} onClick={() => { setRegistering(value => !value); setError(""); setPassword(""); setConfirmation(""); }}>{registering ? "Sign in" : "Create account"}</button></div></section>
    </main><footer className="home-footer"><span className="footer-brand">StudentAI</span><p>Student Performance Prediction · Chungbuk National University</p></footer>
  </div>;
}
