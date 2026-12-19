export const MAX_FILE_SIZE = 50 * 1024 * 1024;
export const UNSUPPORTED = "Sorry, this file format is not supported. Please upload a PDF (.pdf) file to continue.";
export type Segment = {page: number; text: string};
export async function validatePDF(file: File): Promise<void> {
  if (!/\.pdf$/i.test(file.name) || (file.type && !["application/pdf", "application/octet-stream"].includes(file.type)))
    throw new Error(UNSUPPORTED);
  if (file.size > MAX_FILE_SIZE) throw new Error("Please choose a PDF up to 50 MB.");
  const prefix = new TextDecoder().decode(await file.slice(0, 1024).arrayBuffer());
  if (!prefix.includes("%PDF-")) throw new Error(UNSUPPORTED + " The selected file does not contain a valid PDF header.");
}
export function segmentPages(pages: string[]): Segment[] {
  return pages.flatMap((text, page) => {
    const words = text.split(/\s+/).filter(Boolean);
    const parts: Segment[] = []; let part = "";
    const flush = () => { if (part) parts.push({page, text:part}); part = ""; };
    for (const word of words) {
      if (word.length > 180) {
        flush();
        const chars = Array.from(word);
        for (let i = 0; i < chars.length; i += 180) parts.push({page, text: chars.slice(i,i+180).join("")});
      } else {
        if (part.length + word.length + 1 > 180) flush();
        part += (part ? " " : "") + word;
      }
    }
    flush(); return parts;
  });
}
export function pageSegment(segments: Segment[], page:number) {
  const i = segments.findIndex(s=>s.page >= page);
  return i < 0 ? segments.length : i;
}
export function formatFileSize(bytes: number) {
  return bytes >= 1024*1024 ? (bytes/(1024*1024)).toFixed(1)+" MB" : Math.max(1,Math.round(bytes/1024))+" KB";
}
