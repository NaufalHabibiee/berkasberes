import { notFound } from "next/navigation";
import { getService, SERVICES } from "@/lib/services";
import { BookFlow } from "@/components/BookFlow";

export function generateStaticParams() {
  return SERVICES.map((s) => ({ service: s.id }));
}

export default async function BookPage({ params }: PageProps<"/book/[service]">) {
  const { service } = await params;
  if (!getService(service)) notFound();
  return <BookFlow serviceId={service} />;
}
