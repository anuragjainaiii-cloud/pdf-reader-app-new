import { test } from "node:test";
import assert from "node:assert/strict";
import { validatePDF, segmentPages, pageSegment, MAX_FILE_SIZE, UNSUPPORTED } from "../lib/document.ts";
test("rejects unsupported extensions and misleading MIME types",async()=>{
  await assert.rejects(validatePDF(new File(["hello"],"notes.txt",{type:"text/plain"})),{message:UNSUPPORTED});
  await assert.rejects(validatePDF(new File(["%PDF-1.7"],"notes.pdf",{type:"image/png"})),{message:UNSUPPORTED});
});
test("rejects renamed files",async()=>{await assert.rejects(validatePDF(new File(["not a PDF"],"notes.pdf",{type:"application/pdf"})),/does not contain a valid PDF header/);});
test("accepts PDF magic header with blank MIME",async()=>{await validatePDF(new File(["%PDF-1.7"],"NOTES.PDF"));});
test("rejects oversize files",async()=>{await assert.rejects(validatePDF(new File([new Uint8Array(MAX_FILE_SIZE+1)],"large.pdf")),/50 MB/);});
test("segments preserve words and page index and cap long lines",()=>{
 const pages=["a ".repeat(130),"","word ".repeat(100),"x".repeat(300)]; const parts=segmentPages(pages);
 assert(parts.every(x=>x.text.length<=180)); assert.equal(parts[0].page,0);assert.equal(parts[pageSegment(parts,1)].page,2);assert.equal(pageSegment(parts,4),parts.length);
});
