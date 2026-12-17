import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadBoard, publicError } from "./lib/board.mjs";

const root = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(root, "public");
const port = Number(process.env.PORT) || 4173;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, {
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    ...headers,
  });
  res.end(body);
}

function sendJson(res, status, payload) {
  send(res, status, JSON.stringify(payload), {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
}

function safePublicPath(urlPath) {
  const decoded = decodeURIComponent(urlPath.split("?")[0]);
  const relative = decoded === "/" ? "index.html" : decoded.replace(/^\/+/, "");
  const resolved = path.resolve(publicDir, relative);
  if (!resolved.startsWith(publicDir + path.sep) && resolved !== publicDir) return null;
  return resolved;
}

const server = http.createServer(async (req, res) => {
  try {
    if (!req.url || !req.method) {
      send(res, 400, "Solicitud inválida");
      return;
    }

    const url = new URL(req.url, "http://localhost");

    if (req.method === "GET" && url.pathname === "/api/tablero") {
      try {
        const board = await loadBoard();
        sendJson(res, 200, board);
      } catch (error) {
        const safe = publicError(error);
        sendJson(res, safe.status, { error: safe.error });
      }
      return;
    }

    if (req.method !== "GET" && req.method !== "HEAD") {
      send(res, 405, "Método no permitido");
      return;
    }

    const filePath = safePublicPath(url.pathname);
    if (!filePath) {
      send(res, 403, "Ruta no permitida");
      return;
    }

    try {
      const data = await readFile(filePath);
      const type = MIME[path.extname(filePath)] || "application/octet-stream";
      send(res, 200, req.method === "HEAD" ? "" : data, { "Content-Type": type });
    } catch {
      send(res, 404, "No encontrado", { "Content-Type": "text/plain; charset=utf-8" });
    }
  } catch {
    send(res, 500, "Error interno", { "Content-Type": "text/plain; charset=utf-8" });
  }
});

server.listen(port, "0.0.0.0", () => {
  console.log(`Tablero Gantt en http://127.0.0.1:${port}`);
});
