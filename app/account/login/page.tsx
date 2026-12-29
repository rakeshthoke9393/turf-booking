import { redirect } from "next/navigation";
import Brand from "@/app/Brand";
import { Header } from "@/app/ui";
import { currentCustomer } from "@/lib/customer-auth";
import { safeNext } from "@/lib/password.mjs";
import AuthForm from "../AuthForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Log in" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  if (await currentCustomer()) {
    const next = safeNext(sp.next, "/book");
    redirect(next.startsWith("/account/login") ? "/book" : next);
  }
  return (
    <>
      <Header title="Turf player" back="/" />
      <Brand />
      <AuthForm mode="login" next={sp.next} error={sp.error} />
    </>
  );
}
