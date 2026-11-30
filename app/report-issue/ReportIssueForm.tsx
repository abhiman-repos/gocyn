"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { APP_API_BASE } from "@/src/lib/apiBases";
import { ArrowLeft, CheckCircle2, LifeBuoy, Send } from "lucide-react";

const categories = [
  ["account", "Account or profile"], ["course", "Course or program"], ["internship", "Internship"],
  ["job", "Job application"], ["payment", "Payment"], ["technical", "Technical problem"],
  ["safety", "Safety or inappropriate content"], ["other", "Other"],
];

export default function ReportIssueForm() {
  const router = useRouter();
  const [category, setCategory] = useState("technical");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [pageUrl, setPageUrl] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) router.replace("/login?next=%2Freport-issue");
    setPageUrl(`${window.location.pathname}${window.location.search}`.slice(0, 500));
  }, [router]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSending(true);
    setError("");
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        router.replace("/login?next=%2Freport-issue");
        return;
      }
      const response = await fetch(`${APP_API_BASE}/api/notifications/issue-reports/`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ category, subject: subject.trim(), description: description.trim(), page_url: pageUrl }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || "Could not send your report. Please try again.");
      setSubmitted(true);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not send your report. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return <main className="min-h-[calc(100vh-160px)] bg-slate-50 px-5 py-10 sm:py-16">
    <div className="mx-auto max-w-3xl">
      <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-indigo-700"><ArrowLeft size={16}/>Back to Gocyn</Link>
      <section className="mt-5 border border-slate-200 bg-white">
        <header className="border-b border-slate-200 p-6 sm:p-8"><div className="flex items-start gap-4"><span className="grid h-11 w-11 shrink-0 place-items-center bg-indigo-50 text-indigo-700"><LifeBuoy size={21}/></span><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-700">Gocyn support</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Report a problem</h1><p className="mt-2 text-sm leading-6 text-slate-600">Share what happened and our admin team will review it. Please don’t include passwords or payment card details.</p></div></div></header>
        {submitted ? <div role="status" className="p-8 sm:p-10"><CheckCircle2 size={34} className="text-emerald-700"/><h2 className="mt-4 text-xl font-bold text-slate-950">Report received</h2><p className="mt-2 text-sm leading-6 text-slate-600">Your issue is now in the admin Reports &amp; Issues queue. Thank you for helping us improve Gocyn.</p><Link href="/career" className="mt-5 inline-flex items-center gap-2 bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white">Go to Career center</Link></div> : <form onSubmit={submit} className="space-y-5 p-6 sm:p-8">
          <label className="block text-sm font-semibold text-slate-800">Issue category<select required value={category} onChange={event => setCategory(event.target.value)} className="mt-1.5 block w-full border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal">{categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label className="block text-sm font-semibold text-slate-800">Short summary<input required maxLength={180} value={subject} onChange={event => setSubject(event.target.value)} placeholder="Example: I can’t submit my internship application" className="mt-1.5 block w-full border border-slate-300 px-3 py-2.5 text-sm font-normal"/></label>
          <label className="block text-sm font-semibold text-slate-800">What happened?<textarea required minLength={20} maxLength={5000} rows={7} value={description} onChange={event => setDescription(event.target.value)} placeholder="Tell us what you were trying to do, what happened, and any error message you saw." className="mt-1.5 block w-full resize-y border border-slate-300 px-3 py-2.5 text-sm font-normal"/><span className="mt-1 flex justify-between text-xs font-normal text-slate-500"><span>Please include at least 20 characters.</span><span>{description.length}/5000</span></span></label>
          <label className="block text-sm font-semibold text-slate-800">Page where it happened <span className="font-normal text-slate-500">(optional)</span><input maxLength={500} value={pageUrl} onChange={event => setPageUrl(event.target.value)} className="mt-1.5 block w-full border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm font-normal text-slate-600"/></label>
          {error && <p role="alert" className="border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <footer className="flex flex-col-reverse justify-between gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center"><p className="text-xs text-slate-500">Your sign-in email is attached so the support team can follow up.</p><button type="submit" disabled={sending || subject.trim().length === 0 || description.trim().length < 20} className="inline-flex items-center justify-center gap-2 bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-50"><Send size={16}/>{sending ? "Sending report…" : "Send report"}</button></footer>
        </form>}
      </section>
    </div>
  </main>;
}
