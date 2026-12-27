import { secondary } from "@/components/app/styles";

export default function Pager({ skip, limit, total, onChange }: { skip: number; limit: number; total: number; onChange: (skip: number) => void }) {
  return (
    <div className="flex items-center justify-between p-4 text-sm text-gray-600">
      <span>{total === 0 ? "Nothing found" : `${skip + 1} to ${Math.min(skip + limit, total)} of ${total}`}</span>
      <div className="flex gap-2">
        <button disabled={skip === 0} onClick={() => onChange(Math.max(0, skip - limit))} className={secondary}>Previous</button>
        <button disabled={skip + limit >= total} onClick={() => onChange(skip + limit)} className={secondary}>Next</button>
      </div>
    </div>
  );
}
