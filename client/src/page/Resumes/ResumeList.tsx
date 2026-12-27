import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Copy, Download, FileText, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import api, { errorMessage } from "@/api/axiosInstance";
import { card, danger, primary, secondary } from "@/components/app/styles";
import { downloadFile } from "@/lib/download";
import { formatDate } from "@/lib/score";
import { useAuthStore } from "@/store/useAuthStore";
import type { Resume, ResumeSummary } from "@/types/types";
import DashboardLayout from "../Dashboard/Dashboard_Layout";

export default function ResumeList() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [resumes, setResumes] = useState<ResumeSummary[] | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get<ResumeSummary[]>("/api/v1/resumes")
      .then((r) => setResumes(r.data))
      .catch(async (error) => {
        toast.error(await errorMessage(error));
        setResumes([]);
      });
  }, []);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      toast.error(await errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const create = () => run(async () => {
    const { data } = await api.post("/api/v1/resumes", {
      title: "Untitled resume",
      data: { full_name: user?.name ?? "", email: user?.email ?? "" },
    });
    navigate(`/resumes/${data.id}`);
  });

  const duplicate = (resume: ResumeSummary) => run(async () => {
    const { data } = await api.get<Resume>(`/api/v1/resumes/${resume.id}`);
    const copy = await api.post<Resume>("/api/v1/resumes", {
      title: `${data.title} (copy)`.slice(0, 120), template: data.template, data: data.data,
    });
    setResumes((list) => [copy.data, ...(list ?? [])]);
  });

  const remove = (resume: ResumeSummary) => {
    if (!window.confirm(`Delete “${resume.title}”? This cannot be undone.`)) return;
    run(async () => {
      await api.delete(`/api/v1/resumes/${resume.id}`);
      setResumes((list) => (list ?? []).filter((r) => r.id !== resume.id));
    });
  };

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900">My resumes</h1>
          <p className="text-gray-600 mt-2">Keep one version for each kind of job. Every PDF is typeset with LaTeX.</p>
        </div>
        <button onClick={create} disabled={busy} className={primary}><Plus className="w-4 h-4" /> New resume</button>
      </div>

      {resumes === null && <p className="text-gray-600">Loading...</p>}
      {resumes?.length === 0 && (
        <div className={`${card} p-12 text-center`}>
          <FileText className="w-12 h-12 mx-auto text-teal-600 mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">No resumes yet</h2>
          <p className="text-gray-600">Start a new one, or open an analysis and choose “Open in builder” to import your resume.</p>
        </div>
      )}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {resumes?.map((resume) => (
          <div key={resume.id} className={`${card} p-5 flex flex-col gap-4`}>
            <Link to={`/resumes/${resume.id}`} className="block group">
              <h2 className="font-semibold text-gray-900 group-hover:text-teal-700 break-words">{resume.title}</h2>
              <p className="text-sm text-gray-500 mt-1">
                <span className="capitalize">{resume.template}</span> template, edited {formatDate(resume.updated_at, true)}
              </p>
            </Link>
            <div className="flex flex-wrap gap-2 mt-auto">
              <Link to={`/resumes/${resume.id}`} className={secondary}><Pencil className="w-4 h-4" /> Edit</Link>
              <button aria-label={`Download ${resume.title}`} title="Download PDF" disabled={busy} className={secondary}
                onClick={() => run(() => downloadFile(`/api/v1/resumes/${resume.id}/pdf`, `${resume.title}.pdf`))}>
                <Download className="w-4 h-4" />
              </button>
              <button aria-label={`Duplicate ${resume.title}`} title="Duplicate" disabled={busy} className={secondary} onClick={() => duplicate(resume)}>
                <Copy className="w-4 h-4" />
              </button>
              <button aria-label={`Delete ${resume.title}`} title="Delete" disabled={busy} className={danger} onClick={() => remove(resume)}>
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
}
