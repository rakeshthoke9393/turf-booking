import { login } from "./actions";

export default function Login({ error }: { error?: string }) {
  return (
    <form action={login} className="card">
      <h1>Admin login</h1>
      <p className="muted">For turf owners. <a href="/">← Home</a></p>
      {error && <p className="error">{error === "wait" ? "Too many tries. Please wait 15 minutes." : "Wrong password."}</p>}
      <label htmlFor="password">Password</label>
      <input id="password" type="password" name="password" required autoFocus />
      <button type="submit">Log in</button>
    </form>
  );
}
