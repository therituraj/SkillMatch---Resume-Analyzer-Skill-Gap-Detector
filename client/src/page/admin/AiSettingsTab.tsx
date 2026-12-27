import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import api, { errorMessage } from "@/api/axiosInstance";
import { card, danger, input, primary } from "@/components/app/styles";

interface AiSettings {
  groq_api_key: string | null;
  groq_model: string;
  shared_key_daily_limit: number;
}

export default function AiSettingsTab() {
  const [settings, setSettings] = useState<AiSettings | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("");

  const apply = (data: AiSettings) => { setSettings(data); setModel(data.groq_model); setApiKey(""); };
  useEffect(() => {
    api.get<AiSettings>("/api/admin/settings").then((r) => { setSettings(r.data); setModel(r.data.groq_model); })
      .catch(async (error) => toast.error(await errorMessage(error)));
  }, []);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      const body = { groq_model: model, ...(apiKey && { groq_api_key: apiKey }) };
      apply((await api.put<AiSettings>("/api/admin/settings", body, { timeout: 40000 })).data);
      toast.success("AI settings saved");
    } catch (error) {
      toast.error(await errorMessage(error));
    }
  };

  const remove = async () => {
    if (!window.confirm("Remove the shared key? Users without their own key lose AI features.")) return;
    try {
      apply((await api.delete<AiSettings>("/api/admin/settings/groq-key")).data);
    } catch (error) {
      toast.error(await errorMessage(error));
    }
  };

  if (!settings) return <p className="text-gray-600">Loading...</p>;
  return (
    <form onSubmit={save} className={`${card} p-6 max-w-2xl space-y-5`}>
      <div>
        <h2 className="text-lg font-semibold text-gray-900">Shared Groq key</h2>
        <p className="text-sm text-gray-600 mt-1">
          {settings.groq_api_key ? `Saved: ${settings.groq_api_key}.` : "No shared key yet."} Only admins and the users you allow in the Users tab
          can use it, up to {settings.shared_key_daily_limit} calls a day each. Everyone else adds their own.
        </p>
      </div>
      <label className="block">
        <span className="block text-xs font-semibold text-gray-600 mb-1">{settings.groq_api_key ? "Replace key" : "API key"}</span>
        <input type="password" autoComplete="off" placeholder="gsk_..." value={apiKey} onChange={(e) => setApiKey(e.target.value)} className={input} />
      </label>
      <label className="block">
        <span className="block text-xs font-semibold text-gray-600 mb-1">Model for everyone</span>
        <input required value={model} onChange={(e) => setModel(e.target.value)} className={input} />
        <span className="block text-xs text-gray-500 mt-1">
          Groq retires models now and then. See <a className="underline" href="https://console.groq.com/docs/models" target="_blank" rel="noreferrer">the current list</a>.
        </span>
      </label>
      <div className="flex gap-2">
        <button className={primary}>Save</button>
        {settings.groq_api_key && <button type="button" onClick={remove} className={danger}>Remove key</button>}
      </div>
    </form>
  );
}
