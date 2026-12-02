// ============================================================
// script.js — plain JavaScript, no framework, no build step
// ============================================================

// ---------- 1. Mobile menu toggle ----------
const menuToggle = document.getElementById("menuToggle");
const mobileMenu = document.getElementById("mobileMenu");

menuToggle.addEventListener("click", () => {
  mobileMenu.classList.toggle("open");
});

// Close mobile menu whenever a link inside it is clicked
mobileMenu.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => mobileMenu.classList.remove("open"));
});

// ---------- 2. Campaign modal (open/close) ----------
const modalOverlay = document.getElementById("modalOverlay");
const modalClose = document.getElementById("modalClose");

function openModal() {
  modalOverlay.classList.add("open");
  document.body.style.overflow = "hidden"; // stop background scroll
}

function closeModal() {
  modalOverlay.classList.remove("open");
  document.body.style.overflow = "";
}

// Every button that should open the form
["openCampaignDesktop", "openCampaignMobile", "openCampaignHero", "openCampaignCTA"]
  .forEach((id) => {
    const btn = document.getElementById(id);
    if (btn) btn.addEventListener("click", () => {
      mobileMenu.classList.remove("open");
      openModal();
    });
  });

modalClose.addEventListener("click", closeModal);

// Close modal when clicking the dark overlay (not the form itself)
modalOverlay.addEventListener("click", (e) => {
  if (e.target === modalOverlay) closeModal();
});

// Close modal with the Escape key
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModal();
});

// ---------- 3. Contact form submit (front-end only — no backend here) ----------
const campaignForm = document.getElementById("campaignForm");
const formStatus = document.getElementById("formStatus");

campaignForm.addEventListener("submit", (e) => {
  e.preventDefault(); // stop the page from reloading

  // Save the inquiry in the browser so the Admin view of the platform demo can list it
  const inq = JSON.parse(localStorage.getItem("pc_inquiries") || "[]");
  inq.push(Object.fromEntries(new FormData(campaignForm)));
  localStorage.setItem("pc_inquiries", JSON.stringify(inq));
  // Also send it to the backend (server.js saves it in data.json). If no server is running, this is silently skipped.
  fetch("/api/inquiries", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(inq[inq.length - 1]) }).catch(() => {});

  // In the original project this called a real API (Resend email service).
  // For a college project you can either:
  //   a) leave it like this (just shows a success message), or
  //   b) point the <form> at a service like Formspree / Google Forms, or
  //   c) write your own small backend endpoint.
  formStatus.textContent = "Thanks! Your inquiry has been noted.";
  formStatus.style.color = "green";

  setTimeout(() => {
    campaignForm.reset();
    closeModal();
    formStatus.textContent = "";
  }, 1500);
});

// ---------- 4. Simple fade-in-on-scroll ----------
// Adds the "fade-in" class to sections, then reveals them as they
// scroll into view using the IntersectionObserver API.
const revealTargets = document.querySelectorAll(
  ".services, .work, .events, .culture, .process, .about, .cta, .intro, .creators, .estimator, .platform"
);

revealTargets.forEach((el) => el.classList.add("fade-in"));

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target); // only animate once
      }
    });
  },
  { threshold: 0.15 }
);

revealTargets.forEach((el) => observer.observe(el));

// ---------- 5. Navbar background on scroll (optional nice-to-have) ----------
const navbar = document.getElementById("navbar");
window.addEventListener("scroll", () => {
  if (window.scrollY > 20) {
    navbar.style.borderBottomColor = "rgba(255,255,255,0.15)";
  } else {
    navbar.style.borderBottomColor = "rgba(255,255,255,0.08)";
  }
});

// ============================================================
// Interactive additions
// ============================================================
const $ = (s, r = document) => r.querySelector(s);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

// ---------- 6. Scroll progress bar + active nav link ----------
const bar = document.createElement("div");
bar.className = "progress";
document.body.appendChild(bar);
window.addEventListener("scroll", () => {
  const h = document.documentElement.scrollHeight - innerHeight;
  bar.style.width = (scrollY / h) * 100 + "%";
  let cur = "";
  document.querySelectorAll("main section[id]").forEach((s) => { if (s.getBoundingClientRect().top < 140) cur = s.id; });
  document.querySelectorAll(".nav-links a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + cur));
});

// ---------- 7. Animated stat counters ----------
const counters = document.querySelectorAll(".stat-num");
const cObs = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  const el = e.target, m = el.textContent.match(/(\d+)(.*)/), end = +m[1];
  let n = 0;
  const t = setInterval(() => { n += Math.ceil(end / 40); if (n >= end) { n = end; clearInterval(t); } el.textContent = n + m[2]; }, 30);
  cObs.unobserve(el);
}), { threshold: 0.6 });
counters.forEach((c) => cObs.observe(c));

// ---------- 8. Selected Work filter ----------
(function () {
  const cards = [...document.querySelectorAll(".work-card")];
  cards.forEach((c) => (c.dataset.cat = $(".work-category", c).textContent.split("/")[0].trim()));
  const wrap = document.createElement("div");
  wrap.className = "chips";
  wrap.innerHTML = ["All", "Fashion", "Beauty", "Lifestyle"].map((c, i) => `<button class="chip ${i ? "" : "on"}">${c}</button>`).join("");
  $(".work-grid").before(wrap);
  wrap.addEventListener("click", (e) => {
    if (!e.target.matches(".chip")) return;
    wrap.querySelectorAll(".chip").forEach((b) => b.classList.toggle("on", b === e.target));
    cards.forEach((c) => (c.style.display = e.target.textContent === "All" || c.dataset.cat === e.target.textContent ? "" : "none"));
  });
})();

// ---------- 9. Creator discovery + shortlist + "Add a creator" ----------
const CREATORS = [
  ["Aarav Fit", "Fitness", 120, 5.2, 8000], ["Mira Beauty", "Beauty", 85, 6.8, 6000],
  ["Kabir Tech", "Tech", 200, 4.1, 12000], ["Riya Style", "Fashion", 150, 5.9, 10000],
  ["Dev Nights", "Lifestyle", 60, 7.4, 5000], ["Sana Glow", "Beauty", 230, 4.8, 14000],
  ["Ishaan Moves", "Fitness", 45, 8.1, 4000], ["Tara Threads", "Fashion", 95, 6.2, 7000],
];
(function () {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let q = "", niche = "All", short = load("pc_short", []), custom = load("pc_custom", []);
  const all = () => [...CREATORS, ...custom];
  window.getCreators = all;
  const isMine = (n) => custom.some((c) => c[0] === n);
  const niches = ["All", "Fitness", "Beauty", "Fashion", "Lifestyle", "Tech"];
  $("#crChips").innerHTML = niches.map((n, i) => `<button class="chip ${i ? "" : "on"}" data-n="${n}">${n}</button>`).join("");
  const card = (c, sel, btns) => `<div class="cr-card ${sel ? "sel" : ""}">
      <div class="avatar">${esc(c[0].split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase())}</div><h3>${esc(c[0])}</h3>
      <p class="cr-meta">${c[1]} · ${c[2]}k followers · ${c[3]}% engagement<br>₹${Number(c[4]).toLocaleString("en-IN")} per post</p>${btns || ""}</div>`;
  function draw() {
    const list = all().filter((c) => (niche === "All" || c[1] === niche) && c[0].toLowerCase().includes(q));
    $("#crGrid").innerHTML = list.map((c) => { const on = short.includes(c[0]); return card(c, on,
      `<button class="btn ${on ? "btn-solid" : "btn-outline"} sm" data-c="${esc(c[0])}">${on ? "Shortlisted ✓" : "Shortlist"}</button>` +
      (isMine(c[0]) ? ` <button class="btn btn-outline sm" data-rm="${esc(c[0])}">Remove</button> <span class="cr-meta">Added by you</span>` : "")); }).join("") || '<p class="empty">No creators match.</p>';
    const sel = all().filter((c) => short.includes(c[0])), tot = sel.reduce((s, c) => s + c[4], 0);
    $("#shortlist").innerHTML = sel.length
      ? `<span><b>${sel.length} shortlisted:</b> ${sel.map((c) => esc(c[0])).join(", ")}<br><span class="muted">Estimated cost: ₹${tot.toLocaleString("en-IN")}</span></span><button class="btn btn-solid" id="useShort">Start a campaign with these →</button>`
      : '<span class="muted">Shortlist creators to estimate cost and send them to a brief.</span>';
    store("pc_short", short);
    match();
  }
  // smart matcher: score = niche (50) + budget fit (30) + engagement (20)
  function match() {
    const n = $("#mtN").value, bud = +$("#mtB").value || 0;
    const top = all().map((c) => {
      const nm = c[1] === n ? 50 : 0, bf = !bud || c[4] <= bud ? 30 : Math.max(0, 30 * (1 - (c[4] - bud) / bud)), en = Math.min(c[3] / 8, 1) * 20;
      return { c, s: Math.round(nm + bf + en) };
    }).sort((a, b) => b.s - a.s).slice(0, 5);
    $("#mtOut").innerHTML = top.map((x) => `<div class="mt-row"><span><b>${esc(x.c[0])}</b><br><span class="muted">${x.c[1]} · ${x.c[3]}% eng · ₹${x.c[4].toLocaleString("en-IN")}</span></span><span class="mt-bar"><i style="width:${x.s}%"></i></span><b>${x.s}%</b><button class="btn ${short.includes(x.c[0]) ? "btn-solid" : "btn-outline"} sm" data-c="${esc(x.c[0])}">${short.includes(x.c[0]) ? "Shortlisted ✓" : "Shortlist"}</button></div>`).join("");
  }
  $("#matcher").addEventListener("input", match);
  $("#mtOut").addEventListener("click", (e) => {
    const n = e.target.dataset.c;
    if (!n) return;
    short = short.includes(n) ? short.filter((x) => x !== n) : [...short, n];
    draw();
  });
  // live preview of the creator being typed in the "Add a creator" form
  const f = (id) => $("#" + id).value.trim();
  function preview() {
    $("#acPrev").innerHTML = card([f("acN") || "Creator name", $("#acNi").value, f("acF") || 0, f("acE") || 0, f("acP") || 0], false, '<span class="cr-meta">Live preview</span>');
  }
  $("#addCr").addEventListener("input", preview);
  $("#addCr").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = f("acN"), fol = +f("acF"), eng = +f("acE"), price = +f("acP"), st = $("#acStatus");
    st.style.color = "#c71b14";
    if (!name || fol <= 0 || price <= 0 || eng < 0 || eng > 100) return (st.textContent = "Enter a name, followers, engagement (0–100) and price.");
    if (all().some((c) => c[0].toLowerCase() === name.toLowerCase())) return (st.textContent = "A creator with this name already exists.");
    custom.push([name, $("#acNi").value, fol, eng, price]);
    store("pc_custom", custom);
    fetch("/api/creators", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(custom[custom.length - 1]) }).catch(() => {});
    q = ""; niche = "All"; $("#crQ").value = "";
    document.querySelectorAll("#crChips .chip").forEach((b, i) => b.classList.toggle("on", i === 0));
    e.target.reset(); preview(); draw();
    st.style.color = "green"; st.textContent = "✓ " + name + " added to the creator list.";
    $("#crGrid").lastElementChild.scrollIntoView({ behavior: "smooth", block: "center" });
  });
  $("#crQ").addEventListener("input", (e) => { q = e.target.value.toLowerCase(); draw(); });
  $("#crChips").addEventListener("click", (e) => {
    if (!e.target.dataset.n) return;
    niche = e.target.dataset.n;
    document.querySelectorAll("#crChips .chip").forEach((b) => b.classList.toggle("on", b === e.target));
    draw();
  });
  $("#crGrid").addEventListener("click", (e) => {
    const n = e.target.dataset.c, rm = e.target.dataset.rm;
    if (rm) { custom = custom.filter((c) => c[0] !== rm); short = short.filter((x) => x !== rm); store("pc_custom", custom); fetch("/api/creators?name=" + encodeURIComponent(rm), { method: "DELETE" }).catch(() => {}); }
    else if (n) short = short.includes(n) ? short.filter((x) => x !== n) : [...short, n];
    else return;
    draw();
  });
  $("#shortlist").addEventListener("click", (e) => {
    if (e.target.id !== "useShort") return;
    campaignForm.elements.message.value = "Shortlisted creators: " + short.join(", ");
    openModal();
  });
  // load creators saved on the server (if a server is running)
  fetch("/api/creators").then((r) => r.json()).then((d) => { custom = d; store("pc_custom", custom); draw(); }).catch(() => {});
  preview(); draw();
})();

// ---------- 10. Live platform demo with Login / Signup (localStorage) ----------
(function () {
  const KEY = "pc_platform_v3";
  const TK = "pc_token"; // login token from the server
  const ST = { P: "Pending", A: "Accepted", X: "Rejected", C: "Completed" };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const inr = (n) => "₹" + Number(n).toLocaleString("en-IN");
  const seed = () => ({
    me: null, id: 20, notes: [],
    users: [
      { id: 1, role: "brand", name: "Nova Sneakers", email: "brand@demo.com", pw: "demo123" },
      { id: 2, role: "creator", name: "Aarav Fit", email: "creator@demo.com", pw: "demo123", niche: "Fitness", fol: 120, price: 8000 },
      { id: 3, role: "creator", name: "Mira Beauty", email: "mira@demo.com", pw: "demo123", niche: "Beauty", fol: 85, price: 6000 },
      { id: 4, role: "creator", name: "Kabir Tech", email: "kabir@demo.com", pw: "demo123", niche: "Tech", fol: 200, price: 12000 },
      { id: 5, role: "admin", name: "Admin", email: "admin@demo.com", pw: "admin123" },
    ],
    camps: [{ id: 1, b: 1, title: "Summer Run Launch", niche: "Fitness", budget: 15000 }, { id: 2, b: 1, title: "Vitamin C Serum Reels", niche: "Beauty", budget: 9000 }, { id: 3, b: 1, title: "Midnight Market Promo", niche: "Lifestyle", budget: 12000 }],
    apps: [{ id: 1, c: 1, i: 3, s: "P", paid: 0 }, { id: 2, c: 1, i: 4, s: "P", paid: 0 }, { id: 3, c: 2, i: 3, s: "A", paid: 0 }],
  });
  let S = load(KEY, null) || seed(), open = false, nf = "All", tab = "li";
  const save = () => store(KEY, S);
  const U = (id) => S.users.find((u) => u.id == id);
  const cname = (id) => esc(S.camps.find((c) => c.id == id).title);
  const note = (to, t) => S.notes.push({ to, t, r: 0 });
  const step = (a) => {
    if (a.s == "X") return '<span class="tag X">Rejected</span>';
    const i = a.paid ? 3 : a.s == "C" ? 2 : a.s == "A" ? 1 : 0;
    return '<div class="stepper">' + ["Applied", "Accepted", "Completed", "Paid"].map((t, k) => `<span class="${k < i || (a.paid && k == 3) ? "done" : k == i ? "cur" : ""}">${t}</span>`).join("") + "</div>";
  };
  function inv(a) {
    const c = S.camps.find((x) => x.id == a.c), cr = U(a.i), br = U(c.b), amt = cr.price, gst = Math.round(amt * 0.18);
    const ov = document.createElement("div");
    ov.className = "inv-ov";
    ov.innerHTML = `<div class="inv"><h3 class="display">Invoice PC-${String(a.id).padStart(4, "0")}</h3><p class="muted">Date: ${new Date().toLocaleDateString("en-IN")}</p><p><b>Billed to:</b> ${esc(br.name)}<br><b>Creator:</b> ${esc(cr.name)}<br><b>Campaign:</b> ${esc(c.title)}</p>
      <table><tr><td>Creator fee</td><td align="right">${inr(amt)}</td></tr><tr><td>GST (18%)</td><td align="right">${inr(gst)}</td></tr><tr><td><b>Total</b></td><td align="right"><b>${inr(amt + gst)}</b></td></tr></table>
      <div class="inv-btns"><button class="btn btn-solid sm" data-p="1">Print / Save as PDF</button> <button class="btn btn-outline sm" style="color:#0a0a0b" data-x="1">Close</button></div></div>`;
    ov.addEventListener("click", (e) => { if (e.target === ov || e.target.dataset.x) ov.remove(); if (e.target.dataset.p) window.print(); });
    document.body.appendChild(ov);
  }
  const tag = (s) => `<span class="tag ${s}">${ST[s]}</span>`;
  const err = (m) => { $("#pfErr").textContent = m; };
  const val = (id) => ($("#" + id) ? $("#" + id).value.trim() : "");
  // talk to the backend (sends the login token automatically)
  const api = (path, method, data) =>
    fetch(path, { method: method || "GET", headers: { "Content-Type": "application/json", Authorization: "Bearer " + load(TK, "") }, body: data ? JSON.stringify(data) : undefined })
      .catch(() => { throw new Error("Cannot reach the server. Run: node server.js"); })
      .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error(j.error || "Request failed"); e.status = r.status; throw e; } return j; });
  // login / signup / demo login -> backend
  async function auth(act, id) {
    try {
      let r;
      if (act == "signup") r = await api("/api/signup", "POST", { role: val("pfR"), name: val("pfNm"), email: val("pfE"), password: $("#pfP").value, niche: val("pfNi"), fol: +val("pfF"), price: +val("pfPr") });
      else { const [em, pw] = act == "demo" ? id.split("|") : [val("pfE"), $("#pfP").value]; r = await api("/api/login", "POST", { email: em, password: pw }); }
      store(TK, r.token);
      enter(r.user);
      if (act == "signup") S.users.filter((x) => x.role == "admin").forEach((x) => note(x.id, "New " + r.user.role + " signed up: " + r.user.name));
      save(); draw();
    } catch (e) { err(e.message); }
  }

  function authV() {
    const demo = [["brand@demo.com", "demo123", "Brand"], ["creator@demo.com", "demo123", "Creator"], ["admin@demo.com", "admin123", "Admin"]];
    return `<div class="pf-card auth">
      <div class="chips" style="margin-bottom:16px"><button class="chip ${tab == "li" ? "on" : ""}" data-act="tab" data-id="li">Login</button><button class="chip ${tab == "su" ? "on" : ""}" data-act="tab" data-id="su">Sign up</button></div>
      ${tab == "li"
        ? `<div class="pf-form col"><input id="pfE" type="email" placeholder="Email"><input id="pfP" type="password" placeholder="Password"><button class="btn btn-solid" data-act="login">Login</button></div>`
        : `<div class="pf-form col"><select id="pfR"><option value="creator">I am a Creator</option><option value="brand">I am a Brand</option></select>
           <input id="pfNm" placeholder="Name / Brand name"><input id="pfE" type="email" placeholder="Email"><input id="pfP" type="password" placeholder="Password (min 6 characters)">
           <div id="pfCr" class="pf-form col" style="gap:10px"><select id="pfNi"><option>Fitness</option><option>Beauty</option><option>Fashion</option><option>Lifestyle</option><option>Tech</option></select><input id="pfF" type="number" placeholder="Followers (in thousands)"><input id="pfPr" type="number" placeholder="Price per post (₹)"></div>
           <button class="btn btn-solid" data-act="signup">Create account</button></div>`}
      <p class="pf-err" id="pfErr"></p>
      <p class="muted" style="margin-top:12px">One-click demo login:</p>
      <div class="chips">${demo.map((d) => `<button class="chip" data-act="demo" data-id="${d[0]}|${d[1]}">${d[2]}</button>`).join("")}</div></div>`;
  }
  function brandV(me) {
    const camps = S.camps.filter((c) => c.b == me.id), apps = S.apps.filter((a) => camps.some((c) => c.id == a.c));
    const paid = apps.filter((a) => a.paid).reduce((s, a) => s + U(a.i).price, 0);
    return `<div class="pf-grid"><div class="pf-card"><span class="big">${camps.length}</span><small>Campaigns</small></div><div class="pf-card"><span class="big">${apps.length}</span><small>Applicants</small></div><div class="pf-card"><span class="big">${inr(paid)}</span><small>Paid out</small></div></div>
    <div class="pf-card"><b>Post a campaign</b><div class="pf-form" style="margin-top:10px"><input id="pfT" placeholder="Campaign title"><select id="pfN"><option>Fitness</option><option>Beauty</option><option>Fashion</option><option>Lifestyle</option><option>Tech</option></select><input id="pfB" type="number" placeholder="Budget (₹)"><input id="pfD" type="date" title="Deadline"><button class="btn btn-solid sm" data-act="post">Post</button></div><div id="pfPrev" class="pf-prev"></div></div>
    ${camps.map((c) => `<div class="pf-card"><b>${esc(c.title)}</b> <span class="muted">${c.niche} · ${inr(c.budget)}${c.dl ? " · ends " + c.dl : ""}</span>
      ${S.apps.filter((a) => a.c == c.id).map((a) => { const i = U(a.i); return `<div class="pf-row"><span>${esc(i.name)} <span class="muted">${i.fol}k · ${inr(i.price)}</span> ${tag(a.s)} ${a.paid ? "Paid ✔" : ""}</span><span class="stepw">${step(a)}</span><span>
      ${a.s == "P" ? `<button class="btn btn-solid sm" data-act="acc" data-id="${a.id}">Accept</button> <button class="btn btn-outline sm" data-act="rej" data-id="${a.id}">Reject</button>` : ""}
      ${a.s == "A" ? `<button class="btn btn-solid sm" data-act="done" data-id="${a.id}">Mark completed</button>` : ""}
      ${a.s == "C" && !a.paid ? `<button class="btn btn-solid sm" data-act="pay" data-id="${a.id}">Release payment</button>` : ""}${a.paid ? `<button class="btn btn-outline sm" data-act="inv" data-id="${a.id}">Invoice</button>` : ""}</span></div>`; }).join("") || '<div class="pf-row muted">No applicants yet</div>'}</div>`).join("") || '<p class="empty">You have no campaigns yet. Post one above.</p>'}`;
  }
  function creatorV(me) {
    const mine = S.apps.filter((a) => a.i == me.id), earned = mine.filter((a) => a.paid).length * me.price;
    const list = S.camps.filter((c) => nf == "All" || c.niche == nf);
    return `<div class="pf-grid"><div class="pf-card"><span class="big">${mine.length}</span><small>Applications</small></div><div class="pf-card"><span class="big">${inr(earned)}</span><small>Earned</small></div><div class="pf-card"><span class="big">${me.niche}</span><small>${me.fol}k followers · ${inr(me.price)}/post</small></div></div>
    <div class="chips" style="margin-bottom:16px">${["All", "Fitness", "Beauty", "Fashion", "Lifestyle", "Tech"].map((n) => `<button class="chip ${nf == n ? "on" : ""}" data-act="nf" data-id="${n}">${n}</button>`).join("")}</div>
    ${list.map((c) => { const a = mine.find((x) => x.c == c.id); return `<div class="pf-card pf-row" style="border-top:0"><span><b>${esc(c.title)}</b><br><span class="muted">${esc(U(c.b).name)} · ${c.niche} · ${inr(c.budget)}${c.dl ? " · ends " + c.dl : ""}</span></span>${a ? `<span>${tag(a.s)} ${a.paid ? "Paid ✔" : ""}</span><span class="stepw">${step(a)}</span>${a.paid ? `<button class="btn btn-outline sm" data-act="inv" data-id="${a.id}">Invoice</button>` : ""}` : me.ban ? '<span class="muted">Account banned</span>' : `<button class="btn btn-solid sm" data-act="apply" data-id="${c.id}">Apply</button>`}</div>`; }).join("") || '<p class="empty">No campaigns in this niche.</p>'}`;
  }
  function adminV() {
    const inq = window.srvInq || load("pc_inquiries", []), others = window.srvUsers || S.users.filter((u) => u.role != "admin");
    return `<div class="pf-grid"><div class="pf-card"><span class="big">${others.length}</span><small>Users</small></div><div class="pf-card"><span class="big">${S.camps.length}</span><small>Campaigns</small></div><div class="pf-card"><span class="big">${S.apps.length}</span><small>Applications</small></div><div class="pf-card"><span class="big">${inq.length}</span><small>Website inquiries</small></div></div>
    <div class="pf-card"><b>Users</b>${others.map((u) => `<div class="pf-row"><span>${esc(u.name)} <span class="muted">${u.role} · ${esc(u.email)}</span> ${u.ban ? '<span class="tag X">Banned</span>' : ""}</span><button class="btn btn-outline sm" data-act="ban" data-id="${u.id}">${u.ban ? "Unban" : "Ban"}</button></div>`).join("")}</div>
    <div class="pf-card"><b>Inquiries from the “Start a Campaign” form</b>${window.srvInq ? ' <span class="tag C">saved on server</span>' : ""}${inq.slice().reverse().map((i) => `<div class="pf-row"><span>${esc(i.name)} · ${esc(i.brand)}<br><span class="muted">${esc(i.service)} · ${esc(i.budget)} · ${esc(i.email)}</span></span></div>`).join("") || '<div class="pf-row muted">No inquiries yet. Submit the form on this page to see one here.</div>'}</div>`;
  }
  function draw() {
    const me = U(S.me), un = me ? S.notes.filter((n) => n.to == me.id && !n.r).length : 0;
    $("#pfWho").innerHTML = me ? `Logged in as <b>${esc(me.name)}</b> <span class="tag">${me.role}</span>` : '<span class="muted">Login or sign up to try the platform</span>';
    $("#pfBtns").innerHTML = (me ? `<button class="btn btn-outline" data-act="bell">🔔 ${un}</button> <button class="btn btn-outline" data-act="logout">Logout</button> ` : "") + '<button class="btn btn-outline" data-act="reset">Reset demo</button>';
    $("#pfNotes").innerHTML = me && open ? `<div class="pf-note">${S.notes.filter((n) => n.to == me.id).slice(-5).reverse().map((n) => (n.r ? "" : "● ") + esc(n.t)).join("<br>") || "No notifications yet."}</div>` : "";
    $("#pfView").innerHTML = !me ? authV() : me.role == "brand" ? brandV(me) : me.role == "creator" ? creatorV(me) : adminV();
    if (me && me.role == "admin") syncInq();
    prev();
  }
  // admin: load inquiries from the backend (falls back to localStorage if no server)
  let inqBusy = false;
  function syncInq() {
    if (inqBusy) return;
    inqBusy = true;
    Promise.all([api("/api/inquiries"), api("/api/users")]).then(([inq, us]) => {
      inqBusy = false;
      if (JSON.stringify([inq, us]) != JSON.stringify([window.srvInq, window.srvUsers])) { window.srvInq = inq; window.srvUsers = us; draw(); }
    }).catch(() => { inqBusy = false; });
  }
  // live preview of the campaign being typed (what creators will see)
  function prev() {
    const el = $("#pfPrev");
    if (!el) return;
    const me = U(S.me), t = val("pfT") || "Your campaign title", n = val("pfN"), b = +val("pfB"), d = val("pfD");
    const m = S.users.filter((u) => u.role == "creator" && u.niche == n && !u.ban).length;
    el.innerHTML = `<small class="muted">LIVE PREVIEW · what creators will see</small><div class="pf-card" style="margin:8px 0 0"><b>${esc(t)}</b><br><span class="muted">${esc(me.name)} · ${n} · ${b ? inr(b) : "₹ —"}${d ? " · ends " + d : ""}</span><br><span class="tag">${m} matching creator${m == 1 ? "" : "s"}</span>${b && m ? ` <span class="muted">≈ ${inr(Math.round(b / m))} per creator</span>` : ""}</div>`;
  }
  function enter(u) {
    const i = S.users.findIndex((x) => x.id == u.id);
    if (i < 0) S.users.push(u); else Object.assign(S.users[i], u);
    S.me = u.id; open = false; nf = "All";
  }
  $("#platform").addEventListener("input", (e) => { if (/^pf[TNBD]$/.test(e.target.id)) prev(); });
  $("#platform").addEventListener("change", (e) => {
    if (e.target.id == "pfR") $("#pfCr").style.display = e.target.value == "creator" ? "" : "none";
  });
  $("#platform").addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const act = b.dataset.act, id = b.dataset.id, me = U(S.me), a = S.apps.find((x) => x.id == id);
    if (act == "tab") tab = id;
    else if (act == "login" || act == "demo" || act == "signup") return auth(act, id);
    else if (act == "logout") { api("/api/logout", "POST").catch(() => {}); store(TK, ""); S.me = null; window.srvInq = window.srvUsers = null; }
    else if (act == "bell") { open = !open; if (!open) S.notes.forEach((n) => { if (n.to == S.me) n.r = 1; }); }
    else if (act == "reset") { if (!confirm("Reset all demo data and accounts?")) return; S = seed(); tab = "li"; store(TK, ""); }
    else if (act == "nf") nf = id;
    else if (act == "post") {
      const t = val("pfT"), bud = +val("pfB"), n = val("pfN");
      if (!t || !bud) return alert("Enter a title and budget");
      S.camps.push({ id: S.id++, b: me.id, title: t, niche: n, budget: bud, dl: val("pfD") });
      S.users.filter((u) => u.role == "creator" && u.niche == n && !u.ban).forEach((u) => note(u.id, "New " + n + " campaign: " + t));
    }
    else if (act == "apply") { const c = S.camps.find((x) => x.id == id); S.apps.push({ id: S.id++, c: c.id, i: me.id, s: "P", paid: 0 }); note(c.b, me.name + " applied to " + c.title); }
    else if (act == "ban") { api("/api/users/ban?id=" + id, "POST").then((r) => { const u = U(id); if (u) u.ban = r.ban; save(); draw(); }).catch((e) => alert(e.message)); return; }
    else if (act == "inv") inv(a);
    else if (a) {
      const m = { acc: ["A", "accepted"], rej: ["X", "rejected"], done: ["C", "marked completed"] };
      if (act == "pay") { a.paid = 1; note(a.i, "Payment of " + inr(U(a.i).price) + " released for " + S.camps.find((x) => x.id == a.c).title); inv(a); }
      else { a.s = m[act][0]; note(a.i, "Your application for " + S.camps.find((x) => x.id == a.c).title + " was " + m[act][1]); }
    }
    save(); draw();
  });
  draw();
  // keep the person logged in after a page refresh (if the token is still valid)
  if (load(TK, "")) api("/api/me").then((r) => { enter(r.user); save(); draw(); }).catch((e) => { if (e.status == 401 || e.status == 403) { store(TK, ""); S.me = null; save(); draw(); } });
  else if (S.me) { S.me = null; save(); draw(); }
})();

// ---------- 11. Live campaign estimator (sliders -> cost, reach, ROI) ----------
(function () {
  const inr = (n) => "₹" + Math.round(n).toLocaleString("en-IN");
  const num = (n) => Math.round(n).toLocaleString("en-IN");
  let plan = "";
  function calc() {
    const n = $("#esN").value, cr = +$("#esC").value, po = +$("#esP").value, wk = +$("#esW").value, aov = +$("#esV").value || 0;
    $("#esCv").textContent = cr; $("#esPv").textContent = po; $("#esWv").textContent = wk;
    const pool = window.getCreators().filter((c) => c[1] === n), list = pool.length ? pool : window.getCreators();
    const avg = (i) => list.reduce((s, c) => s + c[i], 0) / list.length;
    const cost = cr * po * avg(4), reach = cr * po * avg(2) * 1000 * 0.35, eng = reach * avg(3) / 100;
    const clicks = reach * 0.02, orders = clicks * 0.03, rev = orders * aov, roi = cost ? ((rev - cost) / cost) * 100 : 0;
    const w = Array.from({ length: wk }, (_, i) => Math.pow(0.8, i)), mx = w[0], sum = w.reduce((a, b) => a + b, 0);
    plan = `Plan: ${cr} ${n} creators x ${po} posts over ${wk} weeks. Est. cost ${inr(cost)}, est. reach ${num(reach)}, est. ROI ${Math.round(roi)}%.`;
    const card = (v, l, c) => `<div class="pf-card"><span class="big" ${c ? `style="color:${c}"` : ""}>${v}</span><small>${l}</small></div>`;
    $("#esOut").innerHTML = `<div class="es-cards">${card(inr(cost), "Total cost")}${card(num(reach), "Estimated reach")}${card(num(eng), "Engagements")}${card(num(clicks), "Clicks (2% CTR)")}${card(num(orders), "Orders (3% conv.)")}${card(inr(rev), "Revenue")}${card(Math.round(roi) + "%", "ROI", roi >= 0 ? "#4cc27a" : "#e4231b")}${card(inr(reach ? (cost / reach) * 1000 : 0), "Cost per 1000 reach")}</div>
      <small class="muted">Weekly reach</small><div class="es-bars">${w.map((x, i) => `<div title="${num((x / sum) * reach)}"><i style="height:${(x / mx) * 100}%"></i><small>W${i + 1}</small></div>`).join("")}</div>
      <p class="muted" style="margin-top:28px">Based on the average price, followers and engagement of ${list.length} ${pool.length ? n : "all"} creators. Reach = 35% of followers; reach drops 20% each week.</p>`;
  }
  $("#estimator").addEventListener("input", calc);
  $("#esBtn").addEventListener("click", () => { campaignForm.elements.message.value = plan; openModal(); });
  calc();
})();
