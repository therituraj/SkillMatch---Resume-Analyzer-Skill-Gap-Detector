import { Check, Sparkles, X } from "lucide-react";
import type { AiEdit } from "@/types/types";

/** One AI rewrite, shown at the place in the resume it would change. */
export default function InlineEdit({ edit, onAccept, onReject, showOriginal = false }: {
  edit: AiEdit;
  onAccept: () => void;
  onReject: () => void;
  showOriginal?: boolean;
}) {
  return (
    <div className="my-1.5 rounded-lg border border-teal-300 bg-teal-50 p-3 text-sm">
      {showOriginal && <p className="text-red-700 line-through decoration-red-400">{edit.original}</p>}
      <p className="text-emerald-900 font-medium">{edit.suggested}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="flex-1 min-w-40 flex items-start gap-1.5 text-xs text-gray-600">
          <Sparkles className="w-3.5 h-3.5 mt-0.5 shrink-0 text-teal-600" /> {edit.reason}
        </span>
        <button type="button" onClick={onAccept} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700">
          <Check className="w-3.5 h-3.5" /> Accept
        </button>
        <button type="button" onClick={onReject} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-gray-300 bg-white text-gray-700 text-xs font-semibold hover:bg-gray-50">
          <X className="w-3.5 h-3.5" /> Keep mine
        </button>
      </div>
    </div>
  );
}
