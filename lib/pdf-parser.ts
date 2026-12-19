import { validatePDF } from "./document";
export async function parsePDF(file: File, signal: AbortSignal, onProgress:(page:number,total:number)=>void) {
  await validatePDF(file);
  signal.throwIfAborted();
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const data = new Uint8Array(await file.arrayBuffer());
  signal.throwIfAborted();
  const task = pdfjs.getDocument({data});
  const abort = () => { void task.destroy().catch(()=>{}); };
  signal.addEventListener("abort",abort,{once:true});
  try {
    const doc = await task.promise;
    const pages:string[]=[];
    for(let i=1;i<=doc.numPages;i++){
      signal.throwIfAborted(); onProgress(i,doc.numPages);
      const page=await doc.getPage(i); const content=await page.getTextContent();
      pages.push(content.items.map(x=>"str" in x ? x.str+(x.hasEOL?"\n":" ") : "").join("").trim());
      page.cleanup();
    }
    return pages;
  } finally {
    signal.removeEventListener("abort",abort);
    await task.destroy().catch(()=>{});
  }
}
