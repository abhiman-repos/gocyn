import type { Metadata } from "next";
import InternshipDetail from "./InternshipDetailClient";
import { APP_API_BASE } from "@/src/lib/apiBases";

export const dynamic = "force-dynamic";
const SITE_URL = "https://www.gocyn.com";
type Props = { params: Promise<{ id: string }> };

async function getOpportunity(id: string) {
  if (!APP_API_BASE) return null;
  try {
    const response = await fetch(`${APP_API_BASE}/api/opportunities/${encodeURIComponent(id)}/`, { cache: "no-store" });
    return response.ok ? await response.json() : null;
  } catch { return null; }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const opportunity = await getOpportunity(id);
  if (!opportunity) return { title: "Opportunity unavailable | Gocyn", robots: { index: false, follow: true } };
  const title = String(opportunity.title || "Career opportunity");
  const description = String(opportunity.description || `Explore ${title} at ${opportunity.company || "Gocyn"}.`).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 180);
  const canonical = `/internship/${encodeURIComponent(id)}`;
  return { title: `${title} at ${opportunity.company || "Gocyn"}`, description, alternates: { canonical }, openGraph: { type: "website", url: canonical, title, description, siteName: "Gocyn", ...(opportunity.company_logo_url ? { images: [{ url: opportunity.company_logo_url }] } : {}) } };
}

export default async function OpportunityPage({ params }: Props) {
  const { id } = await params;
  const opportunity = await getOpportunity(id);
  return <><InternshipDetail id={id} initialInternship={opportunity}/>{opportunity && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": opportunity.kind === "job" ? "JobPosting" : "JobPosting", title: opportunity.title, description: String(opportunity.description || "").replace(/<[^>]*>/g, " ").slice(0, 5000), datePosted: opportunity.created_at, validThrough: opportunity.application_deadline || undefined, employmentType: opportunity.employment_type, hiringOrganization: { "@type": "Organization", name: opportunity.company, ...(opportunity.company_logo_url ? { logo: opportunity.company_logo_url } : {}) }, jobLocationType: opportunity.workplace_type === "remote" ? "TELECOMMUTE" : undefined, jobLocation: { "@type": "Place", address: { "@type": "PostalAddress", addressLocality: opportunity.location } }, url: `${SITE_URL}/internship/${encodeURIComponent(id)}` }).replace(/</g, "\\u003c") }} />}</>;
}
