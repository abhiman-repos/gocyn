"use client";

import { Suspense } from "react";
import OpportunityForm from "@/src/components/admin/OpportunityForm";

export default function AddOpportunityPage() {
  return <Suspense fallback={<main className="mx-auto max-w-5xl p-8 text-sm text-slate-500">Loading opportunity form…</main>}><OpportunityForm /></Suspense>;
}
