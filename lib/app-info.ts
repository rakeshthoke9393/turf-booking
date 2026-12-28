import "server-only";
import { getSetting, setSetting } from "@/lib/db";

// Shown on the privacy policy and account deletion pages. Filled in from the admin panel.
export type AppInfo = { business: string; email: string; phone: string };
export const getAppInfo = async (): Promise<AppInfo> => ({ business: "", email: "", phone: "", ...(await getSetting<Partial<AppInfo>>("app_info", {})) });
export const saveAppInfo = (v: AppInfo) => setSetting("app_info", v);
