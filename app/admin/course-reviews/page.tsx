"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-hot-toast";
import {
  Activity,
  Clock3,
  History,
  ListChecks,
  RefreshCw,
  Search,
  ShieldAlert,
} from "lucide-react";

const API = process.env.APP_URL;
type CourseRow = {
  course_id: string;
  title: string;
  description: string;
  category: string;
  level: string;
  price: string;
  status: string;
  instructor_name: string;
  instructor_email: string;
  created_at: string;
  updated_at: string;
  thumbnail_url?: string;
  sections?: {
    section_id: string;
    title: string;
    position: number;
    lessons: {
      lesson_id: string;
      title: string;
      description: string;
      position: number;
      video: Video | null;
    }[];
  }[];
};
type Video = {
  video_id: string;
  original_name: string;
  content_type: string;
  size_bytes: number;
  scan_status: string;
  scan_provider: string;
  scan_error: string;
  duration_seconds: number | null;
  risk_score: number | null;
  findings: {
    timestamp_seconds: number;
    label: string;
    parent_label: string;
    confidence: number;
  }[];
  moderation_model_version: string;
  media_metadata: Record<string, any>;
  scanned_at: string | null;
  playback_url: string;
  thumbnail_url?: string;
};
type CourseDetail = CourseRow & {
  duration: string;
  learning_outcomes: string[];
  prerequisites: string;
  materials: {
    material_id: string;
    title: string;
    original_name: string;
    size_bytes: number;
    download_url: string;
  }[];
  review_note: string;
  reviewed_by_email?: string;
  reviewed_at: string | null;
  sections: {
    section_id: string;
    title: string;
    position: number;
    lessons: {
      lesson_id: string;
      title: string;
      description: string;
      position: number;
      video: Video | null;
    }[];
  }[];
  review_history: any[];
};
type ReviewHistoryRow = {
  event_id: string;
  course_id: string;
  course_title: string;
  thumbnail_url?: string;
  instructor_name: string;
  instructor_email: string;
  from_status: string;
  to_status: string;
  note: string;
  reviewed_by: string;
  created_at: string;
};

function headers(json = false): HeadersInit {
  const token = localStorage.getItem("adminToken");
  if (!token) throw new Error("Admin session expired. Sign in again.");
  return {
    Authorization: `Bearer ${token}`,
    ...(json ? { "Content-Type": "application/json" } : {}),
  };
}
async function jsonResponse(response: Response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(data.detail || data.message || "Request failed.");
  return data;
}
const formatDate = (value?: string | null) =>
  value ? new Date(value).toLocaleString() : "—";
const formatSize = (bytes: number) =>
  bytes < 1024 ** 3
    ? `${(bytes / 1024 ** 2).toFixed(1)} MB`
    : `${(bytes / 1024 ** 3).toFixed(2)} GB`;
const formatDuration = (seconds?: number | null) =>
  seconds == null
    ? "Unknown"
    : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
const formatTimestamp = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
};

export default function CourseReviewPage() {
  const [requestedCourseId, setRequestedCourseId] = useState<string | null>(
    null,
  );
  const [activeView, setActiveView] = useState<"queue" | "history">("queue");
  const [statusFilter, setStatusFilter] = useState("in_review");
  const [searchTerm, setSearchTerm] = useState("");
  const [historyFilter, setHistoryFilter] = useState("all");
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState("risk");
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [historyRows, setHistoryRows] = useState<ReviewHistoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [selected, setSelected] = useState<CourseDetail | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [manualChecks, setManualChecks] = useState({
    visual: false,
    audio: false,
    harmful: false,
    rights: false,
  });
  const manualChecksConfirmed = Object.values(manualChecks).every(Boolean);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const autoOpenedCourseId = useRef<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get("status");
    if (status) setStatusFilter(status);
    setRequestedCourseId(params.get("course_id"));
  }, []);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const data = await jsonResponse(
        await fetch(`${API}/api/admin/courses/?status=${statusFilter}`, {
          headers: headers(),
          cache: "no-store",
        }),
      );
      setCourses(data.results || []);
    } catch (error: any) {
      toast.error(error.message || "Could not load courses.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);
  const loadHistory = useCallback(async () => {
    try {
      setHistoryLoading(true);
      const data = await jsonResponse(
        await fetch(`${API}/api/admin/courses/history/`, {
          headers: headers(),
          cache: "no-store",
        }),
      );
      setHistoryRows(data.results || []);
    } catch (error: any) {
      toast.error(error.message || "Could not load course review history.");
    } finally {
      setHistoryLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    if (activeView === "history") void loadHistory();
  }, [activeView, loadHistory]);

  const openCourse = useCallback(async (row: Pick<CourseRow, "course_id">) => {
    try {
      const data = await jsonResponse(
        await fetch(`${API}/api/admin/courses/${row.course_id}/`, {
          headers: headers(),
          cache: "no-store",
        }),
      );
      setSelected(data);
      setNote(data.review_note || "");
      setManualChecks({
        visual: false,
        audio: false,
        harmful: false,
        rights: false,
      });
    } catch (error: any) {
      toast.error(error.message || "Could not load course details.");
    }
  }, []);

  useEffect(() => {
    if (!requestedCourseId) {
      autoOpenedCourseId.current = null;
      return;
    }
    if (autoOpenedCourseId.current === requestedCourseId) return;
    const row = courses.find(
      (course) => course.course_id === requestedCourseId,
    );
    if (!row) return;
    autoOpenedCourseId.current = requestedCourseId;
    void openCourse(row);
  }, [courses, openCourse, requestedCourseId]);

  const review = async (action: "approve" | "reject" | "suspend") => {
    if (!selected) return;
    try {
      setBusy(true);
      const data = await jsonResponse(
        await fetch(`${API}/api/admin/courses/${selected.course_id}/action/`, {
          method: "POST",
          headers: headers(true),
          body: JSON.stringify({ action, note, manual_checks: manualChecks }),
        }),
      );
      toast.success(
        action === "approve"
          ? "Course published."
          : action === "suspend"
            ? "Course suspended."
            : "Course rejected.",
      );
      setSelected({ ...selected, ...data });
      await load();
    } catch (error: any) {
      toast.error(error.message || "Course review failed.");
    } finally {
      setBusy(false);
    }
  };
  const videos: Video[] =
    selected?.sections.flatMap((section) =>
      section.lessons
        .map((lesson) => lesson.video)
        .filter((video): video is Video => video !== null),
    ) || [];
  const flaggedCount = videos.filter(
    (video) => video?.scan_status === "flagged",
  ).length;
  const needsHumanCount = videos.filter((video) =>
    ["manual_review", "failed"].includes(video?.scan_status || ""),
  ).length;
  const pendingCount = videos.filter((video) =>
    ["queued", "scanning", "uploading"].includes(video?.scan_status || ""),
  ).length;
  const highestRisk = videos.reduce(
    (risk, video) => Math.max(risk, video?.risk_score ?? 0),
    0,
  );
  const getQueueSignals = (course: CourseRow) => {
    const courseVideos = (course.sections || []).flatMap((section) =>
      section.lessons
        .map((lesson) => lesson.video)
        .filter((video): video is Video => Boolean(video)),
    );
    return {
      videoCount: courseVideos.length,
      flagged: courseVideos.filter((video) => video.scan_status === "flagged")
        .length,
      needsHuman: courseVideos.filter((video) =>
        ["manual_review", "failed"].includes(video.scan_status),
      ).length,
      pending: courseVideos.filter((video) =>
        ["queued", "scanning", "uploading"].includes(video.scan_status),
      ).length,
      risk: courseVideos.reduce(
        (maximum, video) => Math.max(maximum, video.risk_score ?? 0),
        0,
      ),
    };
  };
  const queueTotals = courses.reduce(
    (totals, course) => {
      const signals = getQueueSignals(course);
      return {
        courses: totals.courses + 1,
        flagged: totals.flagged + signals.flagged,
        human: totals.human + signals.needsHuman,
        pending: totals.pending + signals.pending,
      };
    },
    { courses: 0, flagged: 0, human: 0, pending: 0 },
  );
  const scanCounts = courses
    .flatMap((course) =>
      (course.sections || []).flatMap((section) =>
        section.lessons
          .map((lesson) => lesson.video)
          .filter((video): video is Video => Boolean(video)),
      ),
    )
    .reduce(
      (totals, video) => {
        const key =
          video.scan_status === "clean"
            ? "clean"
            : video.scan_status === "flagged"
              ? "flagged"
              : ["manual_review", "failed"].includes(video.scan_status)
                ? "manual"
                : "processing";
        return { ...totals, [key]: totals[key as keyof typeof totals] + 1 };
      },
      { clean: 0, flagged: 0, manual: 0, processing: 0 },
    );
  const maxScanCount = Math.max(1, ...Object.values(scanCounts));
  const visibleCourses = courses
    .filter((course) =>
      `${course.title} ${course.instructor_name} ${course.instructor_email} ${course.category}`
        .toLowerCase()
        .includes(searchTerm.trim().toLowerCase()),
    )
    .filter(
      (course) =>
        !flaggedOnly ||
        getQueueSignals(course).flagged > 0 ||
        getQueueSignals(course).needsHuman > 0,
    )
    .sort((left, right) =>
      sortOrder === "newest"
        ? new Date(right.updated_at).getTime() -
          new Date(left.updated_at).getTime()
        : getQueueSignals(right).risk - getQueueSignals(left).risk ||
          getQueueSignals(right).flagged - getQueueSignals(left).flagged,
    );
  const visibleHistory = historyRows
    .filter((row) => historyFilter === "all" || row.to_status === historyFilter)
    .filter((row) =>
      `${row.course_title} ${row.instructor_name} ${row.instructor_email} ${row.reviewed_by} ${row.note}`
        .toLowerCase()
        .includes(searchTerm.trim().toLowerCase()),
    );

  return (
    <main className="mx-auto max-w-7xl space-y-6 pb-10">
      <header className="flex flex-wrap items-end justify-between gap-5 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-700">
            Learning operations
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
            Course review
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
            Review moderation signals, inspect course content, and record
            decisions before publication.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {activeView === "queue" && (
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter courses by status"
              className="border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800"
            >
              <option value="in_review">Awaiting review</option>
              <option value="processing">Processing</option>
              <option value="published">Published</option>
              <option value="rejected">Rejected</option>
              <option value="suspended">Suspended</option>
              <option value="all">All courses</option>
            </select>
          )}
          <button
            onClick={() =>
              activeView === "history" ? void loadHistory() : void load()
            }
            className="inline-flex items-center gap-2 border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>
      </header>

      <nav
        className="flex border-b border-slate-200"
        aria-label="Course review views"
      >
        <button
          type="button"
          onClick={() => {
            setActiveView("queue");
            setSearchTerm("");
          }}
          className={`inline-flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-semibold ${activeView === "queue" ? "border-indigo-700 text-indigo-800" : "border-transparent text-slate-500 hover:text-slate-800"}`}
        >
          <ListChecks size={17} />
          Review queue
          <span className="bg-slate-100 px-2 py-0.5 text-xs tabular-nums">
            {queueTotals.courses}
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveView("history");
            setSearchTerm("");
          }}
          className={`inline-flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-semibold ${activeView === "history" ? "border-indigo-700 text-indigo-800" : "border-transparent text-slate-500 hover:text-slate-800"}`}
        >
          <History size={17} />
          Review history
        </button>
      </nav>

      {activeView === "queue" && (
        <>
          <section
            className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
            aria-label="Course review queue overview"
          >
            <Summary
              label="Courses in this view"
              value={String(queueTotals.courses)}
              tone="neutral"
            />
            <Summary
              label="Flagged videos"
              value={String(queueTotals.flagged)}
              tone={queueTotals.flagged ? "red" : "green"}
            />
            <Summary
              label="Manual review needed"
              value={String(queueTotals.human)}
              tone={queueTotals.human ? "amber" : "green"}
            />
            <Summary
              label="Scans still processing"
              value={String(queueTotals.pending)}
              tone={queueTotals.pending ? "amber" : "green"}
            />
          </section>

          <section
            className="grid gap-4 border border-slate-200 bg-white p-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,1fr)]"
            aria-label="Moderation visualizations"
          >
            <div>
              <div className="flex items-start gap-3">
                <span className="bg-indigo-50 p-2 text-indigo-700">
                  <Activity size={18} />
                </span>
                <div>
                  <h2 className="font-semibold text-slate-900">
                    Automated scan outcomes
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Video moderation results for courses in the selected view.
                  </p>
                </div>
              </div>
              <div className="mt-5 space-y-3">
                {(
                  [
                    ["Clean", scanCounts.clean, "bg-emerald-600"],
                    ["Flagged", scanCounts.flagged, "bg-red-600"],
                    [
                      "Manual review or failed",
                      scanCounts.manual,
                      "bg-amber-500",
                    ],
                    ["Processing", scanCounts.processing, "bg-blue-600"],
                  ] as const
                ).map(([label, value, color]) => (
                  <div
                    key={label}
                    className="grid grid-cols-[155px_minmax(0,1fr)_36px] items-center gap-3 text-xs"
                  >
                    <span className="text-slate-600">{label}</span>
                    <div
                      className="h-3 border border-slate-200 bg-slate-50"
                      role="progressbar"
                      aria-label={`${label} videos`}
                      aria-valuemin={0}
                      aria-valuemax={maxScanCount}
                      aria-valuenow={value}
                    >
                      <div
                        className={`h-full ${color}`}
                        style={{
                          width: `${value ? Math.max(3, (value / maxScanCount) * 100) : 0}%`,
                        }}
                      />
                    </div>
                    <strong className="text-right tabular-nums text-slate-800">
                      {value}
                    </strong>
                  </div>
                ))}
              </div>
            </div>
            <div className="border-t border-slate-200 pt-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
              <div className="flex items-start gap-3">
                <span className="bg-amber-50 p-2 text-amber-800">
                  <ShieldAlert size={18} />
                </span>
                <div>
                  <h2 className="font-semibold text-slate-900">Review focus</h2>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Prioritize high risk, flagged, and unscannable lessons.
                    Automated labels are signals, not final decisions.
                  </p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="border border-red-100 bg-red-50 p-3">
                  <p className="text-xs font-medium text-red-800">
                    Flagged videos
                  </p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-red-900">
                    {queueTotals.flagged}
                  </p>
                </div>
                <div className="border border-amber-100 bg-amber-50 p-3">
                  <p className="text-xs font-medium text-amber-800">
                    Needs human review
                  </p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-amber-900">
                    {queueTotals.human}
                  </p>
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      <section className="overflow-hidden border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-4">
          <label className="flex min-w-64 flex-1 items-center gap-2 border border-slate-300 px-3 py-2.5">
            <Search size={16} className="shrink-0 text-slate-400" />
            <input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder={
                activeView === "queue"
                  ? "Search course, instructor, or category"
                  : "Search course, instructor, reviewer, or notes"
              }
              aria-label="Search courses"
              className="w-full text-sm outline-none placeholder:text-slate-400"
            />
          </label>
          {activeView === "queue" ? (
            <>
              <label className="flex items-center gap-2 px-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={flaggedOnly}
                  onChange={(event) => setFlaggedOnly(event.target.checked)}
                  className="accent-indigo-700"
                />
                Needs attention
              </label>
              <select
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value)}
                aria-label="Sort review queue"
                className="border border-slate-300 bg-white px-3 py-2.5 text-sm"
              >
                <option value="risk">Highest risk first</option>
                <option value="newest">Recently updated</option>
              </select>
            </>
          ) : (
            <select
              value={historyFilter}
              onChange={(event) => setHistoryFilter(event.target.value)}
              aria-label="Filter review outcome"
              className="border border-slate-300 bg-white px-3 py-2.5 text-sm"
            >
              <option value="all">All decisions</option>
              <option value="published">Approved / published</option>
              <option value="rejected">Rejected</option>
              <option value="suspended">Suspended</option>
            </select>
          )}
        </div>
        {activeView === "queue" ? (
          loading ? (
            <p className="p-10 text-center text-slate-500">
              Loading review queue…
            </p>
          ) : !visibleCourses.length ? (
            <p className="p-10 text-center text-slate-500">
              {courses.length
                ? "No courses match these filters."
                : "No courses in this queue."}
            </p>
          ) : (
            <div className="divide-y divide-slate-200">
              {visibleCourses.map((course) => {
                const signals = getQueueSignals(course);
                return (
                  <article
                    key={course.course_id}
                    className="grid gap-4 p-4 transition hover:bg-slate-50/70 sm:p-5 lg:grid-cols-[minmax(0,2fr)_minmax(150px,1fr)_minmax(140px,0.8fr)_minmax(160px,1fr)_auto] lg:items-center"
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      {course.thumbnail_url ? (
                        <img
                          src={course.thumbnail_url}
                          alt=""
                          className="aspect-video w-28 shrink-0 border border-slate-200 object-cover"
                        />
                      ) : (
                        <div className="aspect-video w-28 shrink-0 border border-slate-200 bg-slate-100" />
                      )}
                      <div className="min-w-0">
                        <h3 className="truncate font-semibold text-slate-950">
                          {course.title}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                          {course.description}
                        </p>
                        <p className="mt-2 text-xs text-slate-500">
                          Updated {formatDate(course.updated_at)}
                        </p>
                      </div>
                    </div>
                    <div className="min-w-0 text-sm">
                      <p className="font-medium text-slate-800">
                        {course.instructor_name || "Instructor"}
                      </p>
                      <p className="break-all text-xs text-slate-500">
                        {course.instructor_email}
                      </p>
                    </div>
                    <div className="text-sm">
                      <p className="font-medium text-slate-800">
                        {course.category}
                      </p>
                      <p className="mt-1 text-xs capitalize text-slate-500">
                        {course.level}
                      </p>
                    </div>
                    <div>
                      <div className="flex flex-wrap gap-1.5 text-xs">
                        <span className="border border-slate-200 bg-slate-50 px-2 py-1">
                          {signals.videoCount} videos
                        </span>
                        <span
                          className={`border px-2 py-1 ${signals.flagged ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}
                        >
                          {signals.flagged} flagged
                        </span>
                        {signals.needsHuman > 0 && (
                          <span className="border border-amber-200 bg-amber-50 px-2 py-1 text-amber-900">
                            {signals.needsHuman} manual
                          </span>
                        )}
                        {signals.pending > 0 && (
                          <span className="border border-blue-200 bg-blue-50 px-2 py-1 text-blue-900">
                            {signals.pending} scanning
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex items-center gap-2 text-xs">
                        <span className="text-slate-500">Highest risk</span>
                        <div className="h-2 w-20 border border-slate-200 bg-slate-50">
                          <div
                            className={`h-full ${signals.risk >= 70 ? "bg-red-600" : signals.risk >= 35 ? "bg-amber-500" : "bg-emerald-600"}`}
                            style={{
                              width: `${Math.max(0, Math.min(100, signals.risk))}%`,
                            }}
                          />
                        </div>
                        <span className="font-semibold tabular-nums text-slate-700">
                          {signals.risk}/100
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => void openCourse(course)}
                      className="inline-flex items-center justify-center gap-2 border border-indigo-700 bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800"
                    >
                      <ListChecks size={15} />
                      Review
                    </button>
                  </article>
                );
              })}
            </div>
          )
        ) : historyLoading ? (
          <p className="p-10 text-center text-slate-500">
            Loading decision history…
          </p>
        ) : !visibleHistory.length ? (
          <div className="p-10 text-center">
            <History className="mx-auto text-slate-400" size={28} />
            <p className="mt-3 font-semibold text-slate-800">
              No review history found
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Completed approvals, rejections, and suspensions will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {visibleHistory.map((row) => (
              <article
                key={row.event_id}
                className="grid gap-4 p-4 transition hover:bg-slate-50/70 sm:p-5 lg:grid-cols-[minmax(0,2fr)_minmax(160px,1fr)_minmax(150px,1fr)_auto] lg:items-center"
              >
                <div className="flex min-w-0 items-center gap-4">
                  {row.thumbnail_url ? (
                    <img
                      src={row.thumbnail_url}
                      alt=""
                      className="aspect-video w-28 shrink-0 border border-slate-200 object-cover"
                    />
                  ) : (
                    <div className="aspect-video w-28 shrink-0 border border-slate-200 bg-slate-100" />
                  )}
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold text-slate-950">
                      {row.course_title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      {row.instructor_name || row.instructor_email}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Reviewed {formatDate(row.created_at)} by {row.reviewed_by}
                    </p>
                    {row.note && (
                      <p className="mt-2 line-clamp-2 border-l-2 border-slate-300 pl-2 text-xs text-slate-600">
                        {row.note.split("\n")[0]}
                      </p>
                    )}
                  </div>
                </div>
                <div className="text-sm">
                  <span
                    className={`inline-flex border px-2.5 py-1 font-semibold capitalize ${row.to_status === "published" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : row.to_status === "rejected" ? "border-red-200 bg-red-50 text-red-800" : "border-amber-200 bg-amber-50 text-amber-900"}`}
                  >
                    {row.to_status === "published" ? "Approved" : row.to_status}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Previous state:{" "}
                  <span className="capitalize text-slate-700">
                    {row.from_status.replaceAll("_", " ")}
                  </span>
                </p>
                <button
                  onClick={() => void openCourse({ course_id: row.course_id })}
                  className="inline-flex items-center justify-center gap-2 border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Clock3 size={15} />
                  View course
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Review course"
        >
          <section className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden  bg-white shadow-2xl">
            <header className="flex items-start justify-between border-b p-5">
              <div>
                <h2 className="text-xl font-bold">{selected.title}</h2>
                <p className="mt-1 text-sm text-gray-600">
                  {selected.instructor_name} · {selected.instructor_email} ·{" "}
                  {selected.category} · {selected.level}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  Updated {formatDate(selected.updated_at)} · Status:{" "}
                  {selected.status.replaceAll("_", " ")}
                </p>
              </div>
              <button
                onClick={() => setSelected(null)}
                className=" px-3 py-1 text-gray-500 hover:bg-gray-100"
                aria-label="Close review"
              >
                ✕
              </button>
            </header>
            <div className="space-y-6 overflow-y-auto p-5">
              <section className="grid gap-4  border p-4 sm:grid-cols-2">
                {selected.thumbnail_url && (
                  <div className="sm:col-span-2">
                    <img
                      src={selected.thumbnail_url}
                      alt={`${selected.title} course thumbnail`}
                      className="aspect-video w-full max-w-2xl border bg-gray-100 object-cover"
                    />
                  </div>
                )}
                <div className="sm:col-span-2">
                  <h3 className="font-semibold">Course overview</h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700">
                    {selected.description}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-gray-500">
                    Price
                  </p>
                  <p className="mt-1">₹{selected.price}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-gray-500">
                    Duration
                  </p>
                  <p className="mt-1">{(selected as any).duration || "—"}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-gray-500">
                    Learning outcomes
                  </p>
                  <ul className="mt-1 list-inside list-disc text-sm">
                    {(selected.learning_outcomes || []).map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-gray-500">
                    Prerequisites
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm">
                    {selected.prerequisites || "None specified"}
                  </p>
                </div>
              </section>
              {selected.materials?.length > 0 && (
                <section className="border border-gray-200 bg-white p-4">
                  <h3 className="font-semibold">Course resources</h3>
                  <ul className="mt-2 divide-y">
                    {selected.materials.map((material) => (
                      <li
                        key={material.material_id}
                        className="flex items-center justify-between gap-4 py-2 text-sm"
                      >
                        <span className="min-w-0 truncate">
                          {material.title}{" "}
                          <span className="text-gray-500">
                            · {formatSize(material.size_bytes)}
                          </span>
                        </span>
                        <a
                          href={material.download_url}
                          target="_blank"
                          rel="noreferrer"
                          className="shrink-0 font-semibold text-blue-700 underline"
                        >
                          Review file
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <section
                aria-label="Moderation summary"
                className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
              >
                <Summary
                  label="Video lessons"
                  value={String(videos.length)}
                  tone="neutral"
                />
                <Summary
                  label="Flagged videos"
                  value={String(flaggedCount)}
                  tone={flaggedCount ? "red" : "green"}
                />
                <Summary
                  label="Manual review / failed"
                  value={String(needsHumanCount)}
                  tone={needsHumanCount ? "amber" : "green"}
                />
                <Summary
                  label="Highest adult-content risk"
                  value={`${highestRisk}/100`}
                  tone={
                    highestRisk >= 50
                      ? "red"
                      : highestRisk > 0
                        ? "amber"
                        : "green"
                  }
                />
              </section>
              {pendingCount > 0 && (
                <p
                  role="status"
                  className="border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900"
                >
                  {pendingCount} video{pendingCount === 1 ? " is" : "s are"}{" "}
                  still processing. Review the scan results again when
                  processing finishes.
                </p>
              )}
              <section className="border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
                <h3 className="font-semibold">Human review checklist</h3>
                <p className="mt-1">
                  Automated video moderation reports visual-content labels and
                  timestamps. It does not verify spoken abusive language,
                  copyright ownership, plagiarism, or every form of harmful
                  content. Listen to the audio, inspect the lessons and course
                  materials, and verify rights before approving.
                </p>
              </section>
              <section className="space-y-4">
                <h3 className="text-lg font-semibold">
                  Course content and video review
                </h3>
                {selected.sections.map((section) => (
                  <div key={section.section_id} className="space-y-3">
                    <h4 className=" bg-slate-100 px-3 py-2 font-semibold">
                      {section.title}
                    </h4>
                    {section.lessons.map((lesson) => (
                      <article
                        key={lesson.lesson_id}
                        className="space-y-4  border p-4"
                      >
                        <div>
                          <h5 className="font-semibold">
                            {lesson.position}. {lesson.title}
                          </h5>
                          {lesson.description && (
                            <p className="mt-1 text-sm text-gray-600">
                              {lesson.description}
                            </p>
                          )}
                        </div>
                        {lesson.video ? (
                          <>
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                              <Info
                                label="File"
                                value={lesson.video.original_name}
                              />
                              <Info
                                label="Type / size"
                                value={`${lesson.video.content_type} · ${formatSize(lesson.video.size_bytes)}`}
                              />
                              <Info
                                label="Duration"
                                value={formatDuration(
                                  lesson.video.duration_seconds,
                                )}
                              />
                              <Info
                                label="Resolution / frame rate"
                                value={`${lesson.video.media_metadata?.FrameWidth || "?"}×${lesson.video.media_metadata?.FrameHeight || "?"} · ${lesson.video.media_metadata?.FrameRate || "?"} fps`}
                              />
                              <Info
                                label="Codec / format"
                                value={`${lesson.video.media_metadata?.Codec || "?"} · ${lesson.video.media_metadata?.Format || "?"}`}
                              />
                              <Info
                                label="Moderation state"
                                value={lesson.video.scan_status.replaceAll(
                                  "_",
                                  " ",
                                )}
                              />
                              <Info
                                label="Provider / model"
                                value={`${lesson.video.scan_provider || "—"} · ${lesson.video.moderation_model_version || "—"}`}
                              />
                              <Info
                                label="Adult-content risk score"
                                value={
                                  lesson.video.risk_score == null
                                    ? "Unavailable; manual review required"
                                    : `${lesson.video.risk_score}/100`
                                }
                              />
                              <Info
                                label="Scanned at"
                                value={formatDate(lesson.video.scanned_at)}
                              />
                            </div>
                            {lesson.video.risk_score != null && (
                              <div className="border border-gray-200 bg-white p-3">
                                <div className="mb-2 flex justify-between text-xs font-semibold">
                                  <span>Adult-content risk</span>
                                  <span>{lesson.video.risk_score}/100</span>
                                </div>
                                <div
                                  className="h-3 w-full border border-gray-300 bg-gray-100"
                                  role="meter"
                                  aria-label="Adult-content risk score"
                                  aria-valuemin={0}
                                  aria-valuemax={100}
                                  aria-valuenow={lesson.video.risk_score}
                                >
                                  <div
                                    className={`h-full ${lesson.video.risk_score >= 70 ? "bg-red-600" : lesson.video.risk_score >= 35 ? "bg-amber-500" : "bg-emerald-600"}`}
                                    style={{
                                      width: `${Math.max(0, Math.min(100, lesson.video.risk_score))}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            )}
                            {lesson.video.scan_error && (
                              <p className=" border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                                {lesson.video.scan_error}
                              </p>
                            )}
                            <video
                              controls
                              preload="metadata"
                              controlsList="nodownload"
                              src={lesson.video.playback_url}
                              poster={lesson.video.thumbnail_url}
                              ref={(element) => {
                                videoRefs.current[lesson.video!.video_id] =
                                  element;
                              }}
                              className="aspect-video max-h-[65vh] w-full border bg-black object-contain"
                              aria-label={`Review ${lesson.title}`}
                            />
                            {lesson.video.findings?.length > 0 && (
                              <section
                                className="border border-slate-200 bg-slate-50 p-4"
                                aria-label={`Moderation timeline for ${lesson.title}`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div>
                                    <h6 className="text-sm font-semibold text-slate-900">
                                      Finding timeline
                                    </h6>
                                    <p className="mt-1 text-xs text-slate-500">
                                      Select a marker to jump to that moment in
                                      the video.
                                    </p>
                                  </div>
                                  <span className="text-xs font-medium text-slate-600">
                                    {lesson.video.findings.length} detected
                                    moments
                                  </span>
                                </div>
                                <div className="relative mx-2 mt-5 h-8 border-b-2 border-slate-300">
                                  {lesson.video.findings.map(
                                    (finding, index) => {
                                      const duration =
                                        lesson.video!.duration_seconds || 0;
                                      const position =
                                        duration > 0
                                          ? Math.max(
                                              0,
                                              Math.min(
                                                100,
                                                (finding.timestamp_seconds /
                                                  duration) *
                                                  100,
                                              ),
                                            )
                                          : 0;
                                      return (
                                        <button
                                          key={`${finding.timestamp_seconds}-${finding.label}-marker-${index}`}
                                          type="button"
                                          title={`${formatTimestamp(finding.timestamp_seconds)} · ${finding.label} · ${Number(finding.confidence).toFixed(1)}% confidence`}
                                          onClick={() => {
                                            const player =
                                              videoRefs.current[
                                                lesson.video!.video_id
                                              ];
                                            if (player) {
                                              player.currentTime =
                                                finding.timestamp_seconds;
                                              void player.play();
                                            }
                                          }}
                                          className="absolute bottom-[-3px] z-10 h-5 w-3 -translate-x-1/2 border border-white bg-amber-500 shadow-sm hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                                          style={{ left: `${position}%` }}
                                          aria-label={`Play finding at ${formatTimestamp(finding.timestamp_seconds)}: ${finding.label}`}
                                        />
                                      );
                                    },
                                  )}
                                </div>
                                <div className="mt-2 flex justify-between text-[11px] tabular-nums text-slate-500">
                                  <span>00:00</span>
                                  <span>
                                    {formatDuration(
                                      lesson.video.duration_seconds,
                                    )}
                                  </span>
                                </div>
                                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
                                  {lesson.video.findings
                                    .slice(0, 8)
                                    .map((finding, index) => (
                                      <button
                                        key={`${finding.timestamp_seconds}-${finding.label}-${index}`}
                                        type="button"
                                        onClick={() => {
                                          const player =
                                            videoRefs.current[
                                              lesson.video!.video_id
                                            ];
                                          if (player) {
                                            player.currentTime =
                                              finding.timestamp_seconds;
                                            void player.play();
                                          }
                                        }}
                                        className="inline-flex items-center gap-1.5 text-xs text-indigo-800 underline underline-offset-2"
                                      >
                                        <span className="h-2 w-2 bg-amber-500" />
                                        {formatTimestamp(
                                          finding.timestamp_seconds,
                                        )}{" "}
                                        · {finding.label}
                                      </button>
                                    ))}
                                </div>
                              </section>
                            )}
                            {lesson.video.findings?.length ? (
                              <div className="overflow-x-auto  border">
                                <table className="w-full text-left text-sm">
                                  <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                    <tr>
                                      <th className="px-3 py-2">
                                        Time in video
                                      </th>
                                      <th className="px-3 py-2">Label</th>
                                      <th className="px-3 py-2">Category</th>
                                      <th className="px-3 py-2">Confidence</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y">
                                    {lesson.video.findings.map(
                                      (finding, index) => (
                                        <tr
                                          key={`${finding.timestamp_seconds}-${finding.label}-${index}`}
                                        >
                                          <td className="px-3 py-2 tabular-nums">
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const player =
                                                  videoRefs.current[
                                                    lesson.video!.video_id
                                                  ];
                                                if (player) {
                                                  player.currentTime =
                                                    finding.timestamp_seconds;
                                                  void player.play();
                                                }
                                              }}
                                              className="font-medium text-blue-700 underline underline-offset-2"
                                            >
                                              {formatTimestamp(
                                                finding.timestamp_seconds,
                                              )}
                                            </button>
                                          </td>
                                          <td className="px-3 py-2">
                                            {finding.label}
                                          </td>
                                          <td className="px-3 py-2">
                                            {finding.parent_label || "—"}
                                          </td>
                                          <td className="px-3 py-2">
                                            {Number(finding.confidence).toFixed(
                                              1,
                                            )}
                                            %
                                          </td>
                                        </tr>
                                      ),
                                    )}
                                  </tbody>
                                </table>
                              </div>
                            ) : (
                              <p className="text-sm text-gray-500">
                                No automated moderation findings. A clean result
                                does not replace the admin’s course review.
                              </p>
                            )}
                          </>
                        ) : (
                          <p className=" bg-amber-50 p-3 text-sm text-amber-900">
                            No video is attached to this lesson.
                          </p>
                        )}
                      </article>
                    ))}
                  </div>
                ))}
              </section>
              {selected.review_history?.length > 0 && (
                <section>
                  <h3 className="font-semibold">Review history</h3>
                  <div className="mt-2 space-y-2">
                    {selected.review_history.map((event, index) => (
                      <div key={index} className=" bg-gray-50 p-3 text-sm">
                        <span className="capitalize">
                          {event.from_status.replaceAll("_", " ")} →{" "}
                          {event.to_status.replaceAll("_", " ")}
                        </span>
                        <span className="text-gray-500">
                          {" "}
                          · {event.actor_email} · {formatDate(event.created_at)}
                        </span>
                        {event.note && (
                          <p className="mt-1 text-gray-700">{event.note}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}
              <label className="block text-sm font-semibold">
                Admin review note
                <textarea
                  rows={3}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  className="mt-1 w-full  border px-3 py-2 font-normal"
                  placeholder="Required when approving flagged or unscannable videos"
                />
              </label>
              <section
                className="space-y-3 border border-gray-300 bg-white p-4"
                aria-label="Required review checklist"
              >
                <h3 className="font-semibold">
                  Complete each review before approval
                </h3>
                {(
                  [
                    [
                      "visual",
                      "I reviewed the visual moderation findings and checked the video for nudity or other prohibited imagery.",
                    ],
                    [
                      "audio",
                      "I listened to the lesson audio and checked for abusive or otherwise prohibited speech.",
                    ],
                    [
                      "harmful",
                      "I reviewed the course and lessons for harmful, dangerous, or misleading content.",
                    ],
                    [
                      "rights",
                      "I verified copyright ownership, licenses, and permission for the submitted material.",
                    ],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex items-start gap-3 text-sm">
                    <input
                      type="checkbox"
                      checked={manualChecks[key]}
                      onChange={(event) =>
                        setManualChecks((current) => ({
                          ...current,
                          [key]: event.target.checked,
                        }))
                      }
                      className="mt-0.5 h-4 w-4 accent-blue-700"
                    />
                    <span>{label}</span>
                  </label>
                ))}
                {!manualChecksConfirmed && (
                  <p className="text-xs text-gray-600">
                    Approval stays disabled until all four checks are complete.
                  </p>
                )}
              </section>
            </div>
            <footer className="flex flex-wrap justify-end gap-2 border-t bg-gray-50 p-4">
              <button
                disabled={busy}
                onClick={() => void review("reject")}
                className=" border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 disabled:opacity-50"
              >
                Reject
              </button>
              {selected.status !== "suspended" && (
                <button
                  disabled={busy}
                  onClick={() => void review("suspend")}
                  className=" border border-amber-300 px-4 py-2 text-sm font-semibold text-amber-800 disabled:opacity-50"
                >
                  Suspend
                </button>
              )}
              <button
                disabled={
                  busy ||
                  selected.status === "processing" ||
                  !manualChecksConfirmed
                }
                onClick={() => void review("approve")}
                className=" bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {busy
                  ? "Saving…"
                  : selected.status === "published"
                    ? "Republish"
                    : "Approve and publish"}
              </button>
            </footer>
          </section>
        </div>
      )}
    </main>
  );
}
function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className=" bg-gray-50 p-3">
      <p className="text-xs font-semibold uppercase text-gray-500">{label}</p>
      <p className="mt-1 break-words text-sm text-gray-900">{value || "—"}</p>
    </div>
  );
}

function Summary({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "neutral" | "red" | "amber" | "green";
}) {
  const colors = {
    neutral: "border-gray-200 bg-white text-gray-900",
    red: "border-red-200 bg-red-50 text-red-900",
    amber: "border-amber-200 bg-amber-50 text-amber-900",
    green: "border-emerald-200 bg-emerald-50 text-emerald-900",
  };
  return (
    <div className={`border p-3 ${colors[tone]}`}>
      <p className="text-xs font-semibold uppercase text-gray-600">{label}</p>
      <p className="mt-1 text-xl font-bold tabular-nums">{value}</p>
    </div>
  );
}
