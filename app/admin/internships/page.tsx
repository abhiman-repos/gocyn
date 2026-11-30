"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Activity, BellRing, BriefcaseBusiness, ChartNoAxesColumnIncreasing, ExternalLink, FileText, Plus, RefreshCw, Search, Trash2, Users, X } from "lucide-react";
import { APP_API_BASE } from "@/src/lib/apiBases";

type Opportunity = { opportunity_id: string; kind: "internship" | "job"; title: string; company: string; company_website_url?: string; career_interest: string; location: string; workplace_type: string; employment_type: string; status: string; application_count: number; compensation_min?: string | null; compensation_max?: string | null; currency?: string; compensation_period?: string; application_deadline?: string | null; updated_at: string; };
type CareerInterest = { name: string; users: number };
type Applicant = { application_id: string; full_name: string; email: string; phone: string; city: string; education: string; graduation_year: string; skills: string[]; linkedin_url: string; portfolio_url: string; experience_summary: string; cover_letter: string; resume_name: string; resume_size: number; resume_url: string; status: string; admin_note: string; submitted_at: string; };
type Metrics = { overall?: Record<string, number>; monthly?: { month: string; applications: number }[]; by_opportunity?: (Opportunity & { application_count: number })[]; application_statuses?: { status: string; count: number }[] };

const API = APP_API_BASE;
const headers = () => ({ Authorization: `Bearer ${localStorage.getItem("adminToken") || ""}` });
const statusOptions = ["applied", "reviewing", "shortlisted", "interview", "rejected", "accepted"];
const number = (value: unknown) => Number(value || 0).toLocaleString("en-IN");
const dateTime = (value: string) => value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—";
const labelClass = "block text-xs font-bold uppercase tracking-wide text-slate-500";

export default function AdminOpportunitiesPage() {
  const [tab, setTab] = useState<"opportunities" | "analytics">("opportunities");
  const [items, setItems] = useState<Opportunity[]>([]);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [kindFilter, setKindFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [applicationOpportunity, setApplicationOpportunity] = useState<Opportunity | null>(null);
  const [applications, setApplications] = useState<Applicant[]>([]);
  const [applicationLoading, setApplicationLoading] = useState(false);
  const [savingApplication, setSavingApplication] = useState<string | null>(null);
  const [notifyOpportunity, setNotifyOpportunity] = useState<Opportunity | null>(null);
  const [interests, setInterests] = useState<CareerInterest[]>([]);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [recipientCount, setRecipientCount] = useState(0);
  const [notificationTitle, setNotificationTitle] = useState("");
  const [notificationMessage, setNotificationMessage] = useState("");
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const tokenHeaders = headers();
      const [listResponse, metricsResponse] = await Promise.all([
        fetch(`${API}/api/admin/opportunities/`, { headers: tokenHeaders, cache: "no-store" }),
        fetch(`${API}/api/admin/opportunities/analytics/`, { headers: tokenHeaders, cache: "no-store" }),
      ]);
      const [listData, metricsData] = await Promise.all([listResponse.json().catch(() => ({})), metricsResponse.json().catch(() => ({}))]);
      if (!listResponse.ok) throw new Error(listData.detail || "Could not load opportunities.");
      setItems(listData.results || []);
      if (metricsResponse.ok) setMetrics(metricsData);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not load opportunities."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const visibleItems = useMemo(() => items.filter(item => (kindFilter === "all" || item.kind === kindFilter) && (statusFilter === "all" || item.status === statusFilter) && `${item.title} ${item.company} ${item.career_interest} ${item.location}`.toLowerCase().includes(query.trim().toLowerCase())), [items, kindFilter, statusFilter, query]);

  const openApplications = async (item: Opportunity) => {
    setApplicationOpportunity(item); setApplicationLoading(true); setApplications([]);
    try {
      const response = await fetch(`${API}/api/admin/opportunities/${item.opportunity_id}/applications/`, { headers: headers(), cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || "Could not load applications.");
      setApplications(data.results || []);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not load applications."); }
    finally { setApplicationLoading(false); }
  };

  const saveApplication = async (app: Applicant) => {
    if (!applicationOpportunity) return;
    setSavingApplication(app.application_id);
    try {
      const response = await fetch(`${API}/api/admin/opportunities/${applicationOpportunity.opportunity_id}/applications/${app.application_id}/`, { method: "PATCH", headers: { ...headers(), "Content-Type": "application/json" }, body: JSON.stringify({ status: app.status, admin_note: app.admin_note }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || "Could not update this application.");
      setApplications(current => current.map(row => row.application_id === app.application_id ? { ...row, ...data } : row));
      toast.success("Application updated.");
      void load();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not update application."); }
    finally { setSavingApplication(null); }
  };

  const removeOpportunity = async (item: Opportunity) => {
    if (!window.confirm(`Delete ${item.kind} “${item.title}” and its ${item.application_count} application record(s)? This also permanently deletes uploaded resumes.`)) return;
    try {
      const response = await fetch(`${API}/api/admin/opportunities/${item.opportunity_id}/`, { method: "DELETE", headers: headers() });
      if (!response.ok) { const data = await response.json().catch(() => ({})); throw new Error(data.detail || "Could not delete opportunity."); }
      toast.success("Opportunity and its stored application files deleted.");
      void load();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not delete opportunity."); }
  };

  const openNotifications = async (item: Opportunity) => {
    setNotifyOpportunity(item); setSelectedInterests([]); setRecipientCount(0);
    setNotificationTitle(`${item.kind === "job" ? "Job" : "Internship"}: ${item.title}`);
    setNotificationMessage(`${item.company} is accepting applications for ${item.title}. Open the opportunity to review the details and apply.`);
    try {
      const response = await fetch(`${API}/api/admin/opportunities/audience/`, { headers: headers(), cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || "Could not load career interest groups.");
      setInterests(data.interests || []);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not load audience groups."); }
  };

  useEffect(() => {
    if (!notifyOpportunity || !selectedInterests.length) { setRecipientCount(0); return; }
    const controller = new AbortController();
    const queryParams = new URLSearchParams(); selectedInterests.forEach(value => queryParams.append("interest", value));
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`${API}/api/admin/opportunities/audience/?${queryParams}`, { headers: headers(), cache: "no-store", signal: controller.signal });
        const data = await response.json().catch(() => ({}));
        if (response.ok) setRecipientCount(Number(data.recipient_count || 0));
      } catch { /* keep the last preview while the selection changes */ }
    }, 180);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [notifyOpportunity, selectedInterests]);

  const sendNotifications = async () => {
    if (!notifyOpportunity || !selectedInterests.length || !notificationTitle.trim() || !notificationMessage.trim()) return;
    setSending(true);
    try {
      const response = await fetch(`${API}/api/admin/opportunities/${notifyOpportunity.opportunity_id}/notify/`, { method: "POST", headers: { ...headers(), "Content-Type": "application/json" }, body: JSON.stringify({ interests: selectedInterests, title: notificationTitle.trim(), message: notificationMessage.trim() }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || "Could not send notifications.");
      toast.success(`Notification sent to ${number(data.sent)} matching users.`);
      setNotifyOpportunity(null);
      void load();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not send notifications."); }
    finally { setSending(false); }
  };

  const monthly = metrics?.monthly || [];
  const peak = Math.max(1, ...monthly.map(row => row.applications));
  const overall = metrics?.overall || {};

  return <main className="mx-auto max-w-7xl space-y-6 pb-10">
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
      <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-700">Admin workspace / Talent marketplace</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Internships & jobs</h1><p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">Publish opportunities, reach candidates by career interest, and manage every application in one workspace.</p></div>
      <div className="flex flex-wrap gap-2"><button onClick={() => void load()} className="inline-flex items-center gap-2 border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"><RefreshCw size={15}/>Refresh</button><Link href="/admin/internships/add" className="inline-flex items-center gap-2 border border-indigo-700 bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800"><Plus size={16}/>Create internship</Link><Link href="/admin/internships/add?kind=job" className="inline-flex items-center gap-2 border border-indigo-200 bg-white px-4 py-2.5 text-sm font-semibold text-indigo-800 hover:bg-indigo-50"><Plus size={16}/>Create job</Link></div>
    </header>

    <nav className="flex border-b border-slate-200" aria-label="Opportunity sections"><button onClick={() => setTab("opportunities")} className={`inline-flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-semibold ${tab === "opportunities" ? "border-indigo-700 text-indigo-800" : "border-transparent text-slate-500"}`}><BriefcaseBusiness size={17}/>Listings</button><button onClick={() => setTab("analytics")} className={`inline-flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-semibold ${tab === "analytics" ? "border-indigo-700 text-indigo-800" : "border-transparent text-slate-500"}`}><ChartNoAxesColumnIncreasing size={17}/>Analytics</button></nav>

    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5" aria-label="Opportunity analytics overview">
      {[["Active listings", overall.active], ["Internships", overall.internships], ["Jobs", overall.jobs], ["Applications", overall.total], ["Shortlisted / hired", overall.shortlisted]].map(([label, value]) => <article key={String(label)} className="border border-slate-200 bg-white p-4"><p className="text-xs font-bold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold tabular-nums text-slate-950">{number(value)}</p></article>)}
    </section>

    {tab === "analytics" ? <section className="grid gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(320px,1fr)]">
      <article className="border border-slate-200 bg-white p-5"><div className="flex items-start gap-3"><span className="bg-indigo-50 p-2 text-indigo-700"><Activity size={18}/></span><div><h2 className="font-bold text-slate-950">Applications over time</h2><p className="mt-1 text-sm text-slate-500">Monthly submissions across jobs and internships.</p></div></div><div className="mt-6 flex h-60 items-end gap-2 border-b border-l border-slate-200 px-3">{monthly.map(row => <div key={row.month} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"><span className="text-[11px] font-semibold tabular-nums text-slate-700">{row.applications}</span><div title={`${row.month}: ${row.applications} applications`} className="w-full max-w-12 bg-indigo-600" style={{ height: `${Math.max(2, row.applications / peak * 100)}%` }}/><span className="pb-1 text-[10px] text-slate-500">{new Date(`${row.month}-01T00:00:00`).toLocaleDateString("en-IN", { month: "short", year: "2-digit" })}</span></div>)}{!monthly.length && <p className="mb-8 w-full text-center text-sm text-slate-500">Application activity will appear here.</p>}</div></article>
      <article className="border border-slate-200 bg-white"><div className="border-b border-slate-200 p-5"><h2 className="font-bold text-slate-950">Application pipeline</h2><p className="mt-1 text-sm text-slate-500">Current candidate status distribution.</p></div><div className="divide-y divide-slate-100">{(metrics?.application_statuses || []).map(row => { const max = Math.max(1, ...((metrics?.application_statuses || []).map(item => item.count))); return <div key={row.status} className="grid grid-cols-[110px_minmax(0,1fr)_45px] items-center gap-3 px-5 py-3 text-sm"><span className="capitalize text-slate-600">{row.status}</span><div className="h-3 border border-slate-200 bg-slate-50"><div className="h-full bg-indigo-600" style={{ width: `${row.count / max * 100}%` }}/></div><span className="text-right font-semibold tabular-nums">{number(row.count)}</span></div>; })}{!metrics?.application_statuses?.length && <p className="p-6 text-sm text-slate-500">No applications have been submitted yet.</p>}</div></article>
      <article className="border border-slate-200 bg-white xl:col-span-2"><div className="border-b border-slate-200 p-5"><h2 className="font-bold text-slate-950">Performance by opportunity</h2><p className="mt-1 text-sm text-slate-500">Compare applications across each listing.</p></div><div className="divide-y divide-slate-100">{(metrics?.by_opportunity || []).map(row => <div key={row.opportunity_id} className="grid gap-2 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_120px_180px] sm:items-center"><div className="min-w-0"><p className="truncate font-semibold text-slate-900">{row.title}</p><p className="mt-1 text-xs capitalize text-slate-500">{row.kind} · {row.company}</p></div><p className="text-sm text-slate-600">{row.application_count} applications</p><div className="h-2 border border-slate-200 bg-slate-50"><div className="h-full bg-emerald-600" style={{ width: `${Math.min(100, row.application_count / Math.max(1, ...((metrics?.by_opportunity || []).map(item => item.application_count))) * 100)}%` }}/></div></div>)}{!metrics?.by_opportunity?.length && <p className="p-6 text-sm text-slate-500">No listing data available.</p>}</div></article>
    </section> : <section className="overflow-hidden border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-4"><label className="flex min-w-60 flex-1 items-center gap-2 border border-slate-300 px-3 py-2.5"><Search size={16} className="text-slate-400"/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search roles, company, or career interest" className="w-full text-sm outline-none"/></label><select aria-label="Filter opportunity type" value={kindFilter} onChange={event => setKindFilter(event.target.value)} className="border border-slate-300 bg-white px-3 py-2.5 text-sm"><option value="all">All types</option><option value="internship">Internships</option><option value="job">Jobs</option></select><select aria-label="Filter listing status" value={statusFilter} onChange={event => setStatusFilter(event.target.value)} className="border border-slate-300 bg-white px-3 py-2.5 text-sm"><option value="all">All statuses</option><option value="active">Active</option><option value="draft">Draft</option><option value="closed">Closed</option></select></div>
      {loading ? <p className="p-10 text-center text-slate-500">Loading career opportunities…</p> : !visibleItems.length ? <div className="p-12 text-center"><BriefcaseBusiness className="mx-auto text-slate-300" size={28}/><p className="mt-3 font-semibold text-slate-800">No opportunities match these filters</p><p className="mt-1 text-sm text-slate-500">Create a job or internship to get started.</p></div> : <div className="divide-y divide-slate-200">{visibleItems.map(item => <article key={item.opportunity_id} className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(150px,0.8fr)_minmax(130px,0.7fr)_auto] lg:items-center hover:bg-slate-50/60"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="truncate font-semibold text-slate-950">{item.title}</h2><span className="border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-600">{item.kind}</span><span className={`border px-2 py-0.5 text-xs font-semibold capitalize ${item.status === "active" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : item.status === "closed" ? "border-slate-300 bg-slate-100 text-slate-600" : "border-amber-200 bg-amber-50 text-amber-800"}`}>{item.status}</span></div><p className="mt-1 text-sm text-slate-600">{item.company} · {item.location} · {item.workplace_type}</p>{item.company_website_url && <a href={item.company_website_url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline">Official website <ExternalLink size={12}/></a>}<p className="mt-1 text-xs text-slate-500">Career interest: {item.career_interest} · {item.employment_type.replaceAll("_", " ")}</p></div><div className="flex items-center gap-2 text-sm text-slate-700"><Users size={16} className="text-indigo-600"/><strong>{number(item.application_count)}</strong> applications</div><div className="text-xs text-slate-500">{item.application_deadline ? `Closes ${item.application_deadline}` : `Updated ${dateTime(item.updated_at)}`}</div><div className="flex flex-wrap gap-2 lg:justify-end"><button onClick={() => void openApplications(item)} className="inline-flex items-center gap-1.5 border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Users size={14}/>Applicants</button><button onClick={() => void openNotifications(item)} disabled={item.status !== "active"} className="inline-flex items-center gap-1.5 border border-indigo-200 bg-white px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-40"><BellRing size={14}/>Notify</button><Link href={`/admin/internships/edit/${item.opportunity_id}`} className="border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Edit</Link><button aria-label={`Delete ${item.title}`} onClick={() => void removeOpportunity(item)} className="border border-red-200 bg-white px-2.5 py-2 text-red-700 hover:bg-red-50"><Trash2 size={14}/></button></div></article>)}</div>}
    </section>}

    {applicationOpportunity && <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/50 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={`Applicants for ${applicationOpportunity.title}`}><section className="my-4 w-full max-w-5xl border border-slate-200 bg-white shadow-2xl"><header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white p-5"><div><p className="text-xs font-bold uppercase tracking-wide text-indigo-700">Applications / {applicationOpportunity.kind}</p><h2 className="mt-1 text-xl font-bold text-slate-950">{applicationOpportunity.title}</h2><p className="mt-1 text-sm text-slate-500">{applicationOpportunity.company} · {applications.length} candidate{applications.length === 1 ? "" : "s"}</p></div><button onClick={() => setApplicationOpportunity(null)} aria-label="Close applicants" className="border border-slate-300 p-2 text-slate-600 hover:bg-slate-50"><X size={18}/></button></header>{applicationLoading ? <p className="p-10 text-center text-slate-500">Loading applications…</p> : !applications.length ? <div className="p-12 text-center"><Users className="mx-auto text-slate-300" size={28}/><p className="mt-3 font-semibold text-slate-800">No applications yet</p></div> : <div className="divide-y divide-slate-200">{applications.map(app => <article key={app.application_id} className="space-y-4 p-5"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start"><div><h3 className="font-bold text-slate-950">{app.full_name}</h3><p className="mt-1 text-sm text-slate-600">{app.email} · {app.phone}</p><p className="mt-1 text-xs text-slate-500">Applied {dateTime(app.submitted_at)} · {app.city || "Location not provided"}</p></div><div className="flex gap-2"><a href={app.resume_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 border border-indigo-200 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"><FileText size={14}/>Resume</a>{app.linkedin_url && <a href={app.linkedin_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"><ExternalLink size={14}/>LinkedIn</a>}</div></div><div className="grid gap-3 border-y border-slate-100 py-3 text-sm sm:grid-cols-2"><p><span className="font-semibold text-slate-700">Education:</span> {app.education}{app.graduation_year ? ` · Class of ${app.graduation_year}` : ""}</p><p><span className="font-semibold text-slate-700">Skills:</span> {(app.skills || []).join(", ") || "—"}</p>{app.portfolio_url && <p><span className="font-semibold text-slate-700">Portfolio:</span> <a className="text-indigo-700 underline" href={app.portfolio_url} target="_blank" rel="noreferrer">{app.portfolio_url}</a></p>}{app.experience_summary && <p className="sm:col-span-2"><span className="font-semibold text-slate-700">Experience:</span> {app.experience_summary}</p>}{app.cover_letter && <p className="whitespace-pre-wrap sm:col-span-2"><span className="font-semibold text-slate-700">Cover letter:</span> {app.cover_letter}</p>}</div><div className="grid gap-3 sm:grid-cols-[220px_minmax(0,1fr)_auto] sm:items-end"><label className={labelClass}>Application stage<select value={app.status} onChange={event => setApplications(rows => rows.map(row => row.application_id === app.application_id ? { ...row, status: event.target.value } : row))} className="mt-1.5 w-full border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium capitalize">{statusOptions.map(value => <option key={value} value={value}>{value}</option>)}</select></label><label className={labelClass}>Internal admin note<textarea value={app.admin_note || ""} onChange={event => setApplications(rows => rows.map(row => row.application_id === app.application_id ? { ...row, admin_note: event.target.value } : row))} rows={2} className="mt-1.5 w-full border border-slate-300 px-3 py-2.5 text-sm font-normal" placeholder="Interview notes or follow-up details"/></label><button onClick={() => void saveApplication(app)} disabled={savingApplication === app.application_id} className="border border-indigo-700 bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{savingApplication === app.application_id ? "Saving…" : "Save stage"}</button></div></article>)}</div>}</section></div>}

    {notifyOpportunity && <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/50 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label="Targeted opportunity notification"><section className="my-4 w-full max-w-3xl border border-slate-200 bg-white shadow-2xl"><header className="flex items-start justify-between border-b border-slate-200 p-5"><div><p className="text-xs font-bold uppercase tracking-wide text-indigo-700">Targeted career alert</p><h2 className="mt-1 text-xl font-bold text-slate-950">Notify matching candidates</h2><p className="mt-1 text-sm text-slate-500">{notifyOpportunity.title} · {notifyOpportunity.company}</p></div><button onClick={() => setNotifyOpportunity(null)} aria-label="Close notification composer" className="border border-slate-300 p-2 text-slate-600"><X size={18}/></button></header><div className="space-y-5 p-5"><div><div className="flex flex-wrap items-end justify-between gap-2"><div><h3 className="text-sm font-bold text-slate-900">Choose career interests</h3><p className="mt-1 text-xs text-slate-500">Audience groups come from users’ saved profile interests.</p></div><p className="border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm font-bold text-indigo-800">{number(recipientCount)} recipients</p></div><div className="mt-3 grid max-h-56 gap-2 overflow-y-auto border border-slate-200 p-3 sm:grid-cols-2">{interests.map(item => <label key={item.name} className="flex cursor-pointer items-start gap-2 border border-slate-100 p-2.5 hover:bg-slate-50"><input type="checkbox" checked={selectedInterests.includes(item.name)} onChange={event => setSelectedInterests(values => event.target.checked ? [...values, item.name] : values.filter(value => value !== item.name))} className="mt-0.5 accent-indigo-700"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-slate-800">{item.name}</span><span className="text-xs text-slate-500">{number(item.users)} active profiles</span></span></label>)}{!interests.length && <p className="col-span-2 p-4 text-sm text-slate-500">No career interests have been saved on user profiles yet.</p>}</div></div><label className={labelClass}>Notification title<input maxLength={180} value={notificationTitle} onChange={event => setNotificationTitle(event.target.value)} className="mt-1.5 w-full border border-slate-300 px-3 py-2.5 text-sm font-normal"/></label><label className={labelClass}>Message<textarea maxLength={1000} required rows={4} value={notificationMessage} onChange={event => setNotificationMessage(event.target.value)} className="mt-1.5 w-full border border-slate-300 px-3 py-2.5 text-sm font-normal"/><span className="mt-1 block text-right text-xs font-normal text-slate-400">{notificationMessage.length}/1000</span></label><div className="border-l-2 border-indigo-600 bg-indigo-50 p-3 text-xs leading-5 text-indigo-900">Clicking this notification opens the public opportunities page and highlights this listing. Users can review details and apply with their resume.</div></div><footer className="flex flex-col-reverse justify-end gap-2 border-t border-slate-200 bg-slate-50 p-4 sm:flex-row"><button onClick={() => setNotifyOpportunity(null)} className="border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700">Cancel</button><button onClick={() => void sendNotifications()} disabled={sending || !selectedInterests.length || recipientCount === 0 || !notificationTitle.trim() || !notificationMessage.trim()} className="border border-indigo-700 bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40">{sending ? "Sending…" : `Send to ${number(recipientCount)} users`}</button></footer></section></div>}
  </main>;
}
