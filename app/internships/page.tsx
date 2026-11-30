import type { Metadata } from "next";
import { Suspense } from "react";
import InternshipPage from "./InternshipsClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Internships and jobs | Gocyn",
  description: "Explore internships and jobs, review role details, and apply with your resume.",
  alternates: { canonical: "/internships" },
};

export default function OpportunitiesPage() {
  return <Suspense fallback={<main className="min-h-screen bg-slate-50 p-10 text-center text-slate-500">Loading opportunities…</main>}><InternshipPage /></Suspense>;
}
