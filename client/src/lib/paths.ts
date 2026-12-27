import type { ResumeData } from "@/types/types";

/** Reads "experience.0.bullets.1" style paths, which is how the API names resume fields. */
export function getPath(data: ResumeData, path: string): unknown {
  return path.split(".").reduce<unknown>((node, key) => (node as Record<string, unknown> | undefined)?.[key], data);
}

export function setPath<T>(node: T, path: string, value: unknown): T {
  const [key, ...rest] = path.split(".");
  const copy = (Array.isArray(node) ? [...node] : { ...node }) as Record<string, unknown>;
  copy[key] = rest.length ? setPath(copy[key], rest.join("."), value) : value;
  return copy as T;
}
