"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { APP_API_BASE } from "@/src/lib/apiBases";
import {
  ExternalLink,
  Plus,
  Search,
  Trash2,
  UserRound,
  Users,
} from "lucide-react";

type Instructor = {
  _id: string;
  name: string;
  email: string;
  imageUrl?: string;
  bio?: string;
  expertise?: string | string[];
  status?: string;
  company?: string;
  currentRole?: string;
};
const expertiseList = (value?: string | string[]) =>
  Array.isArray(value)
    ? value
    : (value || "")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

export default function InstructorDirectoryPage() {
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`${APP_API_BASE}/api/mentors/list/`, {
        cache: "no-store",
      });
      const data = await response.json().catch(() => []);
      if (!response.ok)
        throw new Error(data.detail || "Could not load instructors.");
      setInstructors(
        Array.isArray(data) ? data : data.instructors || data.mentors || [],
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not load instructors.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(
    () =>
      instructors.filter((item) =>
        `${item.name} ${item.email} ${item.company || ""} ${item.currentRole || ""} ${expertiseList(item.expertise).join(" ")}`
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
      ),
    [instructors, query],
  );

  const remove = async (item: Instructor) => {
    if (
      !window.confirm(
        `Remove instructor profile for ${item.name}? This cannot be undone.`,
      )
    )
      return;
    try {
      const response = await fetch(
        `${APP_API_BASE}/api/delete_mentor/${item._id}/`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.detail || "Could not remove this instructor.");
      }
      setInstructors((rows) => rows.filter((row) => row._id !== item._id));
      toast.success("Instructor profile removed.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not remove instructor.",
      );
    }
  };

  return (
    <main className="mx-auto max-w-7xl space-y-6 pb-10">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-700">
            Admin workspace / People
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
            Instructor directory
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage published instructor profiles and keep their expertise
            information current.
          </p>
        </div>
        <Link
          href="/admin/mentors/add"
          className="inline-flex items-center gap-2 border border-indigo-700 bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800"
        >
          <Plus size={16} />
          Add instructor
        </Link>
      </header>

      <section className="grid gap-3 sm:grid-cols-2">
        <article className="flex items-center gap-3 border border-slate-200 bg-white p-4">
          <span className="bg-indigo-50 p-2 text-indigo-700">
            <Users size={18} />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Published profiles
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-slate-950">
              {instructors.length.toLocaleString("en-IN")}
            </p>
          </div>
        </article>
        <label className="flex items-center gap-2 border border-slate-300 bg-white px-3">
          <Search size={16} className="text-slate-400" />
          <input
            aria-label="Search instructors"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name, email, or expertise"
            className="w-full py-3 text-sm outline-none"
          />
        </label>
      </section>

      <section className="overflow-hidden border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="font-bold text-slate-950">Profiles</h2>
            <p className="mt-1 text-xs text-slate-500">
              {visible.length} instructor{visible.length === 1 ? "" : "s"} shown
            </p>
          </div>
          <button
            onClick={() => void load()}
            className="border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Refresh
          </button>
        </div>
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading instructor profiles…
          </div>
        ) : visible.length === 0 ? (
          <div className="p-12 text-center">
            <UserRound className="mx-auto text-slate-300" size={28} />
            <p className="mt-3 font-semibold text-slate-800">
              {instructors.length
                ? "No instructors match your search"
                : "No instructor profiles yet"}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Add a profile or try another search.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Instructor</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Expertise</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {visible.map((item) => (
                  <tr key={item._id} className="align-top hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden border border-slate-200 bg-slate-100 text-slate-500">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <UserRound size={18} />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-950">
                            {item.name || "Unnamed instructor"}
                          </p>
                          <p className="mt-0.5 max-w-64 truncate text-xs text-slate-500">
                            {item.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {item.currentRole || item.company || "—"}
                    </td>
                    <td className="max-w-72 px-5 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {expertiseList(item.expertise)
                          .slice(0, 4)
                          .map((skill) => (
                            <span
                              key={skill}
                              className="border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600"
                            >
                              {skill}
                            </span>
                          ))}
                        {!expertiseList(item.expertise).length && (
                          <span className="text-slate-400">—</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-semibold capitalize text-emerald-800">
                        {item.status || "Active"}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/admin/mentors/edit/${item._id}`}
                          className="border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Edit profile
                        </Link>
                        <a
                          href={`/instructors/${encodeURIComponent(item._id)}`}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`View ${item.name} public profile`}
                          className="border border-slate-300 bg-white p-2 text-slate-600 hover:bg-slate-50"
                        >
                          <ExternalLink size={15} />
                        </a>
                        <button
                          onClick={() => void remove(item)}
                          aria-label={`Remove ${item.name}`}
                          className="border border-red-200 bg-white p-2 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
