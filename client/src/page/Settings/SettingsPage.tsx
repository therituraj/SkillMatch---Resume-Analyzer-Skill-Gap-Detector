import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import api, { errorMessage } from "@/api/axiosInstance";
import { card, danger, input, primary } from "@/components/app/styles";
import { useAuthStore } from "@/store/useAuthStore";
import type { AiAccess } from "@/types/types";
import DashboardLayout from "../Dashboard/Dashboard_Layout";

export default function SettingsPage() {
  const { user, updateUser } = useAuthStore();
  const [name, setName] = useState(user?.name ?? "");
  const [access, setAccess] = useState<AiAccess | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [passwords, setPasswords] = useState({ current_password: "", new_password: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get<AiAccess>("/api/auth/me/ai").then((r) => setAccess(r.data))
      .catch(async (error) => toast.error(await errorMessage(error)));
  }, []);

  const submit = (action: () => Promise<void>, done: string) => async (event?: React.FormEvent) => {
    event?.preventDefault();
    setBusy(true);
    try {
      await action();
      toast.success(done);
    } catch (error) {
      toast.error(await errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const saveKey = submit(async () => {
    setAccess((await api.put<AiAccess>("/api/auth/me/ai", { api_key: apiKey }, { timeout: 40000 })).data);
    setApiKey("");
  }, "Key saved");
  const removeKey = submit(async () => { setAccess((await api.delete<AiAccess>("/api/auth/me/ai")).data); }, "Key removed");
  const saveName = submit(async () => {
    const { data } = await api.patch("/api/auth/me", { full_name: name });
    updateUser({ name: data.full_name });
  }, "Name saved");
  const savePassword = submit(async () => {
    await api.post("/api/auth/me/password", passwords);
    setPasswords({ current_password: "", new_password: "" });
  }, "Password changed");

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900">Settings</h1>

        <form onSubmit={saveKey} className={`${card} p-6 space-y-4`}>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">AI key (Groq)</h2>
            <p className="text-sm text-gray-600 mt-1">
              {access?.source === "own" && <>AI runs on your own key, {access.own_key}.</>}
              {access?.source === "shared" && <>An admin lets you use the shared key: {access.remaining_today} calls left today. Your own key has no limit here.</>}
              {access && !access.source && <>AI edits need a Groq key. Create a free one at{" "}
                <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer" className="text-teal-700 underline">console.groq.com/keys</a>, or ask an admin to let you use theirs.</>}
            </p>
          </div>
          <input type="password" autoComplete="off" aria-label="Groq API key" placeholder="gsk_..." value={apiKey} required minLength={10}
            onChange={(e) => setApiKey(e.target.value)} className={input} />
          <p className="text-xs text-gray-500">We check the key with Groq and store it encrypted. AI features send your resume text to Groq.</p>
          <div className="flex gap-2">
            <button disabled={busy} className={primary}>{access?.own_key ? "Replace key" : "Save key"}</button>
            {access?.own_key && <button type="button" onClick={() => removeKey()} disabled={busy} className={danger}>Remove key</button>}
          </div>
        </form>

        <form onSubmit={saveName} className={`${card} p-6 space-y-4`}>
          <h2 className="text-lg font-semibold text-gray-900">Profile</h2>
          <input aria-label="Full name" value={name} required minLength={2} maxLength={120} onChange={(e) => setName(e.target.value)} className={input} />
          <button disabled={busy} className={primary}>Save name</button>
        </form>

        <form onSubmit={savePassword} className={`${card} p-6 space-y-4`}>
          <h2 className="text-lg font-semibold text-gray-900">Password</h2>
          <input type="password" autoComplete="current-password" aria-label="Current password" placeholder="Current password" required
            value={passwords.current_password} onChange={(e) => setPasswords({ ...passwords, current_password: e.target.value })} className={input} />
          <input type="password" autoComplete="new-password" aria-label="New password" placeholder="New password (8 characters or more)" required minLength={8}
            value={passwords.new_password} onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })} className={input} />
          <button disabled={busy} className={primary}>Change password</button>
        </form>
      </div>
    </DashboardLayout>
  );
}
