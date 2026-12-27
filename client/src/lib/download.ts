import api, { SLOW } from "@/api/axiosInstance";

export async function downloadFile(url: string, filename: string) {
  const { data } = await api.get<Blob>(url, { responseType: "blob", ...SLOW });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(data);
  link.download = filename.replace(/[/\\:*?"<>|]+/g, "_");
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}
