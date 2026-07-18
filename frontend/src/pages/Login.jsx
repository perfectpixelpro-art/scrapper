import { useState } from "react";
import "./Login.css";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Please enter both your email and password.");
      return;
    }

    // TODO: wire to POST /api/auth/login (Phase 1 backend).
    // For now this is a UI-only shell.
    console.log("login attempt", { email, remember });
  }

  return (
    <div className="login">
      <div className="login__card">
        <div className="login__brand">
          <div className="login__logo">S</div>
          <span className="login__brand-name">Scrapper</span>
        </div>

        <h1 className="login__title">Welcome back</h1>
        <p className="login__subtitle">Sign in to your outreach workspace.</p>

        <form className="login__form" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label className="field__label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              type="email"
              className="field__input"
              placeholder="you@company.com"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field">
            <label className="field__label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              className="field__input"
              placeholder="••••••••"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <div className="login__row">
            <label className="login__remember">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              Remember me
            </label>
            <a className="login__forgot" href="#forgot">
              Forgot password?
            </a>
          </div>

          <span className="login__error">{error}</span>

          <button type="submit" className="login__submit">
            Sign in
          </button>
        </form>

        <p className="login__footer">
          Don&apos;t have an account? <a href="#signup">Request access</a>
        </p>
      </div>
    </div>
  );
}
