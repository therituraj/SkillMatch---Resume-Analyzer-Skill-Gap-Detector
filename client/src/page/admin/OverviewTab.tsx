import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import api, { errorMessage } from "@/api/axiosInstance";
import { card } from "@/components/app/styles";

export default function OverviewTab() {
  const [stats, setStats] = useState<Record<string, number> | null>(null);

  useEffect(() => {
    api.get("/api/admin/stats").then((r) => setStats(r.data))
      .catch(async (error) => toast.error(await errorMessage(error)));
  }, []);

  if (!stats) return <p className="text-gray-600">Loading...</p>;
  const tiles = [
    ["Users", stats.users, `${stats.new_users_week} new in the last 7 days`],
    ["Analyses", stats.analyses, `${stats.analyses_week} in the last 7 days, ${stats.failed_analyses} failed in total`],
    ["Built resumes", stats.resumes, "Saved in the resume builder"],
    ["AI calls, last 7 days", stats.ai_calls_week, `${stats.shared_ai_calls_week} on the shared key`],
  ] as const;
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {tiles.map(([label, value, note]) => (
        <div key={label} className={`${card} p-5`}>
          <p className="text-sm font-medium text-gray-600">{label}</p>
          <p className="text-3xl font-bold text-gray-900 my-1">{value}</p>
          <p className="text-xs text-gray-500">{note}</p>
        </div>
      ))}
    </div>
  );
}
