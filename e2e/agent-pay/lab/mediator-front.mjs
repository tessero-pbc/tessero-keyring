#!/usr/bin/env node
/**
 * Lab-only front for the app's local DIDComm mediator (`yarn mediator`, http://localhost:3010): it answers
 * `HEAD|GET /` with 200 and passes everything else (HTTP and WebSocket upgrades) to the mediator unchanged.
 *
 * Why: the app's reachability check (app/src/utils/net-info-config.ts) counts only a 2xx from a plain-http
 * mediator's base URL, and the local mediator answers its base URL 404, so a lab phone shows "No internet
 * connection" for the whole run and every "This phone is offline" branch can fire. A store build's mediator is
 * https, where any answer below 500 counts. Bound to 127.0.0.1 only.
 *
 *   node mediator-front.mjs [listenPort=3011] [mediatorPort=3010]
 */
import http from "node:http";
import net from "node:net";

const LISTEN = Number(process.argv[2] || 3011);
const TARGET = Number(process.argv[3] || 3010);

const LOG = process.env.FRONT_LOG === "1";
const server = http.createServer((req, res) => {
  if (LOG) console.log(`${new Date().toISOString()} ${req.method} ${req.url.slice(0, 60)} ua=${String(req.headers["user-agent"] ?? "").slice(0, 40)}`);
  // netinfo adds a cache-buster (HEAD /?_=<ms>): the path is what counts.
  if (req.url.split("?")[0] === "/" && (req.method === "GET" || req.method === "HEAD")) {
    res.writeHead(200, { "content-type": "text/plain" });
    return res.end(req.method === "HEAD" ? undefined : "lab mediator front\n");
  }
  const up = http.request({ host: "127.0.0.1", port: TARGET, method: req.method, path: req.url, headers: req.headers }, (r) => {
    res.writeHead(r.statusCode || 502, r.headers);
    r.pipe(res);
  });
  up.on("error", () => { if (!res.headersSent) res.writeHead(502); res.end(); });
  req.pipe(up);
});

server.on("upgrade", (req, socket, head) => {
  const up = net.connect(TARGET, "127.0.0.1", () => {
    up.write(`${req.method} ${req.url} HTTP/${req.httpVersion}\r\n` +
      Object.entries(req.headers).map(([k, v]) => `${k}: ${v}`).join("\r\n") + "\r\n\r\n");
    if (head?.length) up.write(head);
    up.pipe(socket); socket.pipe(up);
  });
  const end = () => { up.destroy(); socket.destroy(); };
  up.on("error", end); socket.on("error", end);
});

server.listen(LISTEN, "127.0.0.1", () => console.log(`mediator front on 127.0.0.1:${LISTEN} -> :${TARGET}`));
