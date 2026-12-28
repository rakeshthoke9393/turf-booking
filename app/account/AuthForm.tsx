import Link from "next/link";
import { MIN_PASSWORD, safeNext } from "@/lib/password.mjs";
import TopBar from "../TopBar";
import { login, signup } from "./actions";

export default function AuthForm({ mode, next, error }: { mode: "login" | "signup"; next?: string; error?: string }) {
  const isNew = mode === "signup";
  const to = safeNext(next);
  const other = `/account/${isNew ? "login" : "signup"}?next=${encodeURIComponent(to)}`;
  return (
    <>
      <TopBar />
      <form action={isNew ? signup : login} className="card">
        <h1>{isNew ? "Create account" : "Log in"}</h1>
        {error && <p className="error">{error}</p>}
        <input type="hidden" name="next" value={to} />
        {isNew && <><label htmlFor="name">Your name</label><input id="name" name="name" required maxLength={60} autoComplete="name" /></>}
        <label htmlFor="phone">Mobile number</label>
        <input id="phone" name="phone" required inputMode="tel" autoComplete="tel" placeholder="10 digit mobile" />
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" required minLength={isNew ? MIN_PASSWORD : undefined} autoComplete={isNew ? "new-password" : "current-password"} />
        {isNew && <p className="muted">At least {MIN_PASSWORD} characters.</p>}
        <button type="submit">{isNew ? "Create account" : "Log in"}</button>
        {isNew
          ? <p className="muted">By creating an account you agree to our <Link href="/privacy">privacy policy</Link>.</p>
          : <p className="muted">Forgot your password? <Link href="/privacy#contact">Contact us</Link> to set a new one.</p>}
        <p>{isNew ? "Already have an account? " : "New here? "}<Link href={other}>{isNew ? "Log in" : "Create account"}</Link></p>
      </form>
    </>
  );
}
