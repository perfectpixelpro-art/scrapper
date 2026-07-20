import { useState } from "react";
import "./Login.css";
import { api, auth } from "../lib/api";

export default function Login({ onSuccess }) {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const isRegister = mode === "register";

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!email || !password || (isRegister && !name)) {
      setError("Please fill in all fields.");
      return;
    }

    setBusy(true);
    try {
      const res = isRegister
        ? await api.register({ name, email, password })
        : await api.login({ email, password });
      auth.token = res.token;
      onSuccess?.(res.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <div className="login__card">
        <div className="login__brand">
          <img className="login__logo" src="/logo.png" alt="Scrapper" />
          <span className="login__brand-name">Scrapper</span>
        </div>

        <h1 className="login__title">
          {isRegister ? "Create your account" : "Welcome back"}
        </h1>
        <p className="login__subtitle">
          {isRegister
            ? "Set up your outreach workspace."
            : "Sign in to your outreach workspace."}
        </p>

        <form className="login__form" onSubmit={handleSubmit} noValidate>
          {isRegister && (
            <div className="field">
              <label className="field__label" htmlFor="name">
                Name
              </label>
              <input
                id="name"
                type="text"
                className="field__input"
                placeholder="Jane Doe"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}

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
              autoComplete={isRegister ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {!isRegister && (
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
          )}

          <span className="login__error">{error}</span>

          <button type="submit" className="login__submit" disabled={busy}>
            {busy
              ? "Please wait…"
              : isRegister
                ? "Create account"
                : "Sign in"}
          </button>
        </form>

        <p className="login__footer">
          {isRegister ? (
            <>
              Already have an account?{" "}
              <a
                href="#login"
                onClick={(e) => {
                  e.preventDefault();
                  setMode("login");
                  setError("");
                }}
              >
                Sign in
              </a>
            </>
          ) : (
            <>
              Don&apos;t have an account?{" "}
              <a
                href="#signup"
                onClick={(e) => {
                  e.preventDefault();
                  setMode("register");
                  setError("");
                }}
              >
                Request access
              </a>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
