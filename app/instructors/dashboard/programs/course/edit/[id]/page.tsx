"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, BookOpen, CheckCircle2, CircleAlert, Clock3, FileText, ImagePlus, Layers3, Save, Share2, Trash2, UploadCloud } from "lucide-react";

const API = process.env.NEXT_PUBLIC_APP_URL;
type Draft = {
  title: string;
  description: string;
  category: string;
  level: string;
  duration: string;
  price: string;
  learning_outcomes: string[];
  prerequisites: string;
  certificate_delivery: "automatic" | "manual";
  status: string;
  thumbnail_url?: string;
  materials: { material_id: string; title: string; original_name: string; size_bytes: number; download_url?: string }[];
  sections: { section_id: string; title: string; position: number; lessons: { lesson_id: string; title: string; position: number; video?: { video_id: string; original_name: string; scan_status: string; duration_seconds: number | null; thumbnail_url: string } }[] }[];
};
const CATEGORIES = ["Web Development", "Mobile Development", "Data Science", "AI & Machine Learning", "Cloud Computing", "DevOps", "Cybersecurity", "UI/UX Design", "Digital Marketing", "Business & Entrepreneurship", "Personal Development"];
const PRICES = [0, 299, 499, 799, 999, 1199, 1499, 1999, 2499, 2999, 3999, 4999, 5999, 6999, 7999, 8999, 9999];
function headers(json = false): HeadersInit {
  const token = localStorage.getItem("mentorToken");
  if (!token) throw new Error("Instructor session expired.");
  return {
    Authorization: `Bearer ${token}`,
    ...(json ? { "Content-Type": "application/json" } : {}),
  };
}
async function dataOf(response: Response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const values = Object.values(data || {}).flatMap(value => Array.isArray(value) ? value : [value]).filter(value => typeof value === "string");
    throw new Error(data.detail || data.message || values.join(" ") || `Request failed (${response.status}).`);
  }
  return data;
}

async function makeVideoThumbnail(file: File): Promise<File | null> {
  const source = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = source;
  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => {
        if (!Number.isFinite(video.duration) || video.duration <= 0) return reject(new Error("Video duration is unavailable."));
        video.currentTime = Math.min(Math.max(video.duration * 0.12, 0.2), Math.max(0.1, video.duration - 0.1));
      };
      video.onseeked = () => resolve();
      video.onerror = () => reject(new Error("The browser could not read a frame from this video."));
    });
    const canvas = document.createElement("canvas");
    canvas.width = 640; canvas.height = 360;
    const context = canvas.getContext("2d");
    if (!context || !video.videoWidth || !video.videoHeight) return null;
    const targetRatio = 16 / 9;
    const sourceRatio = video.videoWidth / video.videoHeight;
    let cropX = 0; let cropY = 0; let cropWidth = video.videoWidth; let cropHeight = video.videoHeight;
    if (sourceRatio > targetRatio) { cropWidth = video.videoHeight * targetRatio; cropX = (video.videoWidth - cropWidth) / 2; }
    else { cropHeight = video.videoWidth / targetRatio; cropY = (video.videoHeight - cropHeight) / 2; }
    context.drawImage(video, cropX, cropY, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", 0.88));
    return blob ? new File([blob], `${file.name.replace(/\.[^.]+$/, "")}-thumbnail.jpg`, { type: "image/jpeg" }) : null;
  } catch {
    return null;
  } finally {
    video.pause(); video.removeAttribute("src"); video.load(); URL.revokeObjectURL(source);
  }
}

export default function EditInstructorCoursePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [course, setCourse] = useState<Draft | null>(null);
  const [learning, setLearning] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [moduleTitle, setModuleTitle] = useState("");
  const [addingModule, setAddingModule] = useState(false);
  const [editingModule, setEditingModule] = useState<string | null>(null);
  const [moduleDraft, setModuleDraft] = useState({ title: "", position: "0" });
  const [savingModule, setSavingModule] = useState(false);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState("");
  const [videoUpload, setVideoUpload] = useState<string | null>(null);
  const [videoThumbnailUpload, setVideoThumbnailUpload] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<{ label: string; percent: number; error?: string } | null>(null);
  const [editingLesson, setEditingLesson] = useState<string | null>(null);
  const [lessonTitleDraft, setLessonTitleDraft] = useState("");
  const [lessonModuleDraft, setLessonModuleDraft] = useState("");
  const [lessonMoveTargets, setLessonMoveTargets] = useState<Record<string, string>>({});
  const [newLessonTitles, setNewLessonTitles] = useState<Record<string, string>>({});
  const [savingLesson, setSavingLesson] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<string | null>(null);
  const [materialTitleDraft, setMaterialTitleDraft] = useState("");
  const [savingMaterial, setSavingMaterial] = useState(false);
  const [materialFiles, setMaterialFiles] = useState<File[]>([]);
  const [shareCopied, setShareCopied] = useState(false);
  const load = useCallback(async () => {
    try {
      setLoading(true);
      const result = await dataOf(
        await fetch(`${API}/api/instructors/courses/${params.id}/`, {
          headers: headers(),
          cache: "no-store",
        }),
      );
      setCourse({ ...result, price: String(Number(result.price) || 0), materials: result.materials || [] });
      setLearning((result.learning_outcomes || []).join("\n"));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [params.id]);
  const uploadForm = (url: string, form: FormData, label: string) => new Promise<any>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    const token = localStorage.getItem("mentorToken");
    if (!token) { reject(new Error("Instructor session expired.")); return; }
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.upload.onprogress = event => {
      if (event.lengthComputable) setUploadProgress({ label, percent: Math.round(event.loaded / event.total * 100) });
    };
    xhr.onerror = () => reject(new Error("Network error while uploading. Check your connection and try again."));
    xhr.onabort = () => reject(new Error("Upload was canceled."));
    xhr.onload = () => {
      let data: any = {};
      try { data = JSON.parse(xhr.responseText || "{}"); } catch { /* keep a useful fallback below */ }
      if (xhr.status < 200 || xhr.status >= 300) reject(new Error(data.detail || data.message || `Upload failed (${xhr.status}).`));
      else resolve(data);
    };
    setUploadProgress({ label, percent: 0 });
    xhr.send(form);
  });
  const updateLessonTitle = async (event: FormEvent, lessonId: string) => {
    event.preventDefault();
    if (!lessonTitleDraft.trim()) return;
    setSavingLesson(true); setError("");
    try {
      await dataOf(await fetch(`${API}/api/instructors/courses/lessons/${lessonId}/`, {
        method: "PATCH", headers: headers(true), body: JSON.stringify({ title: lessonTitleDraft.trim(), ...(lessonModuleDraft ? { module_id: lessonModuleDraft } : {}) }),
      }));
      setEditingLesson(null); await load(); toast.success("Lesson changes saved. If the course was published, submit it again for review.");
    } catch (err: any) { setError(err.message || "Could not update lesson title."); }
    finally { setSavingLesson(false); }
  };
  const moveLesson = async (lessonId: string) => {
    const destination = lessonMoveTargets[lessonId];
    if (!destination) { setError("Choose the module to move this lesson into."); return; }
    setError("");
    try {
      await dataOf(await fetch(`${API}/api/instructors/courses/lessons/${lessonId}/`, {
        method: "PATCH", headers: headers(true), body: JSON.stringify({ module_id: destination }),
      }));
      await load(); toast.success("Lesson and its video moved to the selected module.");
    } catch (err: any) { setError(err.message || "Could not move this lesson."); }
  };
  const removeModule = async (sectionId: string, title: string, lessonCount: number) => {
    const contentNote = lessonCount ? ` It will permanently delete its ${lessonCount} lesson(s), uploaded videos, thumbnails, and learner progress.` : "";
    if (!window.confirm(`Remove module “${title}”?${contentNote}`)) return;
    setError("");
    try {
      await dataOf(await fetch(`${API}/api/instructors/courses/modules/${sectionId}/`, { method: "DELETE", headers: headers() }));
      await load(); toast.success("Module removed. Submit the course again for review.");
    } catch (err: any) { setError(err.message || "Could not remove the module."); }
  };
  const removeLesson = async (lessonId: string) => {
    if (!window.confirm("Remove this lesson and its uploaded video from the course?")) return;
    setError("");
    try {
      await dataOf(await fetch(`${API}/api/instructors/courses/lessons/${lessonId}/`, { method: "DELETE", headers: headers() }));
      await load(); toast.success("Lesson removed.");
    } catch (err: any) { setError(err.message || "Could not remove lesson."); }
  };
  const updateMaterialTitle = async (materialId: string) => {
    if (!materialTitleDraft.trim()) return;
    setSavingMaterial(true); setError("");
    try {
      await dataOf(await fetch(`${API}/api/instructors/courses/${params.id}/materials/${materialId}/`, {
        method: "PATCH", headers: headers(true), body: JSON.stringify({ title: materialTitleDraft.trim() }),
      }));
      setEditingMaterial(null); await load(); toast.success("Resource title updated.");
    } catch (err: any) { setError(err.message || "Could not update resource title."); }
    finally { setSavingMaterial(false); }
  };
  const uploadVideoThumbnail = async (videoId: string, file: File) => {
    if (!(["image/jpeg", "image/png", "image/webp"].includes(file.type)) || file.size > 5 * 1024 * 1024) {
      toast.error("Choose a JPG, PNG, or WebP thumbnail up to 5 MB."); return;
    }
    const form = new FormData(); form.append("thumbnail", file);
    setVideoThumbnailUpload(videoId); setError("");
    try {
      await uploadForm(`${API}/api/instructors/courses/videos/${videoId}/thumbnail/`, form, "Uploading lesson thumbnail");
      await load(); toast.success("Lesson thumbnail updated. Submit the course again for review.");
    } catch (err: any) { setError(err.message || "Could not update the lesson thumbnail."); }
    finally { setVideoThumbnailUpload(null); setUploadProgress(null); }
  };
  useEffect(() => {
    void load();
  }, [load]);
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!course) return;
    setSaving(true);
    setError("");
    setUploadProgress({ label: "Saving course details", percent: 5 });
    try {
      const payload = {
        ...course,
        learning_outcomes: learning
          .split("\n")
          .map((value) => value.trim())
          .filter(Boolean),
      };
      await dataOf(
        await fetch(`${API}/api/instructors/courses/${params.id}/`, {
          method: "PATCH",
          headers: headers(true),
          body: JSON.stringify(payload),
        }),
      );
      setUploadProgress({ label: "Course details saved", percent: 20 });
      if (thumbnailFile) {
        const form = new FormData();
        form.append("thumbnail", thumbnailFile);
        await uploadForm(`${API}/api/instructors/courses/${params.id}/thumbnail/`, form, "Uploading course thumbnail");
        setThumbnailFile(null);
        setThumbnailPreview("");
      }
      for (const [index, file] of materialFiles.entries()) {
        const form = new FormData(); form.append("file", file); form.append("title", file.name.replace(/\.[^.]+$/, ""));
        await uploadForm(`${API}/api/instructors/courses/${params.id}/materials/`, form, `Uploading resource ${index + 1} of ${materialFiles.length}: ${file.name}`);
        setMaterialFiles(current => current.filter(item => item !== file));
      }
      setUploadProgress({ label: "Submitting for moderation and review", percent: 100 });
      await dataOf(
        await fetch(`${API}/api/instructors/courses/${params.id}/submit/`, {
          method: "POST",
          headers: headers(),
        }),
      );
      toast.success("Updated course resubmitted for moderation and review.");
      router.push("/instructors/dashboard/programs");
    } catch (err: any) {
      setError(err.message || "Could not update course.");
      await load();
    } finally {
      setSaving(false);
      setUploadProgress(null);
    }
  };
  const addModule = async (event: FormEvent) => {
    event.preventDefault();
    if (!moduleTitle.trim()) return;
    setAddingModule(true);
    setError("");
    try {
      await dataOf(await fetch(`${API}/api/instructors/courses/${params.id}/modules/`, {
        method: "POST", headers: headers(true), body: JSON.stringify({ title: moduleTitle.trim(), position: course?.sections?.length || 0 }),
      }));
      setModuleTitle("");
      await load();
      toast.success("Course module added.");
    } catch (err: any) {
      setError(err.message || "Could not add module.");
    } finally {
      setAddingModule(false);
    }
  };
  const beginModuleEdit = (section: NonNullable<Draft["sections"]>[number], visualIndex: number) => {
    setEditingModule(section.section_id);
    setModuleDraft({ title: section.title, position: String(visualIndex + 1) });
    setError("");
  };
  const updateModule = async (event: FormEvent) => {
    event.preventDefault();
    if (!editingModule || !moduleDraft.title.trim()) return;
    const wasPublished = course?.status === "published";
    setSavingModule(true);
    setError("");
    try {
      await dataOf(await fetch(`${API}/api/instructors/courses/modules/${editingModule}/`, {
        method: "PATCH",
        headers: headers(true),
        body: JSON.stringify({ title: moduleDraft.title.trim(), position: Math.max(0, Number(moduleDraft.position) - 1) }),
      }));
      setEditingModule(null);
      await load();
      toast.success(wasPublished ? "Module updated. Save and resubmit the course for review." : "Module updated.");
    } catch (err: any) {
      setError(err.message || "Could not update module.");
    } finally {
      setSavingModule(false);
    }
  };  const removeResource = async (materialId: string) => {
    try {
      await dataOf(await fetch(`${API}/api/instructors/courses/${params.id}/materials/${materialId}/`, { method: "DELETE", headers: headers() }));
      await load();
      toast.success("Course resource removed. Submit the course again for review.");
    } catch (err: any) { toast.error(err.message || "Could not remove resource."); }
  };
  const uploadLessonVideo = async (sectionId: string, file: File, customTitle: string) => {
    if (!/\.(mp4|mov|avi)$/i.test(file.name)) { toast.error("Choose an MP4, MOV, or AVI video."); return; }
    setVideoUpload(sectionId);
    setUploadProgress({ label: "Reading video details", percent: 0 });
    let createdLessonId: string | null = null;
    let uploadCompleted = false;
    try {
      const metadata = await new Promise<{ duration: number; width: number; height: number }>((resolve, reject) => {
        const video = document.createElement("video"); const url = URL.createObjectURL(file);
        video.preload = "metadata"; video.onloadedmetadata = () => { const result = { duration: Math.round(video.duration), width: video.videoWidth, height: video.videoHeight }; URL.revokeObjectURL(url); resolve(result); };
        video.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Could not read video duration.")); }; video.src = url;
      });
      setUploadProgress({ label: "Choosing an automatic thumbnail from the video", percent: 2 });
      const autoThumbnail = await makeVideoThumbnail(file);
      const currentModule = course?.sections.find(section => section.section_id === sectionId);
      const nextPosition = (currentModule?.lessons.reduce((highest, lesson) => Math.max(highest, lesson.position), -1) ?? -1) + 1;
      const lesson = await dataOf(await fetch(`${API}/api/instructors/courses/sections/${sectionId}/lessons/`, { method: "POST", headers: headers(true), body: JSON.stringify({ title: (customTitle.trim() || file.name.replace(/\.[^.]+$/, "")).slice(0, 180), position: nextPosition }) }));
      createdLessonId = lesson.lesson_id;
      const initiated = await dataOf(await fetch(`${API}/api/instructors/courses/lessons/${lesson.lesson_id}/video/initiate/`, { method: "POST", headers: headers(true), body: JSON.stringify({ file_name: file.name, size_bytes: file.size, duration_seconds: metadata.duration, media_metadata: { width: metadata.width, height: metadata.height } }) }));
      await load();
      const parts: { part_number: number; etag: string }[] = [];
      let uploadedBytes = 0;
      for (let partNumber = 1; partNumber <= initiated.part_count; partNumber++) {
        const part = await dataOf(await fetch(`${API}/api/instructors/courses/videos/${initiated.video_id}/parts/${partNumber}/url/`, { headers: headers() }));
        const chunk = file.slice((partNumber - 1) * initiated.part_size, Math.min(partNumber * initiated.part_size, file.size));
        setUploadProgress({ label: `Uploading ${file.name} · part ${partNumber} of ${initiated.part_count}`, percent: Math.round(uploadedBytes / file.size * 100) });
        const etag = await new Promise<string>((resolve, reject) => { const xhr = new XMLHttpRequest(); xhr.open("PUT", part.url); xhr.upload.onprogress = event => { if (event.lengthComputable) setUploadProgress({ label: `Uploading ${file.name} · part ${partNumber} of ${initiated.part_count}`, percent: Math.min(99, Math.round((uploadedBytes + event.loaded) / file.size * 100)) }); }; xhr.onload = () => { if (xhr.status < 200 || xhr.status >= 300) { reject(new Error(`Video storage rejected part ${partNumber} (${xhr.status}).`)); return; } const value = xhr.getResponseHeader("ETag")?.replaceAll('"', ""); value ? resolve(value) : reject(new Error("Storage did not return an upload tag. Check bucket CORS settings.")); }; xhr.onerror = () => reject(new Error("Network error while uploading video. Check your connection and try again.")); xhr.send(chunk); });
        uploadedBytes += chunk.size;
        parts.push({ part_number: partNumber, etag });
      }
      setUploadProgress({ label: "Finalizing video and starting moderation", percent: 100 });
      await dataOf(await fetch(`${API}/api/instructors/courses/videos/${initiated.video_id}/complete/`, { method: "POST", headers: headers(true), body: JSON.stringify({ parts }) }));
      uploadCompleted = true;
      setNewLessonTitles(current => ({ ...current, [sectionId]: "" }));
      let thumbnailSaved = false;
      if (autoThumbnail) {
        const form = new FormData(); form.append("thumbnail", autoThumbnail);
        try {
          setUploadProgress({ label: "Saving the automatic video thumbnail", percent: 100 });
          await uploadForm(`${API}/api/instructors/courses/videos/${initiated.video_id}/thumbnail/`, form, "Saving the automatic video thumbnail");
          thumbnailSaved = true;
        } catch (thumbnailError: any) {
          setError(thumbnailError.message || "Video uploaded; thumbnail could not be saved. You can add or change it below.");
        }
      }
      await load();
      toast.success(thumbnailSaved ? "Video uploaded with an editable automatic thumbnail; moderation has started." : "Video uploaded; moderation has started. Add a thumbnail below if automatic frame capture was unavailable.");
    } catch (err: any) {
      if (createdLessonId && !uploadCompleted) {
        try { await fetch(`${API}/api/instructors/courses/lessons/${createdLessonId}/`, { method: "DELETE", headers: headers() }); } catch { /* keep the original upload error */ }
      }
      const message = err.message || "Could not upload video.";
      setError(message);
      toast.error(message);
      await load();
    }
    finally { setVideoUpload(null); setUploadProgress(null); }
  };
  const shareCourse = async () => {
    const courseUrl = `${window.location.origin}/course/${encodeURIComponent(params.id)}`;
    const shareData = { title: course?.title || "Course", text: `Share ${course?.title || "this course"} with students.`, url: courseUrl };
    try {
      if (navigator.share) await navigator.share(shareData);
      else await navigator.clipboard.writeText(courseUrl);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2500);
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(courseUrl);
        setShareCopied(true);
        window.setTimeout(() => setShareCopied(false), 2500);
      } catch {
        toast.error("Could not copy the course link. Copy the course address from your browser.");
      }
    }
  };
  if (loading)
    return <p className="p-8 text-sm text-gray-500">Loading course…</p>;
  if (!course)
    return (
      <main className="mx-auto max-w-3xl  border bg-white p-6">
        <p className="text-red-700">{error || "Course not found."}</p>
        <Link
          href="/instructors/dashboard/programs"
          className="mt-4 inline-block text-blue-700"
        >
          Back to courses
        </Link>
      </main>
    );
  const fieldLabelClass = "block text-sm font-semibold text-slate-700";
  const controlClass = "mt-2 w-full  border border-slate-300 bg-white px-3.5 py-3 text-sm font-normal text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100";
  const textareaClass = `${controlClass} min-h-32 resize-y leading-6`;
  const cardClass = " border border-slate-200 bg-white shadow-sm";
  const isReviewLocked = course.status === "in_review" || course.status === "processing";
  const statusStyles: Record<string, string> = {
    published: "border-emerald-200 bg-emerald-50 text-emerald-700",
    in_review: "border-amber-200 bg-amber-50 text-amber-800",
    processing: "border-blue-200 bg-blue-50 text-blue-700",
    draft: "border-slate-200 bg-slate-100 text-slate-700",
  };
  const lessonCount = (course.sections || []).reduce((total, section) => total + (section.lessons?.length || 0), 0);
  const input = (label: string, key: keyof Draft, type = "text") => (
    <label className={fieldLabelClass}>
      {label}
      <input
        type={type}
        required={key !== "duration" && key !== "prerequisites"}
        value={String(course[key] ?? "")}
        onChange={(event) => setCourse(current => current ? { ...current, [key]: event.target.value } : current)}
        className={controlClass}
      />
    </label>
  );
  return (
    <main className="mx-auto max-w-6xl space-y-6 pb-10">
      <header className="space-y-4">
        <Link href="/instructors/dashboard/programs" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-indigo-700">
          <ArrowLeft size={16} /> Back to courses
        </Link>
        <div className="flex flex-col justify-between gap-5  border border-slate-200 bg-gradient-to-br from-white to-indigo-50/50 p-6 shadow-sm sm:flex-row sm:items-center sm:p-8">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">Instructor studio <span className="px-1 text-slate-300">/</span> Course editor</p>
              <span className={`inline-flex items-center gap-1.5  border px-3 py-1 text-xs font-bold capitalize ${statusStyles[course.status] || statusStyles.draft}`}>
                {course.status === "published" ? <CheckCircle2 size={14} /> : course.status === "processing" || course.status === "in_review" ? <Clock3 size={14} /> : <BookOpen size={14} />}
                {course.status.replaceAll("_", " ")}
              </span>
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">Edit your course</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">Manage the course details, curriculum, videos, thumbnails, and learning resources from one place.</p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold text-slate-600">
              <span className=" border border-slate-200 bg-white px-3 py-1.5">{course.sections?.length || 0} modules</span>
              <span className=" border border-slate-200 bg-white px-3 py-1.5">{lessonCount} lessons</span>
              <span className=" border border-slate-200 bg-white px-3 py-1.5">{course.materials?.length || 0} resources</span>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <button type="button" onClick={() => void shareCourse()} disabled={course.status !== "published"} title={course.status !== "published" ? "Publish the course before sharing it with students." : undefined} className="inline-flex items-center justify-center gap-2  border border-indigo-200 bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50">
              <Share2 size={16} /> {shareCopied ? "Link copied" : "Share course"}
            </button>
          </div>
        </div>
        {course.status === "published" && <div className="flex gap-3  border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><CircleAlert className="mt-0.5 shrink-0" size={18}/><p><span className="font-semibold">This course is live.</span> Saving content changes returns it to draft and temporarily removes it from the public catalog until moderation and admin approval are complete.</p></div>}
        {shareCopied && <p role="status" className="text-sm font-medium text-emerald-700">Course link copied to clipboard.</p>}
      </header>

      {uploadProgress && <section aria-live="polite" className={`${cardClass} sticky top-2 z-20 space-y-3 border-indigo-200 p-4 shadow-lg`}>
        <div className="flex items-center justify-between gap-4"><div className="flex min-w-0 items-center gap-3"><span className=" bg-indigo-50 p-2 text-indigo-700"><UploadCloud size={18}/></span><p className="truncate text-sm font-semibold text-slate-800">{uploadProgress.label}</p></div><span className="shrink-0 text-sm font-bold tabular-nums text-indigo-700">{uploadProgress.percent}%</span></div>
        <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={uploadProgress.percent} className="h-2 overflow-hidden  bg-slate-100"><div className="h-full  bg-indigo-600 transition-[width] duration-200" style={{ width: `${uploadProgress.percent}%` }}/></div>
        <p className="text-xs text-slate-500">Keep this page open during the upload. Your saved details are retained if an upload needs to be retried.</p>
      </section>}
      {error && <div role="alert" className="flex items-start gap-3  border border-red-200 bg-red-50 p-4 text-sm text-red-800"><CircleAlert className="mt-0.5 shrink-0" size={18}/><p className="whitespace-pre-wrap">{error}</p></div>}

      <form onSubmit={save} className="space-y-6">
        <section className={`${cardClass} overflow-hidden`}>
          <div className="border-b border-slate-100 px-6 py-5 sm:px-8">
            <div className="flex items-start gap-3"><span className=" bg-indigo-50 p-2.5 text-indigo-700"><BookOpen size={19}/></span><div><h2 className="text-lg font-bold text-slate-950">Course information</h2><p className="mt-1 text-sm text-slate-500">The details students see before enrolling.</p></div></div>
          </div>
          <div className="grid gap-x-6 gap-y-5 p-6 sm:grid-cols-2 sm:p-8">
            {input("Course title", "title")}
            <label className={fieldLabelClass}>Category<select required value={course.category} onChange={event => setCourse({ ...course, category: event.target.value })} className={controlClass}><option value="">Choose a category</option>{CATEGORIES.map(category => <option key={category}>{category}</option>)}</select></label>
            <label className={fieldLabelClass}>Level<select required value={course.level} onChange={event => setCourse({ ...course, level: event.target.value })} className={controlClass}>{["Beginner", "Intermediate", "Advanced"].map(level => <option key={level}>{level}</option>)}</select></label>
            {input("Course duration", "duration")}
            <label className={fieldLabelClass}>Price (INR)<select value={course.price} onChange={event => setCourse({ ...course, price: event.target.value })} className={controlClass}>{PRICES.map(price => <option key={price} value={price}>{price === 0 ? "Free" : `₹${price.toLocaleString("en-IN")}`}</option>)}</select></label>
            <label className={fieldLabelClass}>Certificate delivery<select value={course.certificate_delivery || "manual"} onChange={event => setCourse({ ...course, certificate_delivery: event.target.value as "automatic" | "manual" })} className={controlClass}><option value="automatic">Automatically email after course completion</option><option value="manual">Instructor sends after reviewing completion</option></select><span className="mt-2 block text-xs font-normal leading-5 text-slate-500">Choose when the learner receives the course certificate.</span></label>

            <div className="space-y-4 sm:col-span-2">
              <div><h3 className="text-sm font-semibold text-slate-800">Course cover</h3><p className="mt-1 text-xs leading-5 text-slate-500">Choose a clear 16:9 image. JPG, PNG, or WebP up to 5 MB.</p></div>
              <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(240px,0.8fr)]">
                <div className="aspect-video max-h-[440px] overflow-hidden  border border-slate-200 bg-slate-100">{(thumbnailPreview || course.thumbnail_url) ? <img src={thumbnailPreview || course.thumbnail_url} alt="Course cover preview" className="h-full w-full object-cover"/> : <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-slate-500"><ImagePlus size={26}/><span>No course cover selected</span></div>}</div>
                <div className="flex flex-col justify-center  border border-dashed border-slate-300 bg-slate-50 p-5">
                  <span className="mb-3 w-fit  bg-white p-2.5 text-indigo-700 shadow-sm"><ImagePlus size={20}/></span>
                  <p className="text-sm font-semibold text-slate-900">Update course cover</p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">Pick a new image to preview it here. It uploads when you save the course.</p>
                  <label className="mt-4 inline-flex w-fit cursor-pointer items-center gap-2  bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800"><UploadCloud size={16}/>{thumbnailFile ? "Choose another image" : "Choose image"}<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={event => { const file = event.target.files?.[0]; if (!file) return; if (file.size > 5 * 1024 * 1024) { toast.error("Thumbnail must be 5 MB or smaller."); event.currentTarget.value = ""; return; } setThumbnailFile(file); setThumbnailPreview(URL.createObjectURL(file)); }}/></label>
                  {thumbnailFile && <p className="mt-3 break-all text-xs font-medium text-slate-600">Selected: {thumbnailFile.name}</p>}
                </div>
              </div>
            </div>

            <label className={`${fieldLabelClass} sm:col-span-2`}>Course description<textarea required rows={5} value={course.description} onChange={event => setCourse({ ...course, description: event.target.value })} className={textareaClass} placeholder="Describe what students will learn and who this course is for."/></label>
            <label className={`${fieldLabelClass} sm:col-span-2`}>Learning outcomes <span className="font-normal text-slate-500">(one per line)</span><textarea rows={4} value={learning} onChange={event => setLearning(event.target.value)} className={textareaClass} placeholder={"Build a working project\nUnderstand the core concepts"}/></label>
            <label className={`${fieldLabelClass} sm:col-span-2`}>Prerequisites<textarea rows={3} value={course.prerequisites} onChange={event => setCourse({ ...course, prerequisites: event.target.value })} className={textareaClass} placeholder="Tell students what they should know or have before starting."/></label>

            <div className="space-y-3 sm:col-span-2">
              <div><h3 className="text-sm font-semibold text-slate-800">Course resources</h3><p className="mt-1 text-xs leading-5 text-slate-500">Select PDFs, Office files, TXT, or ZIP files (up to 25 MB each). They upload one at a time when you click “Save and resubmit”; progress appears at the top of this page.</p></div>
              <label className="flex cursor-pointer flex-col items-center justify-center border border-dashed border-slate-300 bg-slate-50 px-5 py-7 text-center transition hover:border-indigo-300 hover:bg-indigo-50/40"><UploadCloud className="text-indigo-600" size={24}/><span className="mt-2 text-sm font-semibold text-slate-800">Select files to upload</span><span className="mt-1 text-xs text-slate-500">PDF, DOC/DOCX, PPT/PPTX, XLS/XLSX, TXT, ZIP</span><input type="file" multiple accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.zip" className="sr-only" onChange={event => { const files = Array.from(event.target.files || []); const allowed = new Set([".pdf", ".doc", ".docx", ".ppt", ".pptx", ".xls", ".xlsx", ".txt", ".zip"]); const invalid = files.find(file => { const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase(); return !allowed.has(extension) || file.size === 0 || file.size > 25 * 1024 * 1024; }); if (invalid) { toast.error(`${invalid.name}: choose a supported file between 1 byte and 25 MB.`); event.currentTarget.value = ""; return; } setMaterialFiles(current => [...current, ...files]); event.currentTarget.value = ""; }}/></label>
              {materialFiles.length > 0 && <ul className="divide-y divide-slate-100  border border-slate-200">{materialFiles.map((file, index) => <li key={`${file.name}-${file.lastModified}-${index}`} className="flex items-center justify-between gap-3 px-4 py-3"><span className="flex min-w-0 items-center gap-3"><FileText size={17} className="shrink-0 text-slate-400"/><span className="min-w-0"><span className="block truncate text-sm font-medium text-slate-800">{file.name}</span><span className="text-xs text-slate-500">{(file.size / (1024 * 1024)).toFixed(1)} MB · Waiting to upload</span></span></span><button type="button" onClick={() => setMaterialFiles(current => current.filter((_, i) => i !== index))} className=" p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600" aria-label={`Remove ${file.name}`}><Trash2 size={16}/></button></li>)}</ul>}
            </div>
          </div>
        </section>

        <div className="sticky bottom-3 z-10 flex flex-col justify-between gap-3  border border-slate-200 bg-white/95 p-4 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:px-6">
          <p className="text-xs leading-5 text-slate-500">Saving submits this course for video moderation and admin review.</p>
          <button disabled={saving || !!videoUpload || course.status === "in_review" || course.status === "processing"} className="inline-flex items-center justify-center gap-2  bg-indigo-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-50">
            <Save size={16}/>{saving ? "Saving and submitting…" : videoUpload ? "Finish video upload first" : course.status === "in_review" || course.status === "processing" ? "Review in progress" : "Save and resubmit"}
          </button>
        </div>
      </form>

      <section className={`${cardClass} overflow-hidden`}>
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 px-6 py-5 sm:flex-row sm:items-center sm:px-8">
          <div className="flex items-start gap-3"><span className=" bg-violet-50 p-2.5 text-violet-700"><Layers3 size={19}/></span><div><h2 className="text-lg font-bold text-slate-950">Course curriculum</h2><p className="mt-1 text-sm text-slate-500">Organize modules, update lessons, and manage video thumbnails.</p></div></div>
          <div className="text-xs font-medium text-slate-500">{course.sections?.length || 0} modules · {lessonCount} lessons</div>
        </div>
        <div className="space-y-4 p-4 sm:p-6">
          {(course.sections || []).map((section, index) => (
            <article key={section.section_id} className="overflow-hidden  border border-slate-200 bg-white">
              <div className="flex flex-col justify-between gap-4 bg-slate-50/80 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
                {editingModule === section.section_id ? (
                  <form onSubmit={updateModule} className="grid flex-1 gap-3 sm:grid-cols-[minmax(0,1fr)_150px_auto_auto]">
                    <label className={fieldLabelClass}>Module name<input autoFocus required maxLength={180} value={moduleDraft.title} onChange={event => setModuleDraft(current => ({ ...current, title: event.target.value }))} className={controlClass}/></label>
                    <label className={fieldLabelClass}>Display order<input type="number" min="1" max={Math.max(1, course.sections.length)} step="1" required value={moduleDraft.position} onChange={event => setModuleDraft(current => ({ ...current, position: event.target.value }))} className={controlClass}/></label>
                    <button type="submit" disabled={savingModule} className="self-end  bg-indigo-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-800 disabled:opacity-50">{savingModule ? "Saving…" : "Save module"}</button>
                    <button type="button" disabled={savingModule} onClick={() => setEditingModule(null)} className="self-end  border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">Cancel</button>
                  </form>
                ) : (
                  <div className="flex min-w-0 items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center  bg-white text-sm font-bold text-indigo-700 shadow-sm ring-1 ring-slate-200">{String(index + 1).padStart(2, "0")}</span><div className="min-w-0"><h3 className="truncate font-semibold text-slate-900">{section.title}</h3><p className="mt-0.5 text-xs text-slate-500">{section.lessons?.length || 0} {(section.lessons?.length || 0) === 1 ? "lesson" : "lessons"}</p></div></div>
                )}
                {editingModule !== section.section_id && <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
                  <button type="button" onClick={() => beginModuleEdit(section, index)} disabled={isReviewLocked} className=" border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700 disabled:opacity-50">Edit / reorder</button>
                  <button type="button" onClick={() => void removeModule(section.section_id, section.title, section.lessons?.length || 0)} disabled={isReviewLocked} className="inline-flex items-center gap-1.5  border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"><Trash2 size={14}/> Remove</button>
                </div>}
              </div>

              <div className="space-y-3 p-3 sm:p-4">
                {(section.lessons || []).map((lesson, lessonIndex) => (
                  <div key={lesson.lesson_id} className=" border border-slate-200 p-4">
                    {editingLesson === lesson.lesson_id ? (
                      <form onSubmit={event => void updateLessonTitle(event, lesson.lesson_id)} className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(200px,0.8fr)_auto_auto]">
                        <label className={fieldLabelClass}>Lesson title<input autoFocus required maxLength={180} value={lessonTitleDraft} onChange={event => setLessonTitleDraft(event.target.value)} className={controlClass}/></label>
                        <label className={fieldLabelClass}>Module<select value={lessonModuleDraft} onChange={event => setLessonModuleDraft(event.target.value)} className={controlClass}><option value={section.section_id}>Keep in {section.title}</option>{(course.sections || []).filter(module => module.section_id !== section.section_id).map(module => <option key={module.section_id} value={module.section_id}>{module.title}</option>)}</select></label>
                        <button type="submit" disabled={savingLesson} className="self-end  bg-indigo-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{savingLesson ? "Saving…" : "Save changes"}</button>
                        <button type="button" disabled={savingLesson} onClick={() => setEditingLesson(null)} className="self-end  border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700">Cancel</button>
                      </form>
                    ) : (
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex min-w-0 items-start gap-3"><span className="mt-0.5 text-xs font-bold tabular-nums text-slate-400">{String(lessonIndex + 1).padStart(2, "0")}</span><div className="min-w-0"><h4 className="font-semibold text-slate-900">{lesson.title}</h4><p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">{lesson.video ? <><span className={` px-2 py-0.5 font-semibold capitalize ${lesson.video.scan_status === "clean" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>{lesson.video.scan_status.replaceAll("_", " ")}</span><span>{lesson.video.duration_seconds ? `${Math.round(lesson.video.duration_seconds / 60)} min` : lesson.video.original_name}</span></> : <span>No video uploaded yet</span>}</p></div></div>
                        <div className="flex shrink-0 gap-2"><button type="button" onClick={() => { setEditingLesson(lesson.lesson_id); setLessonTitleDraft(lesson.title); setLessonModuleDraft(section.section_id); }} disabled={isReviewLocked} className=" border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:text-indigo-700 disabled:opacity-50">Edit lesson</button><button type="button" onClick={() => void removeLesson(lesson.lesson_id)} disabled={isReviewLocked} className=" border border-slate-200 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50">Remove</button></div>
                      </div>
                    )}

                    {lesson.video && <div className="mt-4 flex flex-col gap-4 border-t border-slate-100 pt-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="flex min-w-0 flex-wrap items-center gap-3">
                        {lesson.video.thumbnail_url ? <img src={lesson.video.thumbnail_url} alt={`${lesson.title} thumbnail`} className="h-16 w-28  border border-slate-200 bg-slate-100 object-cover"/> : <div className="flex h-16 w-28 items-center justify-center  border border-dashed border-slate-300 bg-slate-50 text-slate-400"><ImagePlus size={20}/></div>}
                        <label className="inline-flex cursor-pointer items-center gap-2  px-2 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50">{videoThumbnailUpload === lesson.video.video_id ? <><UploadCloud size={14}/> Uploading…</> : <><ImagePlus size={14}/>{lesson.video.thumbnail_url ? "Change thumbnail" : "Add thumbnail"}</>}<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={!!videoUpload || !!videoThumbnailUpload || isReviewLocked} onChange={event => { const file = event.currentTarget.files?.[0]; if (file) void uploadVideoThumbnail(lesson.video!.video_id, file); event.currentTarget.value = ""; }}/></label>
                      </div>
                      <div className="flex flex-wrap items-center gap-2"><label className="text-xs font-medium text-slate-500">Move video to<select aria-label={`Move ${lesson.title} to module`} value={lessonMoveTargets[lesson.lesson_id] || section.section_id} onChange={event => setLessonMoveTargets(current => ({ ...current, [lesson.lesson_id]: event.target.value }))} disabled={isReviewLocked} className="ml-2  border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500"> <option value={section.section_id}>{section.title} (current)</option>{(course.sections || []).filter(module => module.section_id !== section.section_id).map(module => <option key={module.section_id} value={module.section_id}>{module.title}</option>)}</select></label><button type="button" onClick={() => void moveLesson(lesson.lesson_id)} disabled={isReviewLocked || !lessonMoveTargets[lesson.lesson_id] || lessonMoveTargets[lesson.lesson_id] === section.section_id} className=" bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40">Move video</button></div>
                    </div>}
                  </div>
                ))}

                <div className=" border border-dashed border-slate-300 bg-slate-50/70 p-4">
                  <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                    <label className={fieldLabelClass}>New lesson title <span className="font-normal text-slate-400">(optional)</span><input maxLength={180} value={newLessonTitles[section.section_id] || ""} onChange={event => setNewLessonTitles(current => ({ ...current, [section.section_id]: event.target.value }))} placeholder="e.g. Setting up your development environment" disabled={!!videoUpload || isReviewLocked} className={controlClass}/></label>
                    <label className="inline-flex cursor-pointer items-center justify-center gap-2 self-end  bg-indigo-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50">{videoUpload === section.section_id ? <><UploadCloud size={16}/> Uploading video…</> : <><UploadCloud size={16}/> Add video lesson</>}<input type="file" accept="video/mp4,video/quicktime,video/x-msvideo,.mp4,.mov,.avi" className="sr-only" disabled={!!videoUpload || isReviewLocked} onChange={event => { const file = event.target.files?.[0]; if (file) void uploadLessonVideo(section.section_id, file, newLessonTitles[section.section_id] || ""); event.currentTarget.value = ""; }}/></label>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-slate-500">MP4, MOV, or AVI. The course editor picks a frame for the lesson thumbnail automatically when the browser can read the video.</p>
                </div>
              </div>
            </article>
          ))}
          {(!course.sections || course.sections.length === 0) && <div className=" border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center"><Layers3 className="mx-auto text-slate-400" size={28}/><h3 className="mt-3 font-semibold text-slate-800">No modules yet</h3><p className="mt-1 text-sm text-slate-500">Create a module to start organizing your lessons.</p></div>}

          <form onSubmit={addModule} className="grid gap-3  border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-[minmax(0,1fr)_auto]">
            <label className={fieldLabelClass}>New module name<input aria-label="Module title" required maxLength={180} value={moduleTitle} onChange={event => setModuleTitle(event.target.value)} placeholder="e.g. Getting started" className={controlClass}/></label>
            <button type="submit" disabled={addingModule || isReviewLocked} className="inline-flex items-center justify-center gap-2 self-end  border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-indigo-300 hover:text-indigo-700 disabled:opacity-50"><Layers3 size={16}/>{addingModule ? "Adding module…" : "Add module"}</button>
          </form>
        </div>
      </section>

      <section className={`${cardClass} overflow-hidden`}>
        <div className="flex items-start gap-3 border-b border-slate-100 px-6 py-5 sm:px-8"><span className=" bg-sky-50 p-2.5 text-sky-700"><FileText size={19}/></span><div><h2 className="text-lg font-bold text-slate-950">Uploaded resources</h2><p className="mt-1 text-sm text-slate-500">Rename or remove files already attached to this course.</p></div></div>
        <div className="divide-y divide-slate-100 px-4 sm:px-6">
          {(course.materials || []).map(material => <div key={material.material_id} className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
            {editingMaterial === material.material_id ? <div className="flex min-w-0 flex-1 gap-2"><input autoFocus required maxLength={180} aria-label="Resource title" value={materialTitleDraft} onChange={event => setMaterialTitleDraft(event.target.value)} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); void updateMaterialTitle(material.material_id); } }} className="w-full max-w-lg  border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"/><button type="button" disabled={savingMaterial} onClick={() => void updateMaterialTitle(material.material_id)} className=" bg-indigo-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{savingMaterial ? "Saving…" : "Save"}</button><button type="button" disabled={savingMaterial} onClick={() => setEditingMaterial(null)} className=" border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700">Cancel</button></div> : <div className="flex min-w-0 items-center gap-3"><span className=" bg-slate-100 p-2.5 text-slate-500"><FileText size={17}/></span><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{material.title || material.original_name}</p><p className="mt-0.5 text-xs text-slate-500">{material.original_name} · {Math.ceil(material.size_bytes / 1024)} KB</p></div></div>}
            {editingMaterial !== material.material_id && <div className="flex gap-2 sm:shrink-0"><button type="button" onClick={() => { setEditingMaterial(material.material_id); setMaterialTitleDraft(material.title || material.original_name); }} disabled={isReviewLocked} className=" border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:text-indigo-700 disabled:opacity-50">Rename</button><button type="button" onClick={() => void removeResource(material.material_id)} disabled={isReviewLocked} className=" border border-slate-200 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50">Remove</button></div>}
          </div>)}
          {(!course.materials || course.materials.length === 0) && <div className="px-4 py-8 text-center text-sm text-slate-500">No resources have been uploaded yet.</div>}
        </div>
      </section>
    </main>
  );
}



