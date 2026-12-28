import type { AppInfo } from "@/lib/app-info";

export default function Contact({ info }: { info: AppInfo }) {
  if (!info.email && !info.phone) return <p>Contact the turf owner on the phone number shown on your booking.</p>;
  return (
    <p>
      {info.business && <>{info.business}<br /></>}
      {info.email && <>Email: <a href={`mailto:${info.email}`}>{info.email}</a><br /></>}
      {info.phone && <>Phone: <a href={`tel:${info.phone}`}>{info.phone}</a></>}
    </p>
  );
}
