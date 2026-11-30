import type { Metadata } from "next";
import { Suspense } from "react";
import SearchContent from "@/app/search/search/SearchContent";

const API = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "");

export const metadata: Metadata = {
  title: "Meet Gocyn instructors",
  description: "Explore verified instructor profiles, their experience, and courses that match your learning goals.",
  alternates: { canonical: "/instructors" },
  openGraph: {
    type: "website",
    url: "/instructors",
    title: "Instructors | Gocyn",
    description: "Meet verified instructors and explore their courses and expertise.",
  },
};

async function getInstructors() {
  if (!API) return [];
  try {
    const response = await fetch(`${API}/api/mentors/list/`, { next: { revalidate: 3600 } });
    if (!response.ok) return [];
    const payload = await response.json();
    return Array.isArray(payload) ? payload : Array.isArray(payload.instructors) ? payload.instructors : Array.isArray(payload.mentors) ? payload.mentors : [];
  } catch {
    return [];
  }
}

export default async function InstructorsPage() {
  const instructors = await getInstructors();
  return <Suspense fallback={<div role="status" className="flex min-h-[60vh] items-center justify-center bg-[#f7f8fb] px-4 text-sm text-slate-500">Loading instructors…</div>}><SearchContent scope="mentor" initialCatalog={{ courses: [], mentors: instructors }} /></Suspense>;
}
