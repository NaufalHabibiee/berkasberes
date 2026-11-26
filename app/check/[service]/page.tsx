import { notFound } from "next/navigation";
import { getService, SERVICES } from "@/lib/services";
import { CheckFlow } from "@/components/CheckFlow";

export function generateStaticParams() {
  return SERVICES.map((s) => ({ service: s.id }));
}

export default async function CheckPage({ params }: PageProps<"/check/[service]">) {
  const { service } = await params;
  if (!getService(service)) notFound();
  return <CheckFlow serviceId={service} />;
}
