"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck, RefreshCw } from "lucide-react";

type Status = "open" | "reviewing" | "resolved" | "closed" | "dismissed";
type Issue = { id: number; reporter_email: string; category_label: string; subject: string; description: string; page_url: string; status: Status; admin_note: string; created_at: string };
type NotificationReport = { id: number; notification_id: number; notification_title: string; notification_message: string; reporter_email: string; reporter_type: string; reason_label: string; feedback: string; status: Status; admin_note: string; created_at: string };
const API_BASE = (process.env.NEXT_PUBLIC_APP_URL || (process.env.NODE_ENV === "production" ? "https://api.gocyn.com" : "http://localhost:8000")).replace(/\/+$/, "");
const prettyDate = (value: string) => new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

export default function AdminReportsIssuesPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"issues" | "notifications">("issues");
  const [issues, setIssues] = useState<Issue[]>([]);
  const [notificationReports, setNotificationReports] = useState<NotificationReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [openCount, setOpenCount] = useState(0);

  const load = useCallback(async (manual = false) => {
    const token = localStorage.getItem("adminToken");
    if (!token) { router.replace("/admin/login"); return; }
    manual ? setRefreshing(true) : setLoading(true);
    setError("");
    try {
      const headers = { Authorization: `Bearer ${token}`, Accept: "application/json" };
      const [issueResponse, notificationResponse] = await Promise.all([
        fetch(`${API_BASE}/api/admin/issue-reports/?status=all&limit=200`, { headers, cache: "no-store" }),
        fetch(`${API_BASE}/api/admin/notification-reports/?status=all&limit=200`, { headers, cache: "no-store" }),
      ]);
      const [issueData, notificationData] = await Promise.all([issueResponse.json().catch(() => ({})), notificationResponse.json().catch(() => ({}))]);
      if (issueResponse.status === 401 || issueResponse.status === 403 || notificationResponse.status === 401 || notificationResponse.status === 403) { router.replace("/admin/login"); return; }
      if (!issueResponse.ok) throw new Error(issueData.detail || "Could not load issue reports.");
      if (!notificationResponse.ok) throw new Error(notificationData.detail || "Could not load notification reports.");
      setIssues(issueData.results || []);
      setNotificationReports(notificationData.results || []);
      setOpenCount(Number(issueData.open_count || 0) + Number(notificationData.open_count || 0));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load reports.");
    } finally { setLoading(false); setRefreshing(false); }
  }, [router]);

  useEffect(() => { void load(); }, [load]);

  const save = async (kind: "issue" | "notification", id: number, status: Status, admin_note: string) => {
    const token = localStorage.getItem("adminToken");
    if (!token) { router.replace("/admin/login"); return; }
    const path = kind === "issue" ? "issue-reports" : "notification-reports";
    const response = await fetch(`${API_BASE}/api/admin/${path}/${id}/`, { method: "PATCH", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ status, admin_note }) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.detail || "Could not save the review.");
    await load(true);
  };

  const activeCount = tab === "issues" ? issues.filter(item => item.status === "open" || item.status === "reviewing").length : notificationReports.filter(item => item.status === "open" || item.status === "reviewing").length;

  return <main className="mx-auto max-w-7xl space-y-6 pb-10">
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-700">Admin workspace / Trust and support</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Reports &amp; Issues</h1><p className="mt-1 text-sm text-slate-600">Review problems reported by learners and feedback about notifications.</p></div><button onClick={() => void load(true)} disabled={refreshing} className="inline-flex items-center gap-2 border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"><RefreshCw size={15} className={refreshing ? "animate-spin" : ""}/>Refresh</button></header>
    <section className="grid gap-3 sm:grid-cols-3"><article className="border border-slate-200 bg-white p-4"><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Needs review</p><p className="mt-1 text-2xl font-bold tabular-nums text-amber-800">{openCount}</p></article><article className="border border-slate-200 bg-white p-4"><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Platform issues</p><p className="mt-1 text-2xl font-bold tabular-nums text-slate-950">{issues.length}</p></article><article className="border border-slate-200 bg-white p-4"><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Notification reports</p><p className="mt-1 text-2xl font-bold tabular-nums text-slate-950">{notificationReports.length}</p></article></section>
    <section className="overflow-hidden border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3"><div className="flex" role="tablist" aria-label="Report type"><button role="tab" aria-selected={tab === "issues"} onClick={() => setTab("issues")} className={`border-b-2 px-3 py-3 text-sm font-semibold ${tab === "issues" ? "border-indigo-700 text-indigo-800" : "border-transparent text-slate-600"}`}>Issues &amp; feedback <span className="ml-1 text-xs text-slate-500">{issues.length}</span></button><button role="tab" aria-selected={tab === "notifications"} onClick={() => setTab("notifications")} className={`border-b-2 px-3 py-3 text-sm font-semibold ${tab === "notifications" ? "border-indigo-700 text-indigo-800" : "border-transparent text-slate-600"}`}>Notification reports <span className="ml-1 text-xs text-slate-500">{notificationReports.length}</span></button></div><span className="text-xs font-semibold text-slate-500">{activeCount} open or reviewing</span></div>
      {error && <p role="alert" className="m-4 border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {loading ? <p className="p-10 text-center text-sm text-slate-500">Loading reports…</p> : tab === "issues" ? issues.length ? <div className="divide-y divide-slate-200">{issues.map(item => <ReviewCard key={item.id} id={item.id} title={item.subject} by={item.reporter_email} category={item.category_label} description={item.description} context={item.page_url} createdAt={item.created_at} status={item.status} adminNote={item.admin_note} statuses={["open", "reviewing", "resolved", "closed"]} onSave={(status, note) => save("issue", item.id, status, note)}/>)}</div> : <Empty label="No issue reports"/> : notificationReports.length ? <div className="divide-y divide-slate-200">{notificationReports.map(item => <ReviewCard key={item.id} id={item.id} title={item.notification_title || "Notification report"} by={`${item.reporter_type} · ${item.reporter_email || "Account removed"}`} category={item.reason_label} description={`${item.notification_message}\n\nFeedback: ${item.feedback}`} context={`Notification #${item.notification_id}`} createdAt={item.created_at} status={item.status} adminNote={item.admin_note} statuses={["open", "reviewing", "resolved", "dismissed"]} onSave={(status, note) => save("notification", item.id, status, note)}/>)}</div> : <Empty label="No notification reports"/>}
    </section>
  </main>;
}

function Empty({ label }: { label: string }) { return <div className="px-5 py-14 text-center"><CheckCheck className="mx-auto h-8 w-8 text-emerald-600"/><p className="mt-2 font-semibold text-slate-900">{label}</p><p className="mt-1 text-sm text-slate-500">New submissions will appear here.</p></div>; }

function ReviewCard({ id, title, by, category, description, context, createdAt, status: initialStatus, adminNote: initialNote, statuses, onSave }: { id: number; title: string; by: string; category: string; description: string; context: string; createdAt: string; status: Status; adminNote: string; statuses: Status[]; onSave: (status: Status, note: string) => Promise<void> }) {
  const [status, setStatus] = useState<Status>(initialStatus);
  const [note, setNote] = useState(initialNote);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const submit = async () => { setSaving(true); setError(""); try { await onSave(status, note); } catch (saveError) { setError(saveError instanceof Error ? saveError.message : "Could not save review."); } finally { setSaving(false); } };
  return <article className="p-5 sm:p-6"><div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="font-bold text-slate-950">{title}</h2><span className="border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-600">{category}</span></div><p className="mt-1 text-xs text-slate-500">#{id} · {by} · {prettyDate(createdAt)}</p></div><span className={`w-fit border px-2.5 py-1 text-xs font-semibold capitalize ${status === "open" ? "border-amber-200 bg-amber-50 text-amber-800" : status === "reviewing" ? "border-blue-200 bg-blue-50 text-blue-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>{status}</span></div><p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-700">{description}</p><p className="mt-2 text-xs text-slate-500">{context}</p><div className="mt-4 grid gap-3 md:grid-cols-[200px_minmax(0,1fr)_auto] md:items-end"><label className="text-xs font-semibold text-slate-700">Review status<select value={status} onChange={event => setStatus(event.target.value as Status)} className="mt-1.5 block w-full border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal">{statuses.map(value => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}</select></label><label className="text-xs font-semibold text-slate-700">Internal admin note<textarea rows={2} maxLength={2000} value={note} onChange={event => setNote(event.target.value)} placeholder="Resolution summary or next action" className="mt-1.5 block w-full resize-y border border-slate-300 px-3 py-2.5 text-sm font-normal"/></label><button onClick={() => void submit()} disabled={saving} className="bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50">{saving ? "Saving…" : "Save review"}</button></div>{error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}</article>;
}
