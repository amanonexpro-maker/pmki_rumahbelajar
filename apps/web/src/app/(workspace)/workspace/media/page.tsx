import { redirect } from "next/navigation";

interface LegacyMediaPageProps {
  searchParams: Promise<{
    search?: string;
    category?: string;
    eligibility?: string;
    page?: string;
  }>;
}

/**
 * Redirects legacy `/workspace/media` links cleanly into the unified
 * Publikasi & Dokumentasi workspace (`/workspace/publishing?tab=media`)
 * while preserving active filter query parameters.
 */
export default async function WorkspaceMediaRedirectPage({
  searchParams,
}: LegacyMediaPageProps) {
  const resolved = await searchParams;
  const params = new URLSearchParams();
  params.set("tab", "media");
  if (resolved.search) params.set("search", resolved.search);
  if (resolved.category && resolved.category !== "ALL") {
    params.set("category", resolved.category);
  }
  if (resolved.eligibility && resolved.eligibility !== "ALL") {
    params.set("eligibility", resolved.eligibility);
  }
  if (resolved.page && resolved.page !== "1") {
    params.set("page", resolved.page);
  }
  redirect(`/workspace/publishing?${params.toString()}`);
}
