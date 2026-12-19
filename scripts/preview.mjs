// Lightweight local preview for Next.js's static export. No production server required.
import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";

const root = path.resolve("out");
const args = process.argv.slice(2);
const portIndex = args.indexOf("--port");
const port = Number(portIndex >= 0 ? args[portIndex + 1] : process.env.PORT || "3000");
const types = { ".html":"text/html; charset=utf-8", ".js":"text/javascript", ".mjs":"text/javascript", ".css":"text/css", ".json":"application/json", ".txt":"text/plain; charset=utf-8", ".woff":"font/woff", ".woff2":"font/woff2", ".svg":"image/svg+xml", ".png":"image/png", ".ico":"image/x-icon", ".wasm":"application/wasm" };

const server = createServer(async (req, res) => {
  if (!["GET","HEAD"].includes(req.method)) { res.writeHead(405); return res.end(); }
  try {
    const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    let file = path.resolve(root, "." + pathname);
    if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
    let info = await stat(file);
    if (info.isDirectory()) { file = path.join(file, "index.html"); info = await stat(file); }
    if (!info.isFile()) throw new Error("Not a file");
    res.writeHead(200, {"Content-Type": types[path.extname(file)] || "application/octet-stream", "Content-Length": info.size});
    if (req.method === "HEAD") return res.end();
    createReadStream(file).on("error",()=>res.destroy()).pipe(res);
  } catch {
    res.writeHead(404, {"Content-Type":"text/plain; charset=utf-8"}); res.end("Not found. Run npm run build first.");
  }
});
server.listen(port, "127.0.0.1", () => console.log("PDF Voice static preview: http://127.0.0.1:" + port));
