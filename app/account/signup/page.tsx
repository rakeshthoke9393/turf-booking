import { Header } from "@/app/ui";
import AuthForm from "../AuthForm";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  return <><Header title="Your account" back="/account/login" /><AuthForm mode="signup" next={sp.next} error={sp.error} /></>;
}
