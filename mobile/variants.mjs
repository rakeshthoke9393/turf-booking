// Two apps from the same website: the customer app opens "/book", the admin app opens "/owner".
const VARIANTS = {
  customer: { appId: "in.turfbook.app", appName: "Turf Booking", path: "/book", color: "#0d3b22" },
  admin: { appId: "in.turfbook.admin", appName: "Turf Admin", path: "/owner", color: "#1e3a5f" },
};
export function variant() {
  const name = process.env.APP_VARIANT || "customer";
  const v = VARIANTS[name];
  if (!v) throw new Error("APP_VARIANT must be customer or admin");
  const url = (process.env.APP_URL || "").trim().replace(/\/+$/, "");
  if (url && !/^https:\/\/[^/]+$/.test(url)) throw new Error("APP_URL must look like https://example.com");
  return { ...v, name, url };
}
