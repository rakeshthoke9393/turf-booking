import Link from "next/link";
import Brand from "../Brand";
import Submit from "../Submit";
import { Header } from "../ui";
import { login } from "./actions";

export default function Login({ error }: { error?: string }) {
  return (
    <>
      <Header title="Turf owner" back="/" />
      <Brand />
      <form action={login} className="card">
        <h2>Log in</h2>
        {error && <p className="error" role="alert">{error === "wait" ? "Too many tries. Please wait 15 minutes." : "Wrong ID or password."}</p>}
        <label htmlFor="phone">ID (your mobile number)</label>
        <input id="phone" name="phone" type="tel" required autoComplete="username" placeholder="10 digits" />
        <label htmlFor="password">Password</label>
        <input id="password" type="password" name="password" required autoComplete="current-password" />
        <Submit className="big">Log in</Submit>
        <p className="center"><Link href="/owner/forgot">Forgot password?</Link></p>
      </form>
    </>
  );
}
