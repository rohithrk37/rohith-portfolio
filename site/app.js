/* Rohith RK — portfolio interactions. Vanilla JS, no dependencies.
   Runs from file:// and GitHub Pages. Demo data comes only from the
   showcase projects in ../projects/ and their verified results. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Dark / light theme (persisted, default dark) ---------- */
  var themeBtn = $("#themeToggle");
  function currentTheme() { return document.documentElement.getAttribute("data-theme") || "dark"; }
  function paintThemeBtn() {
    if (!themeBtn) return;
    themeBtn.textContent = currentTheme() === "dark" ? "☾" : "☀";
    themeBtn.setAttribute("aria-label", "Switch to " + (currentTheme() === "dark" ? "light" : "dark") + " mode");
  }
  if (themeBtn) {
    paintThemeBtn();
    themeBtn.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem("rohith-theme", next); } catch (e) {}
      paintThemeBtn();
    });
  }

  /* ---------- Scroll reveals ---------- */
  var revealEls = $$(".reveal");
  if ("IntersectionObserver" in window) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("visible"); ro.unobserve(e.target); } });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) { ro.observe(el); });
  } else { revealEls.forEach(function (el) { el.classList.add("visible"); }); }

  /* ---------- Animated metric counters ---------- */
  function animateCount(el) {
    var target = parseFloat(el.getAttribute("data-target"));
    var suffix = el.getAttribute("data-suffix") || "";
    var decimals = (el.getAttribute("data-target").indexOf(".") >= 0) ? 1 : 0;
    var start = null, dur = 1400;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      var val = target * eased;
      el.textContent = (decimals ? val.toFixed(1) : Math.round(val)) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var counted = new WeakSet();
  if ("IntersectionObserver" in window) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting && !counted.has(e.target)) { counted.add(e.target); animateCount(e.target); co.unobserve(e.target); }
      });
    }, { threshold: 0.5 });
    $$(".count").forEach(function (el) { co.observe(el); });
  } else { $$(".count").forEach(animateCount); }

  /* ---------- Hero canvas: drifting particle network ---------- */
  (function heroCanvas() {
    var canvas = $("#heroCanvas");
    if (!canvas || !canvas.getContext) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var ctx = canvas.getContext("2d"), pts = [], w = 0, h = 0, raf = 0;
    function resize() {
      var r = canvas.parentElement.getBoundingClientRect();
      w = canvas.width = r.width; h = canvas.height = r.height;
      pts = [];
      var n = Math.min(70, Math.floor(w / 18));
      for (var i = 0; i < n; i++) pts.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35 });
    }
    function tick() {
      ctx.clearRect(0, 0, w, h);
      pts.forEach(function (p) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        ctx.fillStyle = "rgba(110,231,183,0.7)";
        ctx.beginPath(); ctx.arc(p.x, p.y, 1.6, 0, Math.PI * 2); ctx.fill();
      });
      for (var i = 0; i < pts.length; i++) for (var j = i + 1; j < pts.length; j++) {
        var dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y, d = Math.sqrt(dx * dx + dy * dy);
        if (d < 130) { ctx.strokeStyle = "rgba(56,189,248," + (0.22 * (1 - d / 130)) + ")"; ctx.beginPath(); ctx.moveTo(pts[i].x, pts[i].y); ctx.lineTo(pts[j].x, pts[j].y); ctx.stroke(); }
      }
      raf = requestAnimationFrame(tick);
    }
    resize(); tick();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) cancelAnimationFrame(raf); else raf = requestAnimationFrame(tick);
    });
  })();

  /* ---------- Skill constellation + expertise filter ----------
     Skills are grounded in the showcase projects only. */
  var SKILLS = [
    ["RAG", "rag", "genai"], ["Retrieval", "retrieval", "genai"], ["Embeddings", "embeddings", "genai"],
    ["Prompt engineering", "prompt engineering", "genai"], ["Evaluation", "evaluation", "genai"],
    ["OpenAI API", "openai api", "genai"], ["LangChain concepts", "langchain", "genai"],
    ["TF-IDF", "tf-idf", "genai"], ["Vector search", "vector search", "genai"],
    ["Hugging Face concepts", "hugging face", "genai"], ["Streamlit concepts", "streamlit", "genai"],
    ["scikit-learn", "scikit-learn", "ml"], ["PyTorch concepts", "pytorch", "ml"],
    ["Pandas", "pandas", "ml"], ["NumPy", "numpy", "ml"], ["SQL", "sql", "ml"],
    ["ETL", "etl", "ml"], ["Model evaluation", "model evaluation", "ml"],
    ["FastAPI", "fastapi", "apis"], ["REST", "rest", "apis"], ["Docker", "docker", "apis"],
    ["GitHub Actions", "github actions", "apis"], ["CI", "ci", "apis"], ["Python", "python", "apis"],
    ["PostgreSQL", "postgresql", "apis"], ["SQLite", "sqlite", "apis"],
    ["NL-to-SQL", "nl-to-sql", "genai"], ["Agents", "agents", "genai"]
  ];
  var cloud = $("#skillCloud"), resultEl = $("#constellationResult"), clearBtn = $("#clearFilter");
  var activeSkill = null, activeArea = null;

  if (cloud) SKILLS.forEach(function (s) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "skill-chip"; b.textContent = s[0];
    b.setAttribute("data-key", s[1]); b.setAttribute("data-area", s[2]);
    b.addEventListener("click", function () {
      if (activeSkill === s[0]) { clearFilter(); } else { setSkill(s[0], s[1], s[2]); }
    });
    cloud.appendChild(b);
  });

  function applyFilter() {
    var items = $$(".work-card");
    var shown = 0;
    items.forEach(function (item) {
      var skills = (item.getAttribute("data-skills") || "").toLowerCase();
      var areas = (item.getAttribute("data-areas") || "").toLowerCase();
      var ok = true;
      if (activeSkill) {
        var key = SKILLS.filter(function (s) { return s[0] === activeSkill; })[0][1];
        ok = skills.indexOf(key) >= 0;
        if (!ok && key === "rag") ok = skills.indexOf("retrieval") >= 0 || skills.indexOf("tf-idf") >= 0;
        if (!ok && key === "ci") ok = skills.indexOf("github actions") >= 0 || skills.indexOf("docker") >= 0;
        if (!ok && key === "pytorch") ok = skills.indexOf("scikit-learn") >= 0;
      }
      if (ok && activeArea) ok = areas.indexOf(activeArea) >= 0 || skills.indexOf(activeArea) >= 0;
      item.classList.toggle("dim", !ok);
      item.classList.toggle("highlight", !!ok && (!!activeSkill || !!activeArea));
      if (ok) shown++;
    });
    $$(".expertise-card").forEach(function (c) {
      var on = !activeArea || c.getAttribute("data-area") === activeArea;
      c.classList.toggle("active", !!activeArea && on);
      c.classList.toggle("dim", !!activeArea && !on);
      c.setAttribute("aria-pressed", String(!!activeArea && on));
    });
    $$(".skill-chip").forEach(function (c) { c.classList.toggle("active", c.textContent === activeSkill); });
    if (!resultEl) return;
    if (activeSkill || activeArea) {
      resultEl.textContent = "Filtering by " + (activeSkill ? "skill \u201c" + activeSkill + "\u201d" : "") +
        (activeSkill && activeArea ? " + " : "") + (activeArea ? "area \u201c" + activeArea + "\u201d" : "") +
        " — " + shown + " of " + items.length + " projects match. Dimmed items don't use it.";
      clearBtn.hidden = false;
    } else {
      resultEl.textContent = "Showing everything. Pick a skill to filter the projects below.";
      clearBtn.hidden = true;
    }
  }
  function setSkill(label, key, area) { activeSkill = label; activeArea = null; applyFilter(); scrollToWork(); }
  function clearFilter() { activeSkill = null; activeArea = null; applyFilter(); }
  function scrollToWork() { var w = $("#projects"); if (w) w.scrollIntoView({ behavior: "smooth", block: "start" }); }
  if (clearBtn) clearBtn.addEventListener("click", clearFilter);

  $$(".expertise-card").forEach(function (card) {
    function toggle() {
      var area = card.getAttribute("data-area");
      if (activeArea === area && !activeSkill) { clearFilter(); }
      else { activeArea = area; activeSkill = null; applyFilter(); }
    }
    card.addEventListener("click", toggle);
    card.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
  });

  /* ---------- Mini-RAG: client-side TF-IDF over the showcase projects ---------- */
  var DOCS = [
    { id: "D1", title: "RAG Doc Q&A — retrieval with citations", text: "RAG Doc Q&A is a FastAPI service with TF-IDF retrieval over 12 sample docs. It chunks documents, retrieves the top-k chunks with similarity scores, and composes a grounded answer with citations. It has 5 pytest tests passing." },
    { id: "D2", title: "Data Copilot — plain English to SQL", text: "Data Copilot turns plain-English questions into executable SQL with a schema-aware, rule-based translator and a read-only SQLite executor that only allows SELECT, blocks forbidden keywords, and forces a LIMIT. The seeded database has 60 customers, 30 products and 200 orders. The top customer by spend is Noah Brown at $11,512.40, followed by Ivy Ali at $9,280.84. It has 5 pytest tests passing." },
    { id: "D3", title: "Risk Predictor — scikit-learn risk scoring", text: "The Risk Predictor trains a scikit-learn pipeline on synthetic portfolio data and serves predictions from a FastAPI /predict endpoint. Logistic Regression scored accuracy 0.7817 and F1 0.5911, beating the 0.70 majority-class baseline. It has 3 pytest tests passing." },
    { id: "D4", title: "Auto Email Agent — drafting with PII redaction", text: "The Auto Email Agent classifies email intent as outreach, follow-up, reminder or thank-you, drafts with formal, friendly or concise tone, and redacts PII such as email addresses and phone numbers. It has 5 pytest tests passing." },
    { id: "D5", title: "LLM Eval Harness — measuring RAG answers", text: "The LLM Eval Harness measures faithfulness, relevance, citation coverage and latency. Run against the real RAG retriever it reported average faithfulness 1.0, relevance 0.59, citation coverage 1.0 and latency around 1.2 ms, with grounded share 1.0. It has 5 pytest tests passing." },
    { id: "D6", title: "basic-starter — first public repo", text: "basic-starter is a basic Python starter and Rohith RK's first public repo on GitHub, at github.com/rohithrk37/basic-starter." },
    { id: "D7", title: "Portfolio by the numbers — verified totals", text: "This portfolio has 5 showcase projects with 23 pytest tests passing and 0 failing, 5 FastAPI services, one Dockerfile per project, and GitHub Actions CI on Python 3.11." },
    { id: "D8", title: "RAG sample corpus — what the docs cover", text: "The RAG Doc Q&A sample corpus has 12 short docs covering retrieval-augmented generation, vector search and embeddings, chunking strategies, FastAPI for ML services, scikit-learn pipelines, evaluating RAG systems, prompt engineering, Docker and deployment, SQL and data pipelines, PyTorch for deep learning, and model monitoring." }
  ];
  var STOP = new Set(("a an the and or of to in on for with by at from is are was were did do does what how much many he his her their it its this that these those as be been have has had i you we he she it they them his her its our your my me him us them who whom which when where why can could should would will shall may might".split(" ")));
  function tokens(s) {
    return s.toLowerCase().replace(/[^a-z0-9%+.\- ]/g, " ").split(/\s+/)
      .filter(function (t) { return t.length > 1 && !STOP.has(t); });
  }
  var DF = {}, N = DOCS.length;
  DOCS.forEach(function (d) {
    var seen = {};
    tokens(d.text).forEach(function (t) { seen[t] = true; });
    Object.keys(seen).forEach(function (t) { DF[t] = (DF[t] || 0) + 1; });
  });
  function tfidfVec(text) {
    var counts = {}, total = 0;
    tokens(text).forEach(function (t) { counts[t] = (counts[t] || 0) + 1; total++; });
    var vec = {};
    Object.keys(counts).forEach(function (t) {
      var idf = Math.log((N + 1) / ((DF[t] || 0) + 1)) + 1;
      vec[t] = (counts[t] / Math.max(total, 1)) * idf;
    });
    return vec;
  }
  function cosine(a, b) {
    var dot = 0, na = 0, nb = 0, t;
    for (t in a) { na += a[t] * a[t]; if (b[t]) dot += a[t] * b[t]; }
    for (t in b) nb += b[t] * b[t];
    if (!na || !nb) return 0;
    return dot / (Math.sqrt(na) * Math.sqrt(nb));
  }
  var docVecs = DOCS.map(function (d) { return tfidfVec(d.text); });

  var ragForm = $("#ragForm"), ragQuery = $("#ragQuery"), ragStatus = $("#ragStatus"),
      ragResults = $("#ragResults"), ragChunks = $("#ragChunks"), ragAnswer = $("#ragAnswer");
  function runRag(q) {
    var qv = tfidfVec(q);
    var scored = DOCS.map(function (d, i) { return { doc: d, score: cosine(qv, docVecs[i]) }; })
      .sort(function (a, b) { return b.score - a.score; });
    var top = scored.slice(0, 3);
    ragStatus.textContent = "Retrieved top 3 of " + N + " documents · best cosine similarity " + top[0].score.toFixed(3) + " · " + (top[0].score < 0.08 ? "low relevance — answer will say so" : "grounded answer below");
    ragChunks.innerHTML = "";
    top.forEach(function (r, i) {
      var li = document.createElement("li");
      var src = document.createElement("div"); src.className = "src";
      src.textContent = "[" + (i + 1) + "] " + r.doc.id + " — " + r.doc.title;
      var body = document.createElement("div"); body.textContent = r.doc.text;
      var sc = document.createElement("div"); sc.className = "score"; sc.textContent = "similarity " + r.score.toFixed(3);
      li.appendChild(src); li.appendChild(body); li.appendChild(sc);
      ragChunks.appendChild(li);
    });
    if (top[0].score < 0.08) {
      ragAnswer.textContent = "I couldn't find anything relevant in Rohith's project documents for that question, so I won't guess. Try asking about the RAG project, Data Copilot, the Risk Predictor, or the Eval Harness.";
    } else {
      ragAnswer.textContent = "Based on the retrieved documents: " + top[0].doc.text + " " +
        (top[1].score >= 0.08 ? "Related context: " + top[1].doc.text : "") +
        " [1]" + (top[1].score >= 0.08 ? " [2]" : "");
    }
    ragResults.hidden = false;
  }
  if (ragForm) ragForm.addEventListener("submit", function (e) { e.preventDefault(); runRag(ragQuery.value.trim() || "What did Rohith build?"); });
  $$(".sample-q").forEach(function (b) {
    b.addEventListener("click", function () { ragQuery.value = b.getAttribute("data-q"); runRag(ragQuery.value); document.getElementById("demos").scrollIntoView({ behavior: "smooth" }); });
  });

  /* ---------- Ask about Rohith — portfolio-only answers ---------- */
  var FACTS = [
    { k: ["rohith", "who", "about you", "yourself"], a: "Rohith RK is a developer building AI products in Python — retrieval systems, LLM agents and ML services that actually run. This portfolio is built around working code: every project has runnable code, tests and a Dockerfile." },
    { k: ["data copilot", "copilot", "nl-to-sql", "nl to sql", "sql", "top customer", "noah"], a: "Data Copilot turns plain-English questions into executable SQL, with a read-only SQLite executor over 60 customers, 30 products and 200 seeded orders. The top customer by spend is Noah Brown at $11,512.40. See ../projects/data-copilot/ — 5 pytest tests passing." },
    { k: ["rag", "retrieval", "document", "doc q"], a: "RAG Doc Q&A is a FastAPI service with TF-IDF retrieval over 12 sample docs, returning grounded, cited answers. See ../projects/rag-doc-qa/ — 5 pytest tests passing. Try the mini-RAG demo in the Live demos section." },
    { k: ["risk", "predictor", "accuracy", "f1"], a: "The Risk Predictor is a scikit-learn model served by FastAPI /predict. Logistic Regression scored accuracy 0.7817 and F1 0.5911, beating the 0.70 majority-class baseline. See ../projects/risk-predictor/ — 3 pytest tests passing." },
    { k: ["email", "auto email", "draft", "pii", "redact"], a: "The Auto Email Agent classifies intent (outreach, follow-up, reminder, thank-you), drafts with formal, friendly or concise tone, and redacts PII. See ../projects/auto-email-agent/ — 5 pytest tests passing." },
    { k: ["eval", "harness", "faithfulness", "measure"], a: "The LLM Eval Harness measures faithfulness, relevance, citation coverage and latency. On the real RAG retriever it reported faithfulness 1.0, relevance 0.59, citation coverage 1.0 and latency around 1.2 ms. See ../projects/llm-eval-harness/ — 5 pytest tests passing." },
    { k: ["test", "tests", "passing", "fail"], a: "23 pytest tests passing, 0 failing, across the 5 showcase projects: 5 + 5 + 3 + 5 + 5." },
    { k: ["skill"], a: "GenAI and LLMs: RAG, retrieval, embeddings, prompt engineering, evaluation, OpenAI API, LangChain concepts, TF-IDF / vector search. ML and data: scikit-learn, PyTorch concepts, Pandas, NumPy, SQL, ETL. APIs, Cloud and DevOps: FastAPI, REST, Docker, GitHub Actions, CI, Python, PostgreSQL / SQLite." },
    { k: ["github", "contact", "reach", "find"], a: "Find Rohith on GitHub: github.com/rohithrk37. The portfolio repo is github.com/rohithrk37/rohith-portfolio and the first public repo is github.com/rohithrk37/basic-starter. No email or phone is listed here." },
    { k: ["basic-starter", "basic starter", "first repo"], a: "basic-starter is a basic Python starter — Rohith's first public repo on GitHub: github.com/rohithrk37/basic-starter." },
    { k: ["project"], a: "Six projects: RAG Doc Q&A, Data Copilot, Risk Predictor, Auto Email Agent, LLM Eval Harness — 5 runnable showcases, 23 tests passing — plus basic-starter, Rohith's first public repo." },
    { k: ["docker", "deploy", "cloud", "ci"], a: "Every showcase project has a Dockerfile and the repo has GitHub Actions CI (Python 3.11) running pytest for all 5 projects. Each project also exposes a FastAPI service." },
    { k: ["job", "work", "career", "employ", "degree", "education", "experience"], a: "This portfolio lists no employment history or degrees — it is built around the working projects above. I won't invent a career history." }
  ];
  var askForm = $("#askForm"), askQuery = $("#askQuery"), askAnswer = $("#askAnswer");
  function answerAsk(q) {
    var lower = q.toLowerCase(), best = null, bestScore = 0;
    FACTS.forEach(function (f) {
      var score = 0;
      f.k.forEach(function (kw) { if (lower.indexOf(kw) >= 0) score += kw.length; });
      if (score > bestScore) { bestScore = score; best = f; }
    });
    askAnswer.textContent = best
      ? best.a
      : "That isn't in the portfolio I was given, so I won't invent it. I can answer about Rohith's projects, skills, tests, or GitHub — try one of the suggestions above.";
  }
  if (askForm) askForm.addEventListener("submit", function (e) { e.preventDefault(); answerAsk(askQuery.value.trim()); });
  $$(".ask-suggestions button").forEach(function (b) {
    b.addEventListener("click", function () { askQuery.value = b.getAttribute("data-q"); answerAsk(askQuery.value); });
  });
})();
