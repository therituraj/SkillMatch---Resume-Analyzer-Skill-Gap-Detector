import { Award, Target, Zap } from "lucide-react";

/** Overall scores are out of 10. */
export function scoreBand(score: number) {
  if (score >= 8) return { level: "high", label: "Excellent", badge: "bg-emerald-100 text-emerald-700 border-emerald-200", bar: "from-emerald-500 to-teal-500", icon: Award };
  if (score >= 6) return { level: "medium", label: "Good", badge: "bg-amber-100 text-amber-700 border-amber-200", bar: "from-amber-500 to-orange-500", icon: Target };
  return { level: "low", label: "Needs Work", badge: "bg-rose-100 text-rose-700 border-rose-200", bar: "from-rose-500 to-pink-500", icon: Zap };
}

/** The API sends UTC times without a zone. */
export function formatDate(value: string, withTime = false) {
  const date = new Date(/Z|[+-]\d\d:\d\d$/.test(value) ? value : `${value}Z`);
  return date.toLocaleString(undefined, withTime ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" });
}
