import { CUSTOMER_FIELDS, type Customer } from "@/lib/customer-auth";
import { db } from "@/lib/db";
import { isOwner } from "@/lib/owner-auth";
import { deleteCustomer, saveCustomer } from "../actions";
import Login from "../Login";
import Nav from "../Nav";

export const dynamic = "force-dynamic";
export const metadata = { title: "Customers", robots: "noindex" };

const MAX = 100;

export default async function Customers({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  if (!(await isOwner())) return <Login />;
  // Letters, digits and spaces only, so the text cannot change the database filter.
  const q = String(sp.q || "").replace(/[^\p{L}\p{M}\p{N} ]/gu, "").trim().slice(0, 60);
  let query = db().from("customers").select(CUSTOMER_FIELDS, { count: "exact" }).order("created_at", { ascending: false }).limit(MAX);
  if (q) query = query.or(`name.ilike.%${q}%,phone.ilike.%${q}%`);
  const { data, count, error } = await query;
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as Customer[];
  const day = (s: string | null) => s ? new Date(s).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" }) : "never";

  return (
    <>
      <Nav on="customers" />
      <h1>Customers</h1>
      {sp.saved && <p className="ok">Saved.</p>}
      {sp.deleted && <p className="ok">Customer deleted.</p>}
      {sp.error && <p className="error">{sp.error}</p>}
      <form action="/owner/customers" className="filters">
        <div><label htmlFor="q">Search</label><input id="q" name="q" defaultValue={q} placeholder="Name or mobile" /></div>
        <button type="submit">Search</button>
      </form>
      <p className="muted">{count ?? 0} {count === 1 ? "customer" : "customers"}{(count ?? 0) > MAX && `, showing the newest ${MAX}`}</p>
      {rows.map((c) => (
        <details key={c.id} className="card">
          <summary><b>{c.name}</b> · {c.phone}<br /><span className="muted">Joined {day(c.created_at)} · last login {day(c.last_login_at)}</span></summary>
          <form action={saveCustomer}>
            <input type="hidden" name="id" value={c.id} />
            <label>Name<input name="name" required maxLength={60} defaultValue={c.name} /></label>
            <label>Mobile<input name="phone" required inputMode="tel" defaultValue={c.phone} /></label>
            <label>New password (leave empty to keep)<input name="password" type="text" autoComplete="off" /></label>
            <button type="submit">Save</button>
          </form>
          <form action={deleteCustomer}>
            <input type="hidden" name="id" value={c.id} />
            <label className="radio"><input type="checkbox" name="sure" required /> Delete this account and cancel its coming bookings</label>
            <button className="danger">Delete</button>
          </form>
        </details>
      ))}
    </>
  );
}
