"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, BriefcaseBusiness, Building2, CalendarDays, MapPin, Save } from "lucide-react";
import { toast } from "sonner";
import { APP_API_BASE } from "@/src/lib/apiBases";

type OpportunityFormData = {
  kind: "internship" | "job"; title: string; company: string; company_website_url: string; company_logo_url: string;
  description: string; responsibilities: string; requirements: string; skills: string;
  career_interest: string; location: string; workplace_type: string; employment_type: string;
  experience_level: string; duration: string; compensation_min: string; compensation_max: string;
  currency: string; compensation_period: string; openings: string; application_deadline: string; status: string;
};

const emptyForm: OpportunityFormData = {
  kind: "internship", title: "", company: "", company_website_url: "", company_logo_url: "", description: "", responsibilities: "", requirements: "", skills: "",
  career_interest: "", location: "", workplace_type: "remote", employment_type: "internship", experience_level: "Entry level", duration: "",
  compensation_min: "", compensation_max: "", currency: "INR", compensation_period: "monthly", openings: "1", application_deadline: "", status: "draft",
};

const labelClass = "block text-sm font-semibold text-slate-700";
const inputClass = "mt-1.5 w-full border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100";
const textareaClass = `${inputClass} min-h-28 resize-y leading-6`;

export default function OpportunityForm({ edit = false }: { edit?: boolean }) {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const search = useSearchParams();
  const id = params?.id;
  const [form, setForm] = useState<OpportunityFormData>(() => ({ ...emptyForm, kind: search.get("kind") === "job" ? "job" : "internship", employment_type: search.get("kind") === "job" ? "full_time" : "internship" }));
  const [loading, setLoading] = useState(edit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!edit || !id) return;
    const load = async () => {
      try {
        const token = localStorage.getItem("adminToken");
        const response = await fetch(`${APP_API_BASE}/api/admin/opportunities/${id}/`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.detail || "Could not load the opportunity.");
        setForm({
          ...emptyForm, ...data,
          skills: Array.isArray(data.skills) ? data.skills.join(", ") : "",
          compensation_min: data.compensation_min || "", compensation_max: data.compensation_max || "",
          openings: String(data.openings || 1), application_deadline: data.application_deadline || "",
        });
      } catch (err) { setError(err instanceof Error ? err.message : "Could not load the opportunity."); }
      finally { setLoading(false); }
    };
    void load();
  }, [edit, id]);

  const update = (key: keyof OpportunityFormData, value: string) => setForm(current => ({ ...current, [key]: value }));
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true); setError("");
    try {
      const token = localStorage.getItem("adminToken");
      if (!token) throw new Error("Admin session expired. Sign in again.");
      const payload = { ...form, skills: form.skills.split(",").map(skill => skill.trim()).filter(Boolean), compensation_min: form.compensation_min || null, compensation_max: form.compensation_max || null, application_deadline: form.application_deadline || null, openings: Number(form.openings) };
      const response = await fetch(`${APP_API_BASE}/api/admin/opportunities/${edit ? `${id}/` : ""}`, { method: edit ? "PATCH" : "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || "Could not save the opportunity.");
      toast.success(edit ? "Opportunity updated." : "Opportunity created.");
      router.push("/admin/internships");
    } catch (err) { const message = err instanceof Error ? err.message : "Could not save the opportunity."; setError(message); toast.error(message); }
    finally { setSaving(false); }
  };

  if (loading) return <main className="mx-auto max-w-5xl p-8 text-sm text-slate-500">Loading opportunity…</main>;
  const pageTitle = edit ? "Edit opportunity" : form.kind === "job" ? "Create a job" : "Create an internship";

  return <main className="mx-auto max-w-5xl space-y-6 pb-10">
    <Link href="/admin/internships" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-indigo-700"><ArrowLeft size={16}/>Back to opportunities</Link>
    <header className="border-b border-slate-200 pb-5"><p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-700">Admin workspace / Career opportunities</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">{pageTitle}</h1><p className="mt-1 text-sm text-slate-600">Create complete listings that candidates can review and apply to with a resume.</p></header>
    {error && <div role="alert" className="border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
    <form onSubmit={handleSubmit} className="space-y-5">
      <section className="border border-slate-200 bg-white">
        <div className="flex items-start gap-3 border-b border-slate-200 p-5"><span className="bg-indigo-50 p-2 text-indigo-700"><BriefcaseBusiness size={19}/></span><div><h2 className="font-bold text-slate-950">Listing details</h2><p className="mt-1 text-sm text-slate-500">Title, organization, candidate focus, and publication status.</p></div></div>
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          <label className={labelClass}>Opportunity type<select required value={form.kind} onChange={event => { const kind = event.target.value as "internship" | "job"; update("kind", kind); update("employment_type", kind === "internship" ? "internship" : "full_time"); }} className={inputClass}><option value="internship">Internship</option><option value="job">Job</option></select></label>
          <label className={labelClass}>Status<select value={form.status} onChange={event => update("status", event.target.value)} className={inputClass}><option value="draft">Draft</option><option value="active">Published / active</option><option value="closed">Closed</option></select></label>
          <label className={labelClass}>Role title<input required maxLength={180} value={form.title} onChange={event => update("title", event.target.value)} placeholder="e.g. Frontend Developer Intern" className={inputClass}/></label>
          <label className={labelClass}>Company / organization<input required maxLength={180} value={form.company} onChange={event => update("company", event.target.value)} placeholder="Company name" className={inputClass}/></label>
          <label className={labelClass}>Official company website<input type="url" value={form.company_website_url} onChange={event => update("company_website_url", event.target.value)} placeholder="https://company.com" className={inputClass}/><span className="mt-1 block text-xs font-normal text-slate-500">Add the company’s official HTTPS website. Candidates can open it from the listing.</span></label>
          <label className={labelClass}>Company logo URL<input type="url" value={form.company_logo_url} onChange={event => update("company_logo_url", event.target.value)} placeholder="https://…" className={inputClass}/></label>
          <label className={labelClass}>Career interest group<input required maxLength={100} list="career-interests" value={form.career_interest} onChange={event => update("career_interest", event.target.value)} placeholder="e.g. Web Development" className={inputClass}/><datalist id="career-interests">{["Web Development", "Mobile Development", "Data Science", "AI & Machine Learning", "Cloud Computing", "DevOps", "Cybersecurity", "UI/UX Design", "Digital Marketing", "Business"].map(value => <option key={value} value={value}/>)}</datalist><span className="mt-1 block text-xs font-normal text-slate-500">Used to match this listing to learners’ saved career interests.</span></label>
          <label className={labelClass}>Work location<input required maxLength={180} value={form.location} onChange={event => update("location", event.target.value)} placeholder="Remote, Indore, India…" className={inputClass}/></label>
          <label className={labelClass}>Workplace type<select value={form.workplace_type} onChange={event => update("workplace_type", event.target.value)} className={inputClass}><option value="remote">Remote</option><option value="hybrid">Hybrid</option><option value="onsite">On-site</option></select></label>
          <label className={labelClass}>Employment type<select value={form.employment_type} onChange={event => update("employment_type", event.target.value)} className={inputClass}><option value="internship">Internship</option><option value="full_time">Full time</option><option value="part_time">Part time</option><option value="contract">Contract</option></select></label>
          <label className={labelClass}>Experience level<input value={form.experience_level} onChange={event => update("experience_level", event.target.value)} placeholder="Entry level, 1–3 years…" className={inputClass}/></label>
          <label className={labelClass}>Duration <span className="font-normal text-slate-500">(internships)</span><input value={form.duration} onChange={event => update("duration", event.target.value)} placeholder="e.g. 3 months" className={inputClass}/></label>
          <label className={labelClass}>Number of openings<input required type="number" min="1" max="999" value={form.openings} onChange={event => update("openings", event.target.value)} className={inputClass}/></label>
          <label className={labelClass}>Application deadline<input type="date" value={form.application_deadline} onChange={event => update("application_deadline", event.target.value)} className={inputClass}/></label>
        </div>
      </section>

      <section className="border border-slate-200 bg-white">
        <div className="flex items-start gap-3 border-b border-slate-200 p-5"><span className="bg-sky-50 p-2 text-sky-700"><Building2 size={19}/></span><div><h2 className="font-bold text-slate-950">Compensation and role content</h2><p className="mt-1 text-sm text-slate-500">Share realistic pay, responsibilities, requirements, and skills.</p></div></div>
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          <label className={labelClass}>Minimum pay<input type="number" min="0" step="0.01" value={form.compensation_min} onChange={event => update("compensation_min", event.target.value)} placeholder="Optional" className={inputClass}/></label>
          <label className={labelClass}>Maximum pay<input type="number" min="0" step="0.01" value={form.compensation_max} onChange={event => update("compensation_max", event.target.value)} placeholder="Optional" className={inputClass}/></label>
          <label className={labelClass}>Currency<select value={form.currency} onChange={event => update("currency", event.target.value)} className={inputClass}><option value="INR">INR — Indian rupee</option><option value="USD">USD — US dollar</option><option value="EUR">EUR — Euro</option><option value="GBP">GBP — Pound sterling</option></select></label>
          <label className={labelClass}>Pay period<select value={form.compensation_period} onChange={event => update("compensation_period", event.target.value)} className={inputClass}><option value="monthly">Per month</option><option value="yearly">Per year</option><option value="total">Total stipend / contract</option></select></label>
          <label className={`${labelClass} sm:col-span-2`}>Role description<textarea required minLength={30} value={form.description} onChange={event => update("description", event.target.value)} placeholder="Explain the role, team, and impact…" className={textareaClass}/></label>
          <label className={`${labelClass} sm:col-span-2`}>Responsibilities<textarea value={form.responsibilities} onChange={event => update("responsibilities", event.target.value)} placeholder="One responsibility per line" className={textareaClass}/></label>
          <label className={`${labelClass} sm:col-span-2`}>Requirements<textarea required value={form.requirements} onChange={event => update("requirements", event.target.value)} placeholder="Qualifications, education, and eligibility" className={textareaClass}/></label>
          <label className={`${labelClass} sm:col-span-2`}>Skills <span className="font-normal text-slate-500">(comma separated)</span><input value={form.skills} onChange={event => update("skills", event.target.value)} placeholder="React, TypeScript, communication" className={inputClass}/></label>
        </div>
      </section>
      <div className="flex flex-col justify-between gap-3 border border-slate-200 bg-white p-4 sm:flex-row sm:items-center"><p className="text-xs text-slate-500"><CalendarDays className="mr-1 inline" size={14}/> Active listings appear on the public internships and jobs page.</p><div className="flex gap-2"><Link href="/admin/internships" className="border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700">Cancel</Link><button disabled={saving} type="submit" className="inline-flex items-center gap-2 border border-indigo-700 bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800 disabled:opacity-50"><Save size={16}/>{saving ? "Saving…" : edit ? "Save changes" : "Create opportunity"}</button></div></div>
    </form>
  </main>;
}
