import Link from "next/link";
import Submit from "../Submit";
import { Header } from "../ui";
import { login } from "./actions";

export default function Login({ error }: { error?: string }) {
  return (
    <>
      <Header title="Owner login" back="/account/login" />
      <form action={login} className="card">
        <p className="muted">Only for turf owners. Players do not need this.</p>
        {error && <p className="error" role="alert">{error === "wait" ? "Too many tries. Please wait 15 minutes." : "Wrong password."}</p>}
        <label htmlFor="password">Owner password</label>
        <input id="password" type="password" name="password" required autoComplete="current-password" />
        <Submit className="big">Log in</Submit>
        <p className="center"><Link href="/owner/forgot">Forgot password?</Link></p>
      </form>
    </>
  );
}
