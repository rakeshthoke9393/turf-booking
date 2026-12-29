import Link from "next/link";
import { authUrl, MIN_PASSWORD, safeNext } from "@/lib/password.mjs";
import Submit from "../Submit";
import { login, signup } from "./actions";

// Used on its own at /account/login and /account/signup, and inside the confirm booking screen.
export default function AuthForm({ mode, next, error }: { mode: "login" | "signup"; next?: string; error?: string }) {
  const isNew = mode === "signup";
  const to = safeNext(next, "/book");
  return (
    <form action={isNew ? signup : login} className="card" key={mode}>
      <h2>{isNew ? "Create your account" : "Log in"}</h2>
      {error && <p className="error" role="alert">{error}</p>}
      <input type="hidden" name="next" value={to} />
      {isNew && <><label htmlFor="name">Your name</label><input id="name" name="name" required maxLength={60} autoComplete="name" /></>}
      <label htmlFor="phone">{isNew ? "Mobile number" : "ID (your mobile number)"}</label>
      <input id="phone" name="phone" type="tel" required autoComplete="tel" placeholder="10 digits" />
      <label htmlFor="password">{isNew ? "Make a password" : "Password"}</label>
      <input id="password" name="password" type="password" required minLength={isNew ? MIN_PASSWORD : undefined} autoComplete={isNew ? "new-password" : "current-password"} placeholder={isNew ? `At least ${MIN_PASSWORD} letters or numbers` : undefined} />
      <Submit className="big">{isNew ? "Create account" : "Log in"}</Submit>
      <p className="center">{isNew ? "Already have an account? " : "New here? "}<Link href={authUrl(isNew ? "login" : "signup", to)} replace>{isNew ? "Log in" : "Create account"}</Link></p>
      {isNew
        ? <p className="muted center">By creating an account you agree to our <Link href="/privacy">privacy policy</Link>.</p>
        : <p className="center"><Link href={`/account/forgot?next=${encodeURIComponent(to)}`}>Forgot password?</Link></p>}
    </form>
  );
}
