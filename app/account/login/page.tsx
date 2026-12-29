import Link from "next/link";
import { redirect } from "next/navigation";
import Brand from "@/app/Brand";
import { currentCustomer } from "@/lib/customer-auth";
import { safeNext } from "@/lib/password.mjs";
import AuthForm from "../AuthForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Log in" };

// The first screen for anyone who is not logged in.
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  if (await currentCustomer()) {
    const next = safeNext(sp.next, "/book");
    redirect(next.startsWith("/account/login") ? "/book" : next);
  }
  return (
    <>
      <Brand />
      <AuthForm mode="login" next={sp.next} error={sp.error} />
      <p className="center"><Link href="/owner">Turf owner login</Link></p>
      <p className="muted center"><Link href="/privacy#contact">Help</Link> · <Link href="/privacy">Privacy policy</Link></p>
    </>
  );
}
