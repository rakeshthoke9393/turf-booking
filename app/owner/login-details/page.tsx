import Submit from "@/app/Submit";
import { Header } from "@/app/ui";
import { isOwner, ownerId } from "@/lib/owner-auth";
import { MIN_PASSWORD } from "@/lib/password.mjs";
import { changeOwnerLogin } from "../actions";
import Login from "../Login";

export const dynamic = "force-dynamic";
export const metadata = { title: "Owner ID and password", robots: "noindex" };

export default async function LoginDetails({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  if (!(await isOwner())) return <Login />;
  return (
    <>
      <Header title="My ID and password" back="/owner/more" />
      <form action={changeOwnerLogin} className="card">
        {sp.saved && <p className="ok" role="status">Saved. Use the new ID and password next time.</p>}
        {sp.error && <p className="error" role="alert">{sp.error}</p>}
        <label htmlFor="phone">ID (your mobile number)</label>
        <input id="phone" name="phone" type="tel" required autoComplete="username" defaultValue={(await ownerId()).replace(/^\+91/, "")} />
        <label htmlFor="old">Password you use now</label>
        <input id="old" name="old" type="password" required autoComplete="current-password" />
        <label htmlFor="password">New password</label>
        <input id="password" name="password" type="password" required minLength={MIN_PASSWORD} maxLength={200} autoComplete="new-password" placeholder={`At least ${MIN_PASSWORD} letters or numbers`} />
        <Submit className="big">Save</Submit>
        <p className="muted">This logs you out on your other phones.</p>
      </form>
    </>
  );
}
