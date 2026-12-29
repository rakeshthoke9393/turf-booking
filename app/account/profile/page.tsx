import Link from "next/link";
import Submit from "@/app/Submit";
import { Header, PlayerNav, RowLink } from "@/app/ui";
import { currentCustomer } from "@/lib/customer-auth";
import { logout, saveProfile } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Account" };

export default async function Profile({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const c = await currentCustomer();
  return (
    <>
      <Header title="Account" />
      {c ? (
        <form action={saveProfile} className="card">
          {sp.saved && <p className="ok" role="status">Name saved.</p>}
          {sp.error && <p className="error" role="alert">{sp.error}</p>}
          <label htmlFor="name">Your name</label>
          <input id="name" name="name" required maxLength={60} defaultValue={c.name} />
          <p className="muted">Mobile number: {c.phone}</p>
          <Submit>Save name</Submit>
        </form>
      ) : (
        <div className="card center">
          <Link className="btn big" href="/account/login">Log in</Link>
          <p>New here? <Link href="/account/signup">Create account</Link></p>
        </div>
      )}
      <RowLink href="/privacy#contact" title="Help and contact" />
      <RowLink href="/privacy" title="Privacy policy" />
      {c && <RowLink href="/delete-account" title="Delete my account" />}
      <RowLink href="/owner" title="I own a turf" note="Owner login" />
      {c && <form action={logout}><Submit className="secondary big">Log out</Submit></form>}
      <PlayerNav on="account" />
    </>
  );
}
