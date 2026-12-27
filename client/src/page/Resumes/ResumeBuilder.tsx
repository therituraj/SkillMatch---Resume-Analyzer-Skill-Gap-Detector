import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Download, FileCode2, ScanSearch, Sparkles } from "lucide-react";
import { toast } from "react-toastify";
import api, { errorMessage, SLOW } from "@/api/axiosInstance";
import AiAccessNote from "@/components/app/AiAccessNote";
import { card, input, primary, secondary } from "@/components/app/styles";
import { downloadFile } from "@/lib/download";
import { getPath } from "@/lib/paths";
import type { AiReview, JobRole, Resume, Template } from "@/types/types";
import DashboardLayout from "../Dashboard/Dashboard_Layout";
import ResumeForm from "./ResumeForm";

const PdfPreview = lazy(() => import("./PdfPreview"));

const TEMPLATES: Record<Template, string> = {
  classic: "Classic: serif, centered",
  modern: "Modern: sans serif, teal",
  compact: "Compact: fits more on a page",
};

export default function ResumeBuilder() {
  const { resumeId } = useParams<{ resumeId: string }>();
  const url = `/api/v1/resumes/${resumeId}`;
  const navigate = useNavigate();
  const [resume, setResume] = useState<Resume | null>(null);
  const [loadError, setLoadError] = useState("");
  const [saveState, setSaveState] = useState<"saved" | "saving" | "unsaved" | "failed">("saved");
  const [pdf, setPdf] = useState<Blob | null>(null);
  const [pdfError, setPdfError] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [roles, setRoles] = useState<JobRole[]>([]);
  const [role, setRole] = useState("");
  const [review, setReview] = useState<AiReview | null>(null);
  const [busy, setBusy] = useState(false);

  // The newest unsaved version, and a queue so that saves reach the server in order.
  const pending = useRef<Resume | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());

  const save = useCallback(() => {
    const run = queue.current.then(async () => {
      const latest = pending.current;
      if (!latest) return;
      pending.current = null;
      setSaveState("saving");
      try {
        await api.put(url, { title: latest.title.trim() || "Untitled resume", template: latest.template, data: latest.data });
        setSaveState(pending.current ? "unsaved" : "saved");
      } catch (error) {
        pending.current ??= latest;
        setSaveState("failed");
        throw error;
      }
    });
    queue.current = run.catch(() => {});
    return run;
  }, [url]);

  const refreshPdf = useCallback(async () => {
    try {
      const { data } = await api.get<Blob>(`${url}/pdf`, { responseType: "blob", ...SLOW });
      setPdf(data);
      setPdfError("");
    } catch (error) {
      setPdfError(await errorMessage(error, "The PDF could not be built."));
    }
  }, [url]);

  useEffect(() => {
    api.get<Resume>(url).then((r) => { setResume(r.data); refreshPdf(); })
      .catch(async (error) => setLoadError(await errorMessage(error)));
    api.get("/api/roles").then((r) => { setRoles(r.data.roles); setRole(r.data.roles[0]?.name ?? ""); }).catch(() => {});
  }, [url, refreshPdf]);

  // Save and redraw a moment after the last change.
  useEffect(() => {
    if (!pending.current) return;
    const timer = setTimeout(() => {
      save().then(refreshPdf).catch(async (error) => toast.error(await errorMessage(error, "Could not save.")));
    }, 1200);
    return () => clearTimeout(timer);
  }, [resume, save, refreshPdf]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (pending.current) event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      save().catch(() => {}); // leaving for another page of the app
    };
  }, [save]);

  const change = (changes: Partial<Resume>) => {
    if (!resume) return;
    const next = { ...resume, ...changes };
    pending.current = next;
    setSaveState("unsaved");
    setResume(next);
  };

  /** Everything here works on the saved copy, so save first. */
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await save();
      await action();
    } catch (error) {
      toast.error(await errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const suggest = () => run(async () => {
    const { data } = await api.post<AiReview>(`${url}/ai-review`, { job_description: jobDescription }, SLOW);
    setReview(data);
  });

  const analyze = () => run(async () => {
    const { data } = await api.post(`${url}/analyze`, { job_description: jobDescription, role }, SLOW);
    await save();
    navigate(`/results/${data.job_id}`);
  });

  if (!resume) {
    return (
      <DashboardLayout>
        <p className="text-gray-700">{loadError || "Loading..."}</p>
        {loadError && <Link to="/resumes" className="text-teal-700 underline">Back to my resumes</Link>}
      </DashboardLayout>
    );
  }

  const openEdits = review?.edits.filter((edit) => getPath(resume.data, edit.id) === edit.original).length ?? 0;
  const saveLabel = { saved: "Saved", saving: "Saving...", unsaved: "Unsaved changes", failed: "Not saved" }[saveState];

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <Link to="/resumes" aria-label="Back to my resumes" className={secondary}><ArrowLeft className="w-4 h-4" /></Link>
        <input aria-label="Resume name" value={resume.title} maxLength={120} onChange={(e) => change({ title: e.target.value })}
          className={`${input} !w-auto flex-1 min-w-48 font-semibold`} />
        <select aria-label="Template" value={resume.template} onChange={(e) => change({ template: e.target.value as Template })} className={`${input} !w-auto`}>
          {Object.entries(TEMPLATES).map(([name, label]) => <option key={name} value={name}>{label}</option>)}
        </select>
        <span role="status" className={`text-sm ${saveState === "failed" ? "text-red-700 font-semibold" : "text-gray-600"}`}>{saveLabel}</span>
        <button disabled={busy} className={secondary} onClick={() => run(() => downloadFile(`${url}/tex`, `${resume.title}.tex`))}>
          <FileCode2 className="w-4 h-4" /> LaTeX
        </button>
        <button disabled={busy} className={primary} onClick={() => run(() => downloadFile(`${url}/pdf`, `${resume.title}.pdf`))}>
          <Download className="w-4 h-4" /> PDF
        </button>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <div className="space-y-5 min-w-0">
          <section className={`${card} p-5 space-y-3`}>
            <h2 className="font-semibold text-gray-900">Tailor it to a job</h2>
            <textarea aria-label="Job description" rows={4} maxLength={30000} value={jobDescription} onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the job description here" className={input} />
            <div className="flex flex-wrap items-center gap-2">
              <button onClick={suggest} disabled={busy} className={primary}><Sparkles className="w-4 h-4" /> Suggest edits with AI</button>
              <select aria-label="Job role" value={role} onChange={(e) => setRole(e.target.value)} className={`${input} !w-auto`}>
                {roles.map((r) => <option key={r.name} value={r.name}>{r.display_name}</option>)}
              </select>
              <button onClick={analyze} disabled={busy || !jobDescription.trim() || !role} className={secondary}>
                <ScanSearch className="w-4 h-4" /> Score it
              </button>
            </div>
            {busy && <p role="status" className="text-sm text-gray-600">Working...</p>}
            <AiAccessNote />
            {review && (
              <div className="p-3 rounded-lg bg-gray-50 text-sm text-gray-700">
                <p>{review.overview}</p>
                <p className="mt-1 text-xs text-gray-500">
                  {openEdits > 0 ? `Edits to review next to the fields below: ${openEdits}. Replace placeholders like [X%] with real numbers.` : "No edits left to review."}
                </p>
              </div>
            )}
          </section>
          <ResumeForm data={resume.data} onChange={(data) => change({ data })} edits={review?.edits ?? []}
            onResolve={(edit) => setReview((r) => r && { ...r, edits: r.edits.filter((e) => e !== edit) })} />
        </div>

        <div className="lg:sticky lg:top-24 space-y-3 min-w-0">
          {pdfError && <p role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">{pdfError}</p>}
          {!pdf && !pdfError && <p className="text-gray-600">Building your PDF...</p>}
          {pdf && <Suspense fallback={<p className="text-gray-600">Loading the preview...</p>}><PdfPreview pdf={pdf} /></Suspense>}
        </div>
      </div>
    </DashboardLayout>
  );
}
