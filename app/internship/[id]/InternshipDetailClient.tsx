"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, MapPin, BriefcaseBusiness, Upload, Clock3, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { APP_API_BASE } from "@/src/lib/apiBases";

type Opportunity = { opportunity_id: string; kind: "internship" | "job"; title: string; company: string; company_website_url: string; company_logo_url: string; description: string; responsibilities: string; requirements: string; skills: string[]; career_interest: string; location: string; workplace_type: string; employment_type: string; experience_level: string; duration: string; compensation_min: string | null; compensation_max: string | null; currency: string; compensation_period: string; openings: number; application_deadline: string | null };
type FormState = { full_name: string; email: string; phone: string; city: string; education: string; graduation_year: string; skills: string; linkedin_url: string; portfolio_url: string; experience_summary: string; cover_letter: string };
const empty: FormState = { full_name: "", email: "", phone: "", city: "", education: "", graduation_year: "", skills: "", linkedin_url: "", portfolio_url: "", experience_summary: "", cover_letter: "" };
const field = "mt-1.5 w-full border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100";
const label = "block text-sm font-semibold text-slate-700";

export default function InternshipDetail({ id, initialInternship }: { id: string; initialInternship?: Opportunity | null }) {
  const router = useRouter();
  const [item, setItem] = useState<Opportunity | null>(initialInternship || null);
  const [form, setForm] = useState<FormState>(empty);
  const [resume, setResume] = useState<File | null>(null);
  const [eligibilityConfirmed, setEligibilityConfirmed] = useState(false);
  const [loading, setLoading] = useState(!initialInternship);
  const [hasApplied, setHasApplied] = useState(false);
  const [applicationStatus, setApplicationStatus] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const update = (key: keyof FormState, value: string) => setForm(current => ({ ...current, [key]: value }));

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${APP_API_BASE}/api/opportunities/${id}/`, { cache: "no-store", signal: controller.signal })
      .then(async response => { const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.detail || "This opportunity is unavailable."); return data; })
      .then(data => setItem(data))
      .catch(err => { if (err.name !== "AbortError") setError(err.message); })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [id]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    fetch(`${APP_API_BASE}/api/opportunities/${id}/application/`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" })
      .then(async response => { const data = await response.json().catch(() => ({})); if (response.ok) { const profile = data.profile || {}; setForm(current => ({ ...current, full_name: profile.full_name || current.full_name, email: profile.email || current.email, phone: profile.phone || current.phone, city: profile.city || current.city, education: profile.education || current.education, graduation_year: String(profile.graduation_year || current.graduation_year), skills: Array.isArray(profile.skills) ? profile.skills.join(", ") : current.skills, linkedin_url: profile.linkedin_url || current.linkedin_url })); setHasApplied(Boolean(data.has_applied)); setApplicationStatus(data.application?.status || ""); } });
  }, [id]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const token = localStorage.getItem("token");
    if (!token) { router.push(`/login?next=${encodeURIComponent(`/internship/${id}`)}`); return; }
    if (!eligibilityConfirmed) { toast.error("Please confirm that you meet the opportunity requirements before applying."); return; }
    if (!resume) { toast.error("Please attach your resume (PDF, DOC, or DOCX). "); return; }
    setSubmitting(true);
    try {
      const payload = new FormData();
      Object.entries(form).forEach(([key, value]) => payload.append(key, value));
      payload.append("eligibility_confirmed", String(eligibilityConfirmed));
      payload.set("skills", form.skills.split(",").map(value => value.trim()).filter(Boolean).join(","));
      payload.append("resume", resume);
      const response = await fetch(`${APP_API_BASE}/api/opportunities/${id}/application/`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: payload });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || "Your application could not be submitted.");
      setHasApplied(true); setApplicationStatus("applied"); toast.success("Application submitted successfully.");
    } catch (err) { toast.error(err instanceof Error ? err.message : "Your application could not be submitted."); }
    finally { setSubmitting(false); }
  };

  if (loading) return <main className="mx-auto max-w-5xl p-10 text-center text-slate-500">Loading opportunity…</main>;
  if (!item) return <main className="mx-auto max-w-3xl p-10 text-center"><p className="font-semibold text-slate-900">{error || "Opportunity not found."}</p><Link className="mt-4 inline-block text-indigo-700 underline" href="/internships">Back to opportunities</Link></main>;
  const pay = item.compensation_min || item.compensation_max ? `${item.currency} ${item.compensation_min || "—"}${item.compensation_max ? `–${item.compensation_max}` : ""}${item.compensation_period === "yearly" ? "/year" : item.compensation_period === "monthly" ? "/month" : ""}` : "Compensation not listed";

  return <main className="min-h-screen bg-slate-50 pb-16"><div className="mx-auto max-w-5xl px-5 py-8 sm:px-8"><Link href="/internships" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-indigo-700"><ArrowLeft size={16}/>All internships and jobs</Link>
    <section className="mt-5 border border-slate-200 bg-white p-6 sm:p-8"><div className="flex items-start gap-4"><div className="grid h-14 w-14 shrink-0 place-items-center border border-slate-200 bg-slate-50 text-indigo-700">{item.company_logo_url ? <img alt="" src={item.company_logo_url} className="h-full w-full object-contain"/> : <BriefcaseBusiness/>}</div><div><div className="flex flex-wrap gap-2"><span className="border border-indigo-100 bg-indigo-50 px-2 py-1 text-xs font-bold uppercase text-indigo-800">{item.kind}</span><span className="border border-slate-200 px-2 py-1 text-xs font-semibold capitalize text-slate-600">{item.workplace_type}</span></div><h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">{item.title}</h1><p className="mt-1 text-base font-medium text-slate-600">{item.company}</p>{item.company_website_url && <a href={item.company_website_url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-indigo-700 hover:underline">Official company website<ArrowUpRight size={14}/></a>}</div></div><div className="mt-6 grid gap-3 border-y border-slate-200 py-4 text-sm text-slate-700 sm:grid-cols-2 lg:grid-cols-4"><p className="flex items-center gap-2"><MapPin size={16}/>{item.location}</p><p className="flex items-center gap-2"><Clock3 size={16}/>{item.duration || item.experience_level}</p><p>{item.employment_type.replaceAll("_", " ")}</p><p>{pay}</p></div><div className="mt-6 grid gap-8 md:grid-cols-[minmax(0,1fr)_300px]"><div className="space-y-7"><section><h2 className="font-bold text-slate-950">About the role</h2><p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-600">{item.description}</p></section>{item.responsibilities && <section><h2 className="font-bold text-slate-950">Responsibilities</h2><p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-600">{item.responsibilities}</p></section>}<section><h2 className="font-bold text-slate-950">Requirements</h2><p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-600">{item.requirements}</p></section>{item.skills.length > 0 && <section><h2 className="font-bold text-slate-950">Skills</h2><div className="mt-3 flex flex-wrap gap-2">{item.skills.map(skill => <span key={skill} className="border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700">{skill}</span>)}</div></section>}</div><aside className="h-fit border border-slate-200 bg-slate-50 p-5"><h2 className="font-bold text-slate-950">Opportunity summary</h2><dl className="mt-4 space-y-3 text-sm"><div><dt className="text-xs font-semibold uppercase text-slate-500">Career interest</dt><dd className="mt-1 text-slate-800">{item.career_interest}</dd></div><div><dt className="text-xs font-semibold uppercase text-slate-500">Experience</dt><dd className="mt-1 text-slate-800">{item.experience_level}</dd></div><div><dt className="text-xs font-semibold uppercase text-slate-500">Openings</dt><dd className="mt-1 text-slate-800">{item.openings}</dd></div><div><dt className="text-xs font-semibold uppercase text-slate-500">Deadline</dt><dd className="mt-1 text-slate-800">{item.application_deadline || "Open until filled"}</dd></div></dl></aside></div></section>
    <section id="apply" className="mt-6 border border-slate-200 bg-white p-6 sm:p-8"><div className="border-b border-slate-200 pb-4"><h2 className="text-xl font-bold text-slate-950">Apply for this {item.kind}</h2><p className="mt-1 text-sm text-slate-600">Review the requirements above, then provide your details and attach your resume.</p></div>{hasApplied ? <div className="mt-5 border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">You have applied to this opportunity. Application status: <strong className="capitalize">{applicationStatus}</strong>.</div> : <form onSubmit={submit} className="mt-5 grid gap-5 sm:grid-cols-2"><label className={label}>Full name<input required maxLength={150} value={form.full_name} onChange={e => update("full_name", e.target.value)} className={field}/></label><label className={label}>Email<input required type="email" value={form.email} onChange={e => update("email", e.target.value)} className={field}/></label><label className={label}>Phone<input required type="tel" maxLength={24} value={form.phone} onChange={e => update("phone", e.target.value)} className={field}/></label><label className={label}>City<input value={form.city} onChange={e => update("city", e.target.value)} className={field}/></label><label className={label}>Education<input required value={form.education} onChange={e => update("education", e.target.value)} placeholder="Degree, course, institution" className={field}/></label><label className={label}>Graduation year<input inputMode="numeric" maxLength={4} value={form.graduation_year} onChange={e => update("graduation_year", e.target.value)} className={field}/></label><label className={label}>Skills, comma separated<input value={form.skills} onChange={e => update("skills", e.target.value)} className={field}/></label><label className={label}>LinkedIn profile<input type="url" value={form.linkedin_url} onChange={e => update("linkedin_url", e.target.value)} placeholder="https://linkedin.com/in/…" className={field}/></label><label className={label}>Portfolio URL<input type="url" value={form.portfolio_url} onChange={e => update("portfolio_url", e.target.value)} className={field}/></label><label className={label}>Experience summary<textarea value={form.experience_summary} onChange={e => update("experience_summary", e.target.value)} className={`${field} min-h-24`} placeholder="Projects, work, volunteering…"/></label><label className={`${label} sm:col-span-2`}>Cover letter<textarea value={form.cover_letter} onChange={e => update("cover_letter", e.target.value)} className={`${field} min-h-32`} placeholder="Why are you a good fit for this role?"/></label><label className={`${label} sm:col-span-2`}>Resume <span className="font-normal text-slate-500">(PDF, DOC, or DOCX; max 10 MB)</span><span className="mt-1.5 flex items-center gap-3 border border-dashed border-slate-400 bg-slate-50 px-4 py-4 text-sm"><Upload size={18}/><input required type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={e => setResume(e.target.files?.[0] || null)} className="w-full"/></span></label>{resume && <p className="sm:col-span-2 text-xs text-slate-600">Selected: {resume.name} ({(resume.size / 1024 / 1024).toFixed(2)} MB)</p>}<label className="flex items-start gap-3 border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700 sm:col-span-2"><input required type="checkbox" checked={eligibilityConfirmed} onChange={event => setEligibilityConfirmed(event.target.checked)} className="mt-1 accent-indigo-700"/><span>I have reviewed the opportunity requirements and confirm that my experience and qualifications meet the eligibility criteria.</span></label><div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 sm:col-span-2"><p className="text-xs text-slate-500">Your resume is stored privately and shared only with the recruiting administrator.</p><button disabled={submitting || !eligibilityConfirmed} className="bg-indigo-700 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-800 disabled:opacity-50">{submitting ? "Submitting application…" : "Submit application"}</button></div></form>}</section>
  </div></main>;
}
