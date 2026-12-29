import Link from "next/link";
import { getAppInfo } from "@/lib/app-info";
import { currentCustomer } from "@/lib/customer-auth";
import { deleteAccount } from "../account/actions";
import Submit from "../Submit";
import { Header } from "../ui";
import Contact from "../Contact";

export const dynamic = "force-dynamic";
export const metadata = { title: "Delete your account · TurfBook" };

// Public page: Google Play asks for a web link where people can delete their account without the app.
export default async function DeleteAccount({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const c = await currentCustomer();
  if (sp.done && !c) return <div className="card"><h1>Account deleted</h1><p>Your name and mobile number were removed.</p><Link href="/book">Back to TurfBook</Link></div>;
  return (
    <>
      <Header title="Delete your TurfBook account" back="/account/profile" />
      <ul>
        <li><b>Deleted right away:</b> your account, password, and your name and mobile number on all bookings.</li>
        <li><b>Cancelled:</b> your coming bookings. If you paid online for one, call the turf for the refund <b>before</b> you delete.</li>
        <li><b>Kept:</b> turf, date, price and payment ID of old bookings, as business records without your name or number.</li>
      </ul>
      {c ? (
        <form action={deleteAccount} className="card">
          <p>Logged in as <b>{c.name}</b> ({c.phone})</p>
          {sp.error && <p className="error">Please tick the box first.</p>}
          <label className="radio"><input type="checkbox" name="sure" /> I understand that this cannot be undone</label>
          <Submit className="danger">Delete my account</Submit>
        </form>
      ) : <Link className="btn" href="/account/login?next=/delete-account">Log in to delete</Link>}
      <h2>Cannot log in?</h2>
      <p>Contact us from your registered mobile number and we will delete the account for you.</p>
      <Contact info={await getAppInfo()} />
    </>
  );
}
