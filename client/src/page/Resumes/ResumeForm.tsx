import { ArrowUp, Plus, Trash2 } from "lucide-react";
import InlineEdit from "@/components/app/InlineEdit";
import { card, input, secondary } from "@/components/app/styles";
import { getPath, setPath } from "@/lib/paths";
import type { AiEdit, ResumeData } from "@/types/types";

interface Props {
  data: ResumeData;
  onChange: (data: ResumeData) => void;
  edits: AiEdit[];
  onResolve: (edit: AiEdit) => void;
}

const EMPTY = {
  links: { label: "", url: "" },
  skills: { category: "", items: "" },
  experience: { title: "", company: "", location: "", start: "", end: "", bullets: [""] },
  projects: { name: "", tech: "", link: "", bullets: [""] },
  education: { degree: "", institution: "", location: "", start: "", end: "", grade: "" },
  certifications: "",
  achievements: "",
};
type ListName = keyof typeof EMPTY;

export default function ResumeForm({ data, onChange, edits, onResolve }: Props) {
  const set = (path: string, value: unknown) => onChange(setPath(data, path, value));

  // These are plain functions, not components, so typing does not remount the inputs.
  const field = (path: string, label: string, options: { rows?: number; placeholder?: string; hideLabel?: boolean } = {}) => {
    const value = String(getPath(data, path) ?? "");
    // An edit only applies to the exact text it was written for.
    const edit = edits.find((e) => e.id === path && e.original === value);
    const shared = {
      value, placeholder: options.placeholder, "aria-label": label,
      className: `${input} ${edit ? "ring-2 ring-teal-400" : ""}`,
    };
    return (
      <div key={path} className="min-w-0 flex-1">
        <label className="block">
          {!options.hideLabel && <span className="block text-xs font-semibold text-gray-600 mb-1">{label}</span>}
          {options.rows
            ? <textarea {...shared} rows={options.rows} onChange={(e) => set(path, e.target.value)} />
            : <input {...shared} onChange={(e) => set(path, e.target.value)} />}
        </label>
        {edit && (
          <InlineEdit edit={edit}
            onAccept={() => { set(path, edit.suggested); onResolve(edit); }}
            onReject={() => onResolve(edit)} />
        )}
      </div>
    );
  };

  const remove = (path: string, index: number) =>
    set(path, (getPath(data, path) as unknown[]).filter((_, i) => i !== index));
  const moveUp = (path: string, index: number) => {
    const list = [...(getPath(data, path) as unknown[])];
    [list[index - 1], list[index]] = [list[index], list[index - 1]];
    set(path, list);
  };
  const add = (path: string, item: unknown) => set(path, [...(getPath(data, path) as unknown[]), item]);

  const controls = (path: string, index: number, name: string) => (
    <div className="flex shrink-0">
      {index > 0 && (
        <button type="button" aria-label={`Move ${name} up`} title="Move up" onClick={() => moveUp(path, index)} className="p-2 text-gray-400 hover:text-teal-700">
          <ArrowUp className="w-4 h-4" />
        </button>
      )}
      <button type="button" aria-label={`Remove ${name}`} title="Remove" onClick={() => remove(path, index)} className="p-2 text-gray-400 hover:text-red-600">
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );

  const lines = (path: string, name: string, placeholder: string) => (
    <div className="space-y-2">
      {(getPath(data, path) as string[]).map((_, i) => (
        <div key={i} className="flex items-start gap-1">
          {field(`${path}.${i}`, `${name} ${i + 1}`, { rows: 2, placeholder, hideLabel: true })}
          {controls(path, i, `${name} ${i + 1}`)}
        </div>
      ))}
      <button type="button" onClick={() => add(path, "")} className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:underline">
        <Plus className="w-4 h-4" /> Add {name}
      </button>
    </div>
  );

  const list = (name: ListName, title: string, noun: string, row: (path: string) => React.ReactNode, hint?: string) => (
    <section className={`${card} p-5`}>
      <h2 className="font-semibold text-gray-900">{title}</h2>
      {hint && <p className="text-xs text-gray-500 mt-1">{hint}</p>}
      <div className="space-y-4 mt-4">
        {data[name].map((_, i) => (
          <div key={i} className="flex items-start gap-1 border-b border-gray-100 pb-4 last:border-0">
            <div className="flex-1 min-w-0 space-y-3">{row(`${name}.${i}`)}</div>
            {controls(name, i, `${noun} ${i + 1}`)}
          </div>
        ))}
        <button type="button" onClick={() => add(name, structuredClone(EMPTY[name]))} className={secondary}>
          <Plus className="w-4 h-4" /> Add {noun}
        </button>
      </div>
    </section>
  );
  const grid = (...children: React.ReactNode[]) => <div className="grid sm:grid-cols-2 gap-3">{children}</div>;

  return (
    <div className="space-y-5">
      <section className={`${card} p-5 space-y-3`}>
        <h2 className="font-semibold text-gray-900">About you</h2>
        {grid(
          field("full_name", "Full name"),
          field("headline", "Headline", { placeholder: "Frontend Developer" }),
          field("email", "Email"),
          field("phone", "Phone", { placeholder: "+91 98765 43210" }),
          field("location", "Location", { placeholder: "Pune, India" }),
        )}
        {field("summary", "Summary", { rows: 4, placeholder: "Two or three sentences: who you are, your strongest skills, what you want to do." })}
      </section>

      {list("links", "Links", "link", (path) => grid(
        field(`${path}.label`, "Text", { placeholder: "github.com/you" }),
        field(`${path}.url`, "Address", { placeholder: "https://github.com/you" }),
      ))}
      {list("skills", "Skills", "skill group", (path) => <>
        {field(`${path}.category`, "Group", { placeholder: "Frontend" })}
        {field(`${path}.items`, "Skills, separated by commas", { placeholder: "React, TypeScript, CSS" })}
      </>)}
      {list("experience", "Experience", "job", (path) => <>
        {grid(
          field(`${path}.title`, "Job title"), field(`${path}.company`, "Company"),
          field(`${path}.start`, "Start", { placeholder: "Jan 2025" }), field(`${path}.end`, "End", { placeholder: "Present" }),
          field(`${path}.location`, "Location"),
        )}
        {lines(`${path}.bullets`, "point", "What did you do, how, and what changed because of it?")}
      </>, "Internships count. No experience yet? Leave this empty and add projects.")}
      {list("projects", "Projects", "project", (path) => <>
        {grid(
          field(`${path}.name`, "Name"), field(`${path}.link`, "Link", { placeholder: "github.com/you/project" }),
          field(`${path}.tech`, "Technologies", { placeholder: "React, Node.js, MongoDB" }),
        )}
        {lines(`${path}.bullets`, "point", "What did you build, and who uses it?")}
      </>)}
      {list("education", "Education", "education", (path) => grid(
        field(`${path}.degree`, "Degree", { placeholder: "B.Tech in Computer Science" }), field(`${path}.institution`, "College or school"),
        field(`${path}.start`, "Start", { placeholder: "2021" }), field(`${path}.end`, "End", { placeholder: "2025" }),
        field(`${path}.location`, "Location"), field(`${path}.grade`, "Grade", { placeholder: "CGPA 8.4/10" }),
      ))}
      <section className={`${card} p-5 space-y-4`}>
        <h2 className="font-semibold text-gray-900">Certifications</h2>
        {lines("certifications", "certification", "AWS Certified Cloud Practitioner, 2025")}
      </section>
      <section className={`${card} p-5 space-y-4`}>
        <h2 className="font-semibold text-gray-900">Achievements</h2>
        {lines("achievements", "achievement", "Won first place among 40 teams at the college hackathon")}
      </section>
    </div>
  );
}
