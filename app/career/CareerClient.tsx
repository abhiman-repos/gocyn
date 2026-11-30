"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { APP_API_BASE } from "@/src/lib/apiBases";
import { ArrowUpRight, BriefcaseBusiness, Clock3, MapPin, Search } from "lucide-react";

type Opportunity = {
  opportunity_id: string; kind: "internship" | "job"; title: string; company: string;
  company_website_url?: string; company_logo_url?: string; description: string; skills: string[];
  career_interest: string; location: string; workplace_type: string; employment_type: string;
  experience_level: string; duration?: string; compensation_min?: string | null;
  compensation_max?: string | null; currency?: string; compensation_period?: string;
  application_deadline?: string | null;
};
type CareerTab = "all" | "internships" | "jobs";

export default function CareerClient() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [opportunityError, setOpportunityError] = useState("");
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<CareerTab>("all");

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      setLoading(true);
      try {
        const response = await fetch(`${APP_API_BASE}/api/opportunities/`, { cache: "no-store", signal: controller.signal });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.detail || "Could not load internships and jobs.");
        if (!controller.signal.aborted) setOpportunities(Array.isArray(data.results) ? data.results : []);
      } catch (error) {
        if (!controller.signal.aborted) setOpportunityError(error instanceof Error ? error.message : "Could not load internships and jobs.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void load();
    return () => controller.abort();
  }, []);

  const q = query.trim().toLowerCase();
  const visibleOpportunities = useMemo(() => opportunities.filter(item => {
    if (tab === "internships" && item.kind !== "internship") return false;
    if (tab === "jobs" && item.kind !== "job") return false;
    return !q || `${item.title} ${item.company} ${item.description} ${item.career_interest} ${(item.skills || []).join(" ")}`.toLowerCase().includes(q);
  }), [opportunities, q, tab]);

  const tabs: Array<[CareerTab, string, number]> = [
    ["all", "All roles", opportunities.length],
    ["internships", "Internships", opportunities.filter(item => item.kind === "internship").length],
    ["jobs", "Jobs", opportunities.filter(item => item.kind === "job").length],
  ];

  return <main className="min-h-screen bg-slate-50 pb-16">
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-700">Career center</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">Internships and jobs</h1>
        <p className="mt-3 max-w-3xl text-base leading-7 text-slate-600">Explore open roles, review each listing’s requirements, and apply when your experience and qualifications match.</p>
      </div>
    </header>
    <section className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
      <label className="mb-5 flex items-center gap-2 border border-slate-300 bg-white px-3"><Search size={17} className="text-slate-400"/><input aria-label="Search career opportunities" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search job titles, companies, or skills" className="w-full py-3 text-sm outline-none"/></label>
      <div className="mb-7 flex flex-wrap border-b border-slate-200" role="tablist" aria-label="Career opportunity type">{tabs.map(([value, label, count]) => <button key={value} type="button" role="tab" aria-selected={tab === value} onClick={() => setTab(value)} className={`border-b-2 px-4 py-3 text-sm font-semibold ${tab === value ? "border-indigo-700 text-indigo-800" : "border-transparent text-slate-600 hover:text-slate-950"}`}>{label}<span className="ml-2 text-xs text-slate-500">{count}</span></button>)}</div>
      <section>
        <div className="mb-4 flex items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wide text-indigo-700">Apply your skills</p><h2 className="mt-1 text-2xl font-bold text-slate-950">{tab === "jobs" ? "Jobs" : tab === "internships" ? "Internships" : "Internships and jobs"}</h2></div><Link href="/internships" className="text-sm font-semibold text-indigo-700 hover:underline">Browse all roles <ArrowUpRight size={15} className="ml-1 inline"/></Link></div>
        {opportunityError ? <p role="alert" className="border border-red-200 bg-white p-4 text-sm text-red-700">{opportunityError}</p> : loading ? <div className="border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">Loading roles…</div> : visibleOpportunities.length ? <div className="grid gap-4 lg:grid-cols-2">{visibleOpportunities.map(item => <article key={item.opportunity_id} className="border border-slate-200 bg-white p-5"><div className="flex items-start gap-3"><div className="grid h-11 w-11 shrink-0 place-items-center border border-slate-200 bg-slate-50 text-indigo-700">{item.company_logo_url ? <img src={item.company_logo_url} alt="" className="h-full w-full object-contain"/> : <BriefcaseBusiness size={19}/>}</div><div className="min-w-0 flex-1"><div className="flex flex-wrap gap-2"><span className="border border-indigo-100 bg-indigo-50 px-2 py-1 text-[10px] font-bold uppercase text-indigo-800">{item.kind}</span><span className="border border-slate-200 px-2 py-1 text-[10px] font-semibold uppercase text-slate-600">{item.workplace_type}</span></div><h3 className="mt-2 text-lg font-bold text-slate-950">{item.title}</h3><p className="text-sm text-slate-600">{item.company}</p></div></div><p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{item.description}</p><div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-600"><span className="inline-flex items-center gap-1"><MapPin size={13}/>{item.location}</span><span className="inline-flex items-center gap-1"><Clock3 size={13}/>{item.duration || item.experience_level}</span><span>{item.career_interest}</span>{item.application_deadline && <span>Apply by {item.application_deadline}</span>}</div><div className="mt-4 flex flex-wrap gap-2">{(item.skills || []).slice(0,4).map(skill => <span key={skill} className="border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-600">{skill}</span>)}</div><div className="mt-4 border-t border-slate-100 pt-4"><Link href={`/internship/${encodeURIComponent(item.opportunity_id)}`} className="inline-flex items-center gap-2 bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800">Review eligibility and apply<ArrowUpRight size={15}/></Link></div></article>)}</div> : <p className="border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">No matching roles are available right now.</p>}
      </section>
      <p className="mt-8 border-l-2 border-indigo-600 bg-indigo-50 px-4 py-3 text-sm leading-6 text-indigo-950">Review the requirements and application deadline on each listing before submitting your application.</p>
    </section>
  </main>;
}
