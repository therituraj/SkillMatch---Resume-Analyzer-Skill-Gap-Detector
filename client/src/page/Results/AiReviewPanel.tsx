import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Copy, FilePlus2, Sparkles } from "lucide-react";
import { toast } from "react-toastify";
import api, { errorMessage, SLOW } from "@/api/axiosInstance";
import AiAccessNote from "@/components/app/AiAccessNote";
import InlineEdit from "@/components/app/InlineEdit";
import { primary, secondary } from "@/components/app/styles";
import { useAuthStore } from "@/store/useAuthStore";
import type { AnalysisReport } from "@/types/types";

/** The resume text with AI edits in place. An edit's id is its line number. */
export default function AiReviewPanel({ report, resumeText }: { report: AnalysisReport; resumeText: string }) {
  const { isAuthenticated } = useAuthStore();
  const navigate = useNavigate();
  const [review, setReview] = useState(report.ai_review);
  const [decisions, setDecisions] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<"review" | "builder" | null>(null);

  const edits = new Map(review?.edits.map((edit) => [edit.id, edit]));
  const lines = resumeText.split("\n");
  const improved = lines.map((line, i) => (decisions[i] ? edits.get(String(i))?.suggested ?? line : line)).join("\n");
  const undecided = review?.edits.filter((edit) => !(edit.id in decisions)) ?? [];

  const runReview = async () => {
    setBusy("review");
    try {
      const { data } = await api.post(`/api/v1/resume-analysis/report/${report.report_id}/ai-review`, null, SLOW);
      setReview(data);
      setDecisions({});
    } catch (error) {
      toast.error(await errorMessage(error));
    } finally {
      setBusy(null);
    }
  };

  const openInBuilder = async () => {
    setBusy("builder");
    try {
      const { data } = await api.post(`/api/v1/resume-analysis/report/${report.report_id}/to-builder`, { text: improved }, SLOW);
      const title = (report.title || "Imported resume").replace(/\.\w+$/, "").slice(0, 120);
      const created = await api.post("/api/v1/resumes", { title, data });
      toast.success("Imported. Check every section before you use it.");
      navigate(`/resumes/${created.data.id}`);
    } catch (error) {
      toast.error(await errorMessage(error));
      setBusy(null);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(improved);
      toast.success("Copied");
    } catch {
      toast.error("Your browser blocked copying.");
    }
  };

  return (
    <section className="bg-white rounded-3xl shadow-lg p-6 lg:p-10 mb-8">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
        <div>
          <h3 className="text-xl font-semibold text-gray-900">AI edits in your resume</h3>
          <p className="text-sm text-gray-500">Rewrites appear on the line they change. Nothing changes until you accept it.</p>
        </div>
        {isAuthenticated && (
          <div className="no-print flex flex-wrap gap-2">
            <button onClick={runReview} disabled={busy !== null} className={primary}>
              <Sparkles className="w-4 h-4" /> {busy === "review" ? "Reading your resume..." : review ? "Suggest again" : "Suggest edits"}
            </button>
            <button onClick={openInBuilder} disabled={busy !== null} className={secondary}>
              <FilePlus2 className="w-4 h-4" /> {busy === "builder" ? "Importing..." : "Open in builder"}
            </button>
            <button onClick={copy} className={secondary}><Copy className="w-4 h-4" /> Copy text</button>
          </div>
        )}
      </div>

      {isAuthenticated ? <AiAccessNote /> : (
        <p className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900">
          <Link to="/signup" className="underline font-semibold">Create a free account</Link> to get AI edits and save your results.
        </p>
      )}

      {review && (
        <div className="mt-4 p-4 rounded-xl bg-gray-50 text-sm text-gray-700">
          <p>{review.overview}</p>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-500">
            <span>{undecided.length} of {review.edits.length} edits to review. Replace placeholders like [X%] with real numbers.</span>
            {undecided.length > 0 && (
              <button className="font-semibold text-teal-700 underline"
                onClick={() => setDecisions({ ...decisions, ...Object.fromEntries(undecided.map((e) => [e.id, true])) })}>
                Accept all
              </button>
            )}
          </div>
        </div>
      )}

      <div className="mt-6 rounded-xl border border-gray-200 p-5 text-sm leading-relaxed text-gray-800 break-words">
        {lines.map((line, i) => {
          const edit = edits.get(String(i));
          if (edit && !(i in decisions)) {
            return <InlineEdit key={i} edit={edit} showOriginal
              onAccept={() => setDecisions({ ...decisions, [i]: true })}
              onReject={() => setDecisions({ ...decisions, [i]: false })} />;
          }
          return decisions[i] && edit
            ? <p key={i} className="bg-emerald-50 text-emerald-900 rounded px-1">{edit.suggested}</p>
            : <p key={i}>{line}</p>;
        })}
      </div>
    </section>
  );
}
