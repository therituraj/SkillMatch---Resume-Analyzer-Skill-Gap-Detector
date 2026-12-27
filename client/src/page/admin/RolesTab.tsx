import { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import api, { errorMessage } from "@/api/axiosInstance";
import { card, danger, input, primary, secondary } from "@/components/app/styles";

interface Role {
  id: string;
  name: string;
  display_name: string;
  skills: string[];
}
interface Draft {
  id?: string;
  name?: string;
  display_name: string;
  skills: string;
}

export default function RolesTab() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);

  const load = async () => setRoles((await api.get<Role[]>("/api/admin/roles")).data);
  useEffect(() => {
    api.get<Role[]>("/api/admin/roles").then((r) => setRoles(r.data))
      .catch(async (error) => toast.error(await errorMessage(error)));
  }, []);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!draft) return;
    const body = {
      // Saved analyses refer to the name, so it stays the same when the title changes.
      name: draft.name ?? draft.display_name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""),
      display_name: draft.display_name,
      skills: draft.skills.split(/[,\n]/).map((s) => s.trim()).filter(Boolean),
    };
    try {
      if (draft.id) await api.put(`/api/admin/roles/${draft.id}`, body);
      else await api.post("/api/admin/roles", body);
      setDraft(null);
      await load();
      toast.success("Role saved");
    } catch (error) {
      toast.error(await errorMessage(error));
    }
  };

  const remove = async (role: Role) => {
    if (!window.confirm(`Delete the role “${role.display_name}”?`)) return;
    try {
      await api.delete(`/api/admin/roles/${role.id}`);
      await load();
    } catch (error) {
      toast.error(await errorMessage(error));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-600">The analyzer looks for the skills of every role in the job post, so add the ones it misses.</p>
        <button onClick={() => setDraft({ display_name: "", skills: "" })} className={primary}><Plus className="w-4 h-4" /> Add role</button>
      </div>
      {draft && (
        <form onSubmit={save} className={`${card} p-5 space-y-3`}>
          <input aria-label="Role title" placeholder="Java Backend Developer" required minLength={2} value={draft.display_name}
            onChange={(e) => setDraft({ ...draft, display_name: e.target.value })} className={input} />
          <textarea aria-label="Skills, separated by commas" placeholder="java, spring boot, sql" required rows={5} value={draft.skills}
            onChange={(e) => setDraft({ ...draft, skills: e.target.value })} className={input} />
          <div className="flex gap-2">
            <button className={primary}>Save role</button>
            <button type="button" onClick={() => setDraft(null)} className={secondary}>Cancel</button>
          </div>
        </form>
      )}
      <div className="grid md:grid-cols-2 gap-5">
        {roles.map((role) => (
          <div key={role.id} className={`${card} p-5`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-gray-900">{role.display_name}</h2>
                <p className="text-xs text-gray-500">{role.skills.length} skills</p>
              </div>
              <div className="flex gap-2">
                <button aria-label={`Edit ${role.display_name}`} className={secondary}
                  onClick={() => setDraft({ id: role.id, name: role.name, display_name: role.display_name, skills: role.skills.join(", ") })}>
                  <Pencil className="w-4 h-4" />
                </button>
                <button aria-label={`Delete ${role.display_name}`} className={danger} onClick={() => remove(role)}><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
            <p className="mt-3 text-sm text-gray-600">{role.skills.join(", ")}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
