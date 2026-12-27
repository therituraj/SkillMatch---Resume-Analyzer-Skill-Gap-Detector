import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { KeyRound } from "lucide-react";
import api from "@/api/axiosInstance";
import type { AiAccess } from "@/types/types";

/** Says which key AI runs on, or how to get one. */
export default function AiAccessNote() {
  const [access, setAccess] = useState<AiAccess | null>(null);

  useEffect(() => {
    api.get<AiAccess>("/api/auth/me/ai").then((r) => setAccess(r.data)).catch(() => {});
  }, []);

  if (!access) return null;
  if (access.source === "own") return <p className="text-xs text-gray-500">Uses your own Groq key.</p>;
  if (access.available) {
    return <p className="text-xs text-gray-500">Uses the shared key: {access.remaining_today} AI calls left today.</p>;
  }
  return (
    <p className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900">
      <KeyRound className="w-4 h-4 mt-0.5 shrink-0" />
      <span>
        {access.source === "shared" ? "You have used today's shared AI calls. " : "AI needs a Groq API key. "}
        <Link to="/settings" className="underline font-semibold">Add your own free key in Settings</Link>
        {access.source === "shared" ? "." : ", or ask an admin to let you use theirs."}
      </span>
    </p>
  );
}
