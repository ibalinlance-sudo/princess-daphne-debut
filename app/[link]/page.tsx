import type { Metadata } from "next";
import { notFound } from "next/navigation";
import InvitationPage from "@/components/InvitationPage";
import { getContent } from "@/lib/content";
import { applyLink } from "@/lib/linkContent";
import { findLink } from "@/lib/links";
import { publicUrl, shareMeta } from "@/lib/seo";

type Props = { params: Promise<{ link: string }>; searchParams: Promise<{ to?: string | string[] }> };

// An extra link made in the dashboard (Custom Links), e.g. /inviteOne: the invitation with only the sections chosen for it.
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const w = await getContent();
  const link = findLink(w.links, (await params).link);
  if (!link) return {};
  const to = (await searchParams).to;
  return shareMeta(applyLink(w, link), Array.isArray(to) ? to[0] : to, true, await publicUrl());
}

export default async function LinkPage({ params, searchParams }: Props) {
  const link = findLink((await getContent()).links, (await params).link);
  if (!link) notFound();
  return <InvitationPage to={(await searchParams).to} link={link} />;
}
