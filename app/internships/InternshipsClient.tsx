"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { APP_API_BASE } from "@/src/lib/apiBases";
import { Search, MapPin, BriefcaseBusiness, ArrowUpRight, Clock3 } from "lucide-react";

type Opportunity = { opportunity_id: string; kind: "internship" | "job"; title: string; company: string; company_website_url: string; company_logo_url: string; description: string; skills: string[]; career_interest: string; location: string; workplace_type: string; employment_type: string; experience_level: string; duration: string; compensation_min: string | null; compensation_max: string | null; currency: string; compensation_period: string; application_deadline: string | null };

export default function InternshipPage() {
  const params = useSearchParams();
  const focusId = params.get("opportunity");
  const [items, setItems] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${APP_API_BASE}/api/opportunities/`, { cache: "no-store", signal: controller.signal })
      .then(async response => { const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.detail || "Could not load opportunities."); return data; })
      .then(data => setItems(Array.isArray(data.results) ? data.results : []))
      .catch(err => { if (err.name !== "AbortError") setError(err.message || "Could not load opportunities."); })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  useEffect(() => { if (!focusId) return; const node = document.getElementById(`opportunity-${focusId}`); node?.scrollIntoView({ behavior: "smooth", block: "center" }); }, [focusId, items]);

  const filtered = useMemo(() => items.filter(item => (kind === "all" || item.kind === kind) && `${item.title} ${item.company} ${item.description} ${item.career_interest} ${item.skills.join(" ")}`.toLowerCase().includes(query.toLowerCase().trim())), [items, kind, query]);
  const pay = (item: Opportunity) => item.compensation_min || item.compensation_max ? `${item.currency} ${item.compensation_min || "—"}${item.compensation_max ? `–${item.compensation_max}` : ""}${item.compensation_period === "yearly" ? "/yr" : item.compensation_period === "monthly" ? "/mo" : ""}` : "Compensation not listed";

  return <main className="min-h-screen bg-slate-50 pb-16">
    <section className="border-b border-slate-200 bg-white"><div className="mx-auto max-w-7xl px-5 py-12 sm:px-8"><p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-700">Gocyn careers</p><h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">Internships and jobs</h1><p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">Explore roles matched to your interests, review the requirements, and apply with your profile and resume.</p></div></section>
    <section className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
      <div className="mb-6 flex flex-col gap-3 border border-slate-200 bg-white p-4 md:flex-row"><label className="flex flex-1 items-center gap-2 border border-slate-300 px-3"><Search size={17} className="text-slate-400"/><input aria-label="Search opportunities" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search title, company, skills, or interest" className="w-full py-3 text-sm outline-none"/></label><div className="flex gap-2">{[["all", "All roles"], ["internship", "Internships"], ["job", "Jobs"]].map(([value, label]) => <button key={value} onClick={() => setKind(value)} className={`border px-4 py-2 text-sm font-semibold ${kind === value ? "border-indigo-700 bg-indigo-700 text-white" : "border-slate-300 text-slate-700 hover:bg-slate-50"}`}>{label}</button>)}</div></div>
      {loading ? <div className="border border-slate-200 bg-white p-10 text-center text-slate-500">Loading opportunities…</div> : error ? <div role="alert" className="border border-red-200 bg-white p-8 text-center text-red-700">{error}<button onClick={() => location.reload()} className="ml-3 font-semibold underline">Try again</button></div> : filtered.length === 0 ? <div className="border border-slate-200 bg-white p-12 text-center"><BriefcaseBusiness className="mx-auto text-slate-300" size={30}/><p className="mt-3 font-semibold text-slate-800">No matching roles right now</p><p className="mt-1 text-sm text-slate-500">Try another search or check back later.</p></div> : <div className="grid gap-4 lg:grid-cols-2">{filtered.map(item => <article id={`opportunity-${item.opportunity_id}`} key={item.opportunity_id} className={`border bg-white p-5 transition-colors ${focusId === item.opportunity_id ? "border-indigo-600 ring-2 ring-indigo-100" : "border-slate-200"}`}><div className="flex items-start gap-4"><div className="grid h-12 w-12 shrink-0 place-items-center border border-slate-200 bg-slate-50 text-indigo-700">{item.company_logo_url ? <img src={item.company_logo_url} alt="" className="h-full w-full object-contain"/> : <BriefcaseBusiness size={20}/>}</div><div className="min-w-0 flex-1"><div className="flex flex-wrap gap-2"><span className="border border-indigo-100 bg-indigo-50 px-2 py-1 text-[10px] font-bold uppercase text-indigo-800">{item.kind}</span><span className="border border-slate-200 px-2 py-1 text-[10px] font-semibold uppercase text-slate-600">{item.workplace_type}</span></div><h2 className="mt-2 text-xl font-bold text-slate-950">{item.title}</h2><p className="mt-1 text-sm font-medium text-slate-600">{item.company}</p>{item.company_website_url && <a href={item.company_website_url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline">Official company website<ArrowUpRight size={12}/></a>}</div></div><p className="mt-4 line-clamp-3 text-sm leading-6 text-slate-600">{item.description}</p><div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-600"><span className="inline-flex items-center gap-1.5"><MapPin size={14}/>{item.location}</span><span className="inline-flex items-center gap-1.5"><Clock3 size={14}/>{item.duration || item.experience_level}</span><span>{pay(item)}</span></div><div className="mt-4 flex flex-wrap gap-2">{item.skills.slice(0, 5).map(skill => <span key={skill} className="border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-600">{skill}</span>)}</div><div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4"><span className="text-xs text-slate-500">Interest: {item.career_interest}{item.application_deadline ? ` · Apply by ${item.application_deadline}` : ""}</span><Link href={`/internship/${item.opportunity_id}`} className="inline-flex items-center gap-2 bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800">View and apply<ArrowUpRight size={15}/></Link></div></article>)}</div>}
    </section>
  </main>;
}
