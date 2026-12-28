import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../lib/auth";
import { getSupabase } from "../lib/supabase";

const COUNTRY_CODE = "+976";


function toE164(input: string): string | null {
  const cleaned = input.replace(/[\s\-()]/g, "");
  if (/^\+\d{8,15}$/.test(cleaned)) return cleaned;
  if (/^\d{8}$/.test(cleaned)) return COUNTRY_CODE + cleaned;
  return null;
}

export default function AuthModal() {
  const { modal, closeAuth } = useAuth();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (modal) return;
    setPhone("");
    setCode("");
    setSentTo(null);
    setError(null);
    setBusy(false);
    setCooldown(0);
  }, [modal]);

  useEffect(() => {
    if (!modal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAuth();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [modal, closeAuth]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  if (!modal) return null;

  async function run(
    action: () => Promise<{ error: { message: string } | null }>,
  ): Promise<boolean> {
    setBusy(true);
    setError(null);
    try {
      const { error } = await action();
      if (error) {
        setError(error.message);
        return false;
      }
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      return false;
    } finally {
      setBusy(false);
    }
  }

  function signInWithGoogle() {
    run(() =>
      getSupabase().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin },
      }),
    );
  }

  async function sendCode(e?: FormEvent) {
    e?.preventDefault();
    const number = toE164(phone);
    if (!number) {
      setError("Enter a phone number like 99112233 or +97699112233.");
      return;
    }
    const ok = await run(() =>
      getSupabase().auth.signInWithOtp({ phone: number }),
    );
    if (ok) {
      setSentTo(number);
      setCode("");
      setCooldown(60);
    }
  }

  function verifyCode(e: FormEvent) {
    e.preventDefault();
    if (!sentTo) return;
    run(() =>
      getSupabase().auth.verifyOtp({
        phone: sentTo,
        token: code.trim(),
        type: "sms",
      }),
    );
  }

  return (
    <div className="auth-overlay" onMouseDown={closeAuth}>
      <div
        className="auth-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="auth-close"
          aria-label="Close"
          onClick={closeAuth}
        >
          ✕
        </button>

        <h2 id="auth-title">
          {modal === "signup" ? "Create your account" : "Welcome back"}
        </h2>
        <p className="auth-hint">
          Log in and sign up work the same way. Your account is created the
          first time you sign in.
        </p>

        <button
          type="button"
          className="auth-google"
          onClick={signInWithGoogle}
          disabled={busy}
        >
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
          </svg>
          Continue with Google
        </button>

        <div className="auth-divider">
          <span>or use your phone number</span>
        </div>

        {!sentTo ? (
          <form onSubmit={sendCode} className="auth-form">
            <label htmlFor="auth-phone">Phone number</label>
            <input
              id="auth-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder={`${COUNTRY_CODE} 99112233`}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <button type="submit" className="auth-submit" disabled={busy}>
              {busy ? "Sending…" : "Send code"}
            </button>
          </form>
        ) : (
          <form onSubmit={verifyCode} className="auth-form">
            <label htmlFor="auth-code">Code sent to {sentTo}</label>
            <input
              id="auth-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="6-digit code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              autoFocus
            />
            <button
              type="submit"
              className="auth-submit"
              disabled={busy || code.trim().length < 6}
            >
              {busy ? "Checking…" : "Verify and continue"}
            </button>
            <div className="auth-links">
              <button type="button" onClick={() => setSentTo(null)}>
                Change number
              </button>
              <button
                type="button"
                disabled={cooldown > 0 || busy}
                onClick={() => sendCode()}
              >
                {cooldown > 0 ? `Send again in ${cooldown}s` : "Send again"}
              </button>
            </div>
          </form>
        )}

        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}