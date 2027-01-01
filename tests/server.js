// Static server that applies the redirects in vercel.json. It is not Vercel itself.
const http = require("http"), fs = require("fs"), path = require("path");
const root = path.resolve(__dirname, "..");
const { redirects = [] } = require("../vercel.json");
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".png": "image/png" };
http.createServer((req, res) => {
  let url = decodeURIComponent(req.url.split("?")[0]);
  const r = redirects.find((x) => x.source === url);
  if (r) return res.writeHead(308, { Location: r.destination }).end();
  if (url === "/") url = "/index.html";
  const file = path.join(root, url);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile())
    return res.writeHead(404).end("Not found");
  res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
}).listen(4173);
