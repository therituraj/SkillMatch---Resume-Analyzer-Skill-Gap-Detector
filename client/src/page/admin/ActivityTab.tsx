import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import api, { errorMessage } from "@/api/axiosInstance";
import { card } from "@/components/app/styles";
import { formatDate } from "@/lib/score";
import Pager from "./Pager";

interface Entry {
  id: string;
  action: string;
  detail: string | null;
  created_at: string;
  user: string | null;
  guest: boolean;
}
const LIMIT = 50;
const LABELS: Record<string, string> = {
  signup: "Signed up", signin: "Signed in", signin_failed: "Failed sign-in", password_changed: "Changed password",
  analysis_submitted: "Analyzed a resume", resume_created: "Created a resume", resume_deleted: "Deleted a resume",
  ai_own_key: "Used AI (own key)", ai_shared_key: "Used AI (shared key)", own_key_saved: "Saved own key", own_key_removed: "Removed own key",
  admin_user_updated: "Admin: updated user", admin_user_deleted: "Admin: deleted user", admin_shared_key_saved: "Admin: saved shared key",
  admin_shared_key_removed: "Admin: removed shared key", admin_model_changed: "Admin: changed model",
};

export default function ActivityTab({ user, onClear }: { user: { id: string; email: string } | null; onClear: () => void }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [total, setTotal] = useState(0);
  const [skip, setSkip] = useState(0);

  useEffect(() => {
    api.get("/api/admin/activity", { params: { user_id: user?.id, skip, limit: LIMIT } })
      .then((r) => { setEntries(r.data.activity); setTotal(r.data.total); })
      .catch(async (error) => toast.error(await errorMessage(error)));
  }, [user, skip]);

  return (
    <div className={card}>
      {user && (
        <p className="p-4 text-sm text-gray-700">
          Only {user.email}. <button onClick={onClear} className="text-teal-700 font-semibold underline">Show everyone</button>
        </p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
            <tr>{["When", "Who", "What", "Details"].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {entries.map((entry) => (
              <tr key={entry.id}>
                <td className="px-4 py-3 whitespace-nowrap">{formatDate(entry.created_at, true)}</td>
                <td className="px-4 py-3">{entry.user ?? (entry.guest ? "Guest" : "Deleted user")}</td>
                <td className="px-4 py-3 whitespace-nowrap">{LABELS[entry.action] ?? entry.action}</td>
                <td className="px-4 py-3 text-gray-600 break-words">{entry.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager skip={skip} limit={LIMIT} total={total} onChange={setSkip} />
    </div>
  );
}
