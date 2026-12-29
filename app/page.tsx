import type { Metadata } from "next";
import InvitationPage from "@/components/InvitationPage";
import { getContent } from "@/lib/content";
import { publicUrl, shareMeta } from "@/lib/seo";

type Props = { searchParams: Promise<{ to?: string | string[] }> };

// A personal link (?to=<slug>) gets its own preview: "Tito Orly, Chan & Pia have a special question for you".
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const to = (await searchParams).to;
  return shareMeta(await getContent(), Array.isArray(to) ? to[0] : to, false, await publicUrl());
}

export default async function Page({ searchParams }: Props) {
  return <InvitationPage to={(await searchParams).to} />;
}
