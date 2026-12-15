import { login } from "./actions";

export default function Login({ error }: { error?: string }) {
  return (
    <form action={login} className="card">
      <h1>Admin login</h1>
      {error && <p className="error">Wrong password.</p>}
      <label htmlFor="password">Password</label>
      <input id="password" type="password" name="password" required autoFocus />
      <button type="submit">Log in</button>
    </form>
  );
}
