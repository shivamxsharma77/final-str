// ============================================================
// server.js: a tiny backend using only Node.js built-ins.
// No npm install needed. Run:  node server.js
// Data is saved in data.json (open it to show the teacher).
// ============================================================
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = process.env.PORT || 3000;
const DB = path.join(__dirname, "data.json");
const FILES = { "/": "index.html", "/index.html": "index.html", "/style.css": "style.css", "/script.js": "script.js" };
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };

// "Database": one JSON file (inquiries, creators, users, sessions)
const read = () => {
  let d = {};
  try { d = JSON.parse(fs.readFileSync(DB, "utf8")); } catch (e) {}
  return { inquiries: d.inquiries || [], creators: d.creators || [], users: d.users || [], sessions: d.sessions || {} };
};
const write = (d) => fs.writeFileSync(DB, JSON.stringify(d, null, 2));
const send = (res, code, obj) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(obj)); };

// ---------- Auth helpers (passwords are hashed, never stored as plain text) ----------
const NICHES = ["Fitness", "Beauty", "Fashion", "Lifestyle", "Tech"];
const SESSION_MS = 7 * 24 * 3600 * 1000; // login lasts 7 days
const hash = (pw) => { const salt = crypto.randomBytes(16).toString("hex"); return salt + ":" + crypto.scryptSync(pw, salt, 64).toString("hex"); };
const check = (pw, stored) => {
  const [salt, h] = String(stored).split(":");
  if (!salt || !h) return false;
  const a = Buffer.from(h, "hex"), b = crypto.scryptSync(pw, salt, 64);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};
const pub = (u) => { const { passwordHash, ...rest } = u; return rest; }; // never send the hash out
function newSession(db, user) {
  const token = crypto.randomBytes(32).toString("hex");
  db.sessions[token] = { id: user.id, exp: Date.now() + SESSION_MS };
  return token;
}
const tokenOf = (req) => (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
function authUser(req, db) {
  const s = db.sessions[tokenOf(req)];
  if (!s) return null;
  if (s.exp < Date.now()) { delete db.sessions[tokenOf(req)]; return null; }
  const u = db.users.find((x) => x.id === s.id);
  return u && !u.ban ? u : null;
}

// first run: create demo accounts so the "one-click demo login" buttons work
(function seedUsers() {
  const db = read();
  if (db.users.length) return;
  const now = new Date().toISOString();
  db.users = [
    { id: 1, role: "brand", name: "Nova Sneakers", email: "brand@demo.com", passwordHash: hash("demo123"), ban: false, created: now },
    { id: 2, role: "creator", name: "Aarav Fit", email: "creator@demo.com", passwordHash: hash("demo123"), niche: "Fitness", fol: 120, price: 8000, ban: false, created: now },
    { id: 3, role: "creator", name: "Mira Beauty", email: "mira@demo.com", passwordHash: hash("demo123"), niche: "Beauty", fol: 85, price: 6000, ban: false, created: now },
    { id: 4, role: "creator", name: "Kabir Tech", email: "kabir@demo.com", passwordHash: hash("demo123"), niche: "Tech", fol: 200, price: 12000, ban: false, created: now },
    { id: 5, role: "admin", name: "Admin", email: "admin@demo.com", passwordHash: hash("admin123"), ban: false, created: now },
  ];
  write(db);
})();

// read the JSON sent by the browser (max 10 KB)
function body(req) {
  return new Promise((ok, no) => {
    let b = "";
    req.on("data", (c) => { b += c; if (b.length > 10000) { req.destroy(); no(new Error("too big")); } });
    req.on("end", () => { try { ok(JSON.parse(b || "{}")); } catch (e) { no(e); } });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const p = url.pathname;

  // ---------- API routes ----------
  if (p.startsWith("/api/")) {
    const db = read();
    try {
      // ----- AUTH -----
      // POST /api/signup  {role, name, email, password, niche?, fol?, price?}
      if (p === "/api/signup" && req.method === "POST") {
        const b = await body(req);
        const role = b.role, name = String(b.name || "").trim().slice(0, 40);
        const email = String(b.email || "").trim().toLowerCase().slice(0, 100), pw = String(b.password || "");
        if (!["creator", "brand"].includes(role)) return send(res, 400, { error: "Choose Creator or Brand" });
        if (!name || !/^\S+@\S+\.\S+$/.test(email) || pw.length < 6 || pw.length > 100) return send(res, 400, { error: "Enter a name, a valid email and a password of 6+ characters." });
        if (db.users.some((u) => u.email === email)) return send(res, 409, { error: "This email is already registered. Please log in." });
        const u = { id: Math.max(0, ...db.users.map((x) => x.id)) + 1, role, name, email, passwordHash: hash(pw), ban: false, created: new Date().toISOString() };
        if (role === "creator") {
          const fol = +b.fol, price = +b.price;
          if (!NICHES.includes(b.niche) || !(fol > 0) || !(price > 0)) return send(res, 400, { error: "Enter niche, followers and price per post." });
          Object.assign(u, { niche: b.niche, fol, price });
        }
        db.users.push(u);
        const token = newSession(db, u);
        write(db);
        return send(res, 201, { token, user: pub(u) });
      }

      // POST /api/login  {email, password}
      if (p === "/api/login" && req.method === "POST") {
        const b = await body(req);
        const email = String(b.email || "").trim().toLowerCase(), pw = String(b.password || "");
        const u = db.users.find((x) => x.email === email);
        if (!u || !check(pw, u.passwordHash)) return send(res, 401, { error: "Invalid email or password." });
        if (u.ban) return send(res, 403, { error: "This account has been banned by admin." });
        const token = newSession(db, u);
        write(db);
        return send(res, 200, { token, user: pub(u) });
      }

      // POST /api/logout  (header: Authorization: Bearer <token>)
      if (p === "/api/logout" && req.method === "POST") {
        delete db.sessions[tokenOf(req)];
        write(db);
        return send(res, 200, { ok: true });
      }

      // GET /api/me -> the logged-in user
      if (p === "/api/me" && req.method === "GET") {
        const me = authUser(req, db);
        return me ? send(res, 200, { user: pub(me) }) : send(res, 401, { error: "Login required" });
      }

      // GET /api/users -> all non-admin users (admin only)
      if (p === "/api/users" && req.method === "GET") {
        const me = authUser(req, db);
        if (!me) return send(res, 401, { error: "Login required" });
        if (me.role !== "admin") return send(res, 403, { error: "Admin only" });
        return send(res, 200, db.users.filter((u) => u.role !== "admin").map(pub));
      }

      // POST /api/users/ban?id=3 -> ban / unban a user (admin only)
      if (p === "/api/users/ban" && req.method === "POST") {
        const me = authUser(req, db);
        if (!me) return send(res, 401, { error: "Login required" });
        if (me.role !== "admin") return send(res, 403, { error: "Admin only" });
        const u = db.users.find((x) => x.id === +url.searchParams.get("id"));
        if (!u || u.role === "admin") return send(res, 404, { error: "User not found" });
        u.ban = !u.ban;
        if (u.ban) for (const t of Object.keys(db.sessions)) if (db.sessions[t].id === u.id) delete db.sessions[t]; // kick them out
        write(db);
        return send(res, 200, { id: u.id, ban: u.ban });
      }

      // GET /api/inquiries -> all contact-form inquiries (admin only now)
      if (p === "/api/inquiries" && req.method === "GET") {
        const me = authUser(req, db);
        if (!me) return send(res, 401, { error: "Login required" });
        if (me.role !== "admin") return send(res, 403, { error: "Admin only" });
        return send(res, 200, db.inquiries);
      }

      // POST /api/inquiries -> save a new inquiry from the "Start a Campaign" form
      if (p === "/api/inquiries" && req.method === "POST") {
        const b = await body(req), clean = {};
        for (const k of Object.keys(b).slice(0, 12)) clean[k] = String(b[k]).slice(0, 500);
        if (!clean.email || !clean.email.includes("@")) return send(res, 400, { error: "A valid email is required" });
        clean.id = Date.now();
        clean.time = new Date().toISOString();
        db.inquiries.push(clean);
        write(db);
        return send(res, 201, clean);
      }

      // GET /api/creators -> creators added through the website
      if (p === "/api/creators" && req.method === "GET") return send(res, 200, db.creators);

      // POST /api/creators -> add a creator  [name, niche, followers(k), engagement %, price]
      if (p === "/api/creators" && req.method === "POST") {
        const b = await body(req);
        if (!Array.isArray(b) || b.length !== 5 || !String(b[0]).trim() || !(+b[2] > 0) || !(+b[4] > 0)) return send(res, 400, { error: "Invalid creator details" });
        const c = [String(b[0]).slice(0, 30), String(b[1]).slice(0, 20), +b[2], +b[3], +b[4]];
        if (db.creators.some((x) => x[0].toLowerCase() === c[0].toLowerCase())) return send(res, 409, { error: "Creator already exists" });
        db.creators.push(c);
        write(db);
        return send(res, 201, c);
      }

      // DELETE /api/creators?name=Riya -> remove a creator
      if (p === "/api/creators" && req.method === "DELETE") {
        db.creators = db.creators.filter((x) => x[0] !== url.searchParams.get("name"));
        write(db);
        return send(res, 200, db.creators);
      }

      return send(res, 404, { error: "Not found" });
    } catch (e) {
      return send(res, 400, { error: "Bad request" });
    }
  }

  // ---------- Serve the website files ----------
  const f = FILES[p];
  if (!f) { res.writeHead(404); return res.end("Not found"); }
  fs.readFile(path.join(__dirname, f), (err, data) => {
    if (err) { res.writeHead(404); return res.end("Missing file: " + f); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] + "; charset=utf-8" });
    res.end(data);
  });
});

server.listen(PORT, () => console.log("Server running at http://localhost:" + PORT));
