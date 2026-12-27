import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import api, { errorMessage } from "@/api/axiosInstance";
import { card, input } from "@/components/app/styles";
import { formatDate } from "@/lib/score";
import { useAuthStore } from "@/store/useAuthStore";
import Pager from "./Pager";

interface AdminUser {
  id: string;
  full_name: string;
  email: string;
  is_superuser: boolean;
  is_active: boolean;
  can_use_shared_key: boolean;
  has_own_key: boolean;
  analyses: number;
  resumes: number;
  created_at: string;
}
type Flag = "can_use_shared_key" | "is_active" | "is_superuser";
const LIMIT = 25;

export default function UsersTab({ onViewActivity }: { onViewActivity: (user: { id: string; email: string }) => void }) {
  const me = useAuthStore((state) => state.user);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [skip, setSkip] = useState(0);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/api/admin/users", { params: { search, skip, limit: LIMIT } });
      setUsers(data.users);
      setTotal(data.total);
    } catch (error) {
      toast.error(await errorMessage(error));
    }
  }, [search, skip]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  const toggle = async (user: AdminUser, flag: Flag) => {
    if (flag === "is_superuser" && !user.is_superuser && !window.confirm(`Make ${user.email} an admin? They will be able to manage every user and the shared key.`)) return;
    try {
      const { data } = await api.patch<AdminUser>(`/api/admin/users/${user.id}`, { [flag]: !user[flag] });
      setUsers((list) => list.map((u) => (u.id === data.id ? data : u)));
    } catch (error) {
      toast.error(await errorMessage(error));
    }
  };

  const remove = async (user: AdminUser) => {
    if (!window.confirm(`Delete ${user.email} with all their analyses and resumes? This cannot be undone.`)) return;
    try {
      await api.delete(`/api/admin/users/${user.id}`);
      load();
    } catch (error) {
      toast.error(await errorMessage(error));
    }
  };

  const checkbox = (user: AdminUser, flag: Flag, label: string) => (
    <input type="checkbox" className="w-4 h-4 accent-teal-600" checked={user[flag]} disabled={user.id === me?.user_id}
      aria-label={`${label}: ${user.email}`} onChange={() => toggle(user, flag)} />
  );

  return (
    <div className={card}>
      <div className="p-4">
        <input type="search" aria-label="Search users" placeholder="Search by name or email" value={search}
          onChange={(e) => { setSearch(e.target.value); setSkip(0); }} className={input} />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-y border-gray-200 text-gray-600">
            <tr>{["User", "Joined", "Analyses", "Resumes", "Own key", "May use shared key", "Active", "Admin", ""].map((h) => (
              <th key={h} className="px-4 py-3 font-semibold">{h}</th>
            ))}</tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.map((user) => (
              <tr key={user.id}>
                <td className="px-4 py-3">
                  <p className="font-medium text-gray-900">{user.full_name}</p>
                  <p className="text-gray-500">{user.email}</p>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">{formatDate(user.created_at)}</td>
                <td className="px-4 py-3">{user.analyses}</td>
                <td className="px-4 py-3">{user.resumes}</td>
                <td className="px-4 py-3">{user.has_own_key ? "Yes" : "No"}</td>
                <td className="px-4 py-3">{user.is_superuser ? "Always" : checkbox(user, "can_use_shared_key", "May use shared key")}</td>
                <td className="px-4 py-3">{checkbox(user, "is_active", "Active")}</td>
                <td className="px-4 py-3">{checkbox(user, "is_superuser", "Admin")}</td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <button onClick={() => onViewActivity(user)} className="text-teal-700 font-semibold hover:underline mr-4">Activity</button>
                  {user.id !== me?.user_id && <button onClick={() => remove(user)} className="text-red-700 font-semibold hover:underline">Delete</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager skip={skip} limit={LIMIT} total={total} onChange={setSkip} />
    </div>
  );
}
