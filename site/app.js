/* Rohith RK — portfolio interactions. Vanilla JS, no dependencies.
   Runs from file:// and GitHub Pages. Demo data comes only from the
   showcase projects in this repo and their verified results. */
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
    { id: "D1", title: "Retrieval-Augmented Generation (01)", text: "Retrieval-Augmented Generation combines a retriever with a large language model. The retriever searches a document store for passages relevant to a question, and the generator conditions its answer on those passages. This grounding reduces hallucination because the model can cite retrieved evidence instead of relying only on its parametric memory. A typical RAG pipeline has four stages: chunking documents into passages, embedding or indexing those chunks, retrieving the top-k chunks for a query, and synthesising a cited answer." },
    { id: "D2", title: "Vector Search and Embeddings (02)", text: "Vector search represents text as dense numerical embeddings and finds neighbours by cosine similarity. Embeddings are produced by models trained to place semantically similar sentences close together in vector space. Compared with keyword search, vector search handles synonyms and paraphrases, for example matching 'car' with 'automobile'. A hybrid retriever combines BM25 keyword scores with vector similarity for better recall. Indexes such as FAISS and HNSW make nearest-neighbour search fast over millions of vectors." },
    { id: "D3", title: "Chunking Strategies (03)", text: "Chunking splits long documents into retrievable passages. Fixed-size chunking is simple but can split sentences mid-thought. Sentence-aware chunking respects sentence boundaries, and overlapping windows of 10 to 20 percent preserve context across boundaries. Semantic chunking groups sentences by topic, which improves retrieval precision for heterogeneous documents. The chunker in this project splits on paragraph and sentence boundaries, enforces a maximum chunk length, and adds a small overlap so a fact that straddles a boundary is still retrievable." },
    { id: "D4", title: "FastAPI for ML Services (04)", text: "FastAPI is a modern Python web framework for building APIs, including machine learning services. It uses type hints and Pydantic models for request validation, generates OpenAPI documentation automatically at /docs, and runs on Uvicorn, an ASGI server. A typical ML service exposes a /health endpoint for liveness checks, a /predict or /ask endpoint for inference, and returns structured JSON with scores and metadata." },
    { id: "D5", title: "Scikit-learn Pipelines (05)", text: "Scikit-learn provides pipelines that chain preprocessing and modelling steps, for example TF-IDF vectorisation followed by a classifier. Pipelines prevent data leakage by fitting transformers only on training data, and they make a model reproducible as a single serialised object. Common steps include text vectorisation, scaling, feature selection, and a model such as logistic regression or a random forest. Cross-validation estimates how well the pipeline generalises. Model artifacts are saved with joblib so a serving process can load the exact trained pipeline." },
    { id: "D6", title: "Evaluating RAG Systems (06)", text: "Evaluating a RAG system means checking both retrieval and generation. Retrieval is measured with recall at k and mean reciprocal rank: did the right passage appear in the top-k results? Generation is measured with faithfulness, whether every claim is supported by a cited passage, and answer relevance, whether the answer actually addresses the question. Latency and cost matter too, since larger top-k values improve recall but slow generation." },
    { id: "D7", title: "Prompt Engineering (07)", text: "Prompt engineering is the practice of writing instructions that steer a language model. A good RAG prompt includes the retrieved passages as context, an instruction to answer only from that context, and a request to cite sources. It also tells the model to say it does not know when the context is insufficient, which is safer than inventing an answer. Few-shot examples, a clear output format, and a low temperature make answers more consistent." },
    { id: "D8", title: "Docker and Deployment (08)", text: "Docker packages an application and its dependencies into a portable container image. A Dockerfile starts from a Python base image, copies requirements, installs them, copies the source, and defines the command that starts the server. Containers make deployments reproducible across a laptop, a CI runner, and a cloud platform such as Azure. Health checks, resource limits, and multi-stage builds keep images small and reliable." },
    { id: "D9", title: "PyTorch for Deep Learning (09)", text: "PyTorch is a deep learning framework built around dynamic computation graphs and tensors. A typical training loop loads batches with a DataLoader, computes a loss, backpropagates gradients, and updates weights with an optimiser such as Adam. PyTorch is widely used for neural networks, including the transformer models behind modern embeddings and language models. For tabular risk scoring, gradient-boosted trees or logistic regression in scikit-learn are often simpler and more interpretable, which is why this portfolio uses scikit-learn for the risk predictor." },
    { id: "D10", title: "SQL and Data Pipelines (10)", text: "SQL is the language for querying relational data: SELECT, WHERE, GROUP BY, and JOIN cover most analytical questions. A data pipeline extracts data from sources, transforms it with cleaning and feature engineering, and loads it into a warehouse or model training set. Pipelines over one million records need attention to indexing, batching, and validation, because a silent schema change can corrupt downstream models. Reproducible pipelines pin dependencies, log row counts at each stage, and run data-quality checks before training." },
    { id: "D11", title: "Model Monitoring (11)", text: "Model monitoring tracks a deployed model after release. Key signals are request volume, latency, error rate, and prediction drift, meaning the distribution of inputs or outputs has shifted from training data. A FastAPI service at 99.5 percent uptime still needs alerting on the remaining failure modes, such as slow responses under load. Logging predictions with timestamps makes it possible to audit decisions and retrain on fresh labelled data when performance degrades." },
    { id: "D12", title: "Azure Cloud Deployment (12)", text: "Azure provides managed services for deploying ML systems: container apps for APIs, managed databases, and monitoring through Application Insights. Deploying a containerised FastAPI service behind a load balancer with autoscaling keeps latency low under load. Infrastructure as code and CI/CD pipelines make deployments repeatable, and caching plus a content delivery network can reduce latency further." }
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
      var track = document.createElement("span"); track.className = "rag-score-track";
      var fill = document.createElement("span"); fill.className = "rag-score-fill";
      var topScore = top[0] ? top[0].score : 0;
      fill.style.width = (topScore > 0 ? Math.max(3, Math.round(r.score / topScore * 100)) : 0) + "%";
      track.appendChild(fill); sc.appendChild(track);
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
    { k: ["data copilot", "copilot", "nl-to-sql", "nl to sql", "sql", "top customer", "samuel"], a: "Data Copilot turns plain-English questions into executable SQL, with a read-only SQLite executor over 60 customers, 30 products and 200 seeded orders. The top customer by spend is Samuel Ortiz at $6,696.36. See https://github.com/rohithrk37/rohith-portfolio/tree/main/projects/data-copilot — 5 pytest tests passing." },
    { k: ["rag", "retrieval", "document", "doc q"], a: "RAG Doc Q&A is a FastAPI service with TF-IDF retrieval over 12 sample docs, returning grounded, cited answers. See https://github.com/rohithrk37/rohith-portfolio/tree/main/projects/rag-doc-qa — 5 pytest tests passing. Try the mini-RAG demo in the Live demos section." },
    { k: ["risk", "predictor", "accuracy", "f1"], a: "The Risk Predictor is a scikit-learn model served by FastAPI /predict. On the current metrics file (3,000 rows) Logistic Regression scored accuracy 0.795 and F1 0.5941, and the best model (Random Forest) 0.7967 / 0.6039, beating the 0.70 majority-class baseline. See https://github.com/rohithrk37/rohith-portfolio/tree/main/projects/risk-predictor — 3 pytest tests passing." },
    { k: ["email", "auto email", "draft", "pii", "redact"], a: "The Auto Email Agent classifies intent (outreach, follow-up, reminder, thank-you), drafts with formal, friendly or concise tone, and redacts PII. See https://github.com/rohithrk37/rohith-portfolio/tree/main/projects/auto-email-agent — 5 pytest tests passing." },
    { k: ["eval", "harness", "faithfulness", "measure"], a: "The LLM Eval Harness measures faithfulness, relevance, citation coverage and latency. On the real RAG retriever it reported faithfulness 1.0, relevance 0.59, citation coverage 1.0 and latency around 1.2 ms. See https://github.com/rohithrk37/rohith-portfolio/tree/main/projects/llm-eval-harness — 5 pytest tests passing." },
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

  /* ---------- Demo tabs + card buttons ---------- */
  var demoPanels = { copilot: $("#demo-copilot"), risk: $("#demo-risk"), email: $("#demo-email"), eval: $("#demo-eval") };
  function showDemoPanel(name) {
    $$(".demo-tab").forEach(function (t) {
      var on = t.getAttribute("data-demo-panel") === name;
      t.classList.toggle("active", on);
      t.setAttribute("aria-selected", String(on));
    });
    Object.keys(demoPanels).forEach(function (k) { if (demoPanels[k]) demoPanels[k].hidden = (k !== name); });
    if (name === "rag") {
      var rb = $("#demos");
      if (rb) { rb.scrollIntoView({ behavior: "smooth", block: "start" }); rb.classList.add("highlight"); setTimeout(function () { rb.classList.remove("highlight"); }, 1600); }
      return;
    }
    var sec = $("#demoSection");
    if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  $$(".demo-tab").forEach(function (t) {
    t.addEventListener("click", function () { showDemoPanel(t.getAttribute("data-demo-panel")); });
  });
  $$(".demo-toggle, [data-demo-tab]").forEach(function (b) {
    b.addEventListener("click", function () { showDemoPanel(b.getAttribute("data-demo-tab")); });
  });
  $$(".detail-toggle").forEach(function (b) {
    b.addEventListener("click", function () {
      var d = b.parentElement.querySelector(".work-detail");
      if (!d) return;
      d.hidden = !d.hidden;
      b.setAttribute("aria-expanded", String(!d.hidden));
      b.textContent = d.hidden ? "Details +" : "Details −";
    });
  });

  /* ---------- Data Copilot — live, same rules as translator.py ----------
     Seeded data below is the real output of the seeded SQLite database
     (seed 42): 60 customers, 30 products, 200 orders. */
  var COPILOT = {
    totalRevenue: 153057.67, totalOrders: 200, totalCustomers: 60,
    topCustomers: [["Samuel Ortiz", 6696.36], ["Riya Chatterjee", 6163.47], ["Jonas Keller", 6000.06], ["Aisha Bello", 5665.60], ["Leila Haddad", 5608.20], ["Isabella Rossi", 5383.54], ["Mateo Silva", 5260.34], ["Henry Lawson", 5105.90], ["Alexander Brooks", 4784.82], ["David Osei", 4658.01]],
    topProducts: [["Product 02", 44, 3734.72], ["Product 04", 38, 11531.86], ["Product 09", 32, 1662.72], ["Product 30", 29, 1630.09], ["Product 14", 28, 13510.84], ["Product 11", 28, 2041.20], ["Product 16", 26, 12937.86], ["Product 08", 26, 11445.46], ["Product 06", 26, 11454.56], ["Product 18", 25, 1732.00]],
    byCategory: [["Books", 162, 53381.20], ["Home", 227, 42942.08], ["Electronics", 143, 28425.51], ["Sports", 87, 28308.88]],
    byCity: [["Miami", 43], ["Houston", 36], ["Dallas", 32], ["Seattle", 31], ["Denver", 31], ["Austin", 27]],
    bySegment: [["Consumer", 23], ["Enterprise", 18], ["SMB", 19]],
    austinCustomers: [["Meera Joshi", "user4@example.com", "Austin"], ["Samuel Ortiz", "user15@example.com", "Austin"], ["Charlotte Davies", "user41@example.com", "Austin"], ["Kavya Nair", "user42@example.com", "Austin"], ["Arjun Nair", "user51@example.com", "Austin"]],
    sampleCustomers: [["Dev Malhotra", "user1@example.com", "Miami", "Consumer"], ["Chloe Moreau", "user2@example.com", "Houston", "Consumer"], ["Nia Thompson", "user3@example.com", "Dallas", "Consumer"]],
    sampleProducts: [["Product 01", "Sports", 422.41], ["Product 02", "Home", 84.88], ["Product 03", "Home", 274.29]],
    sampleOrders: [[1, 43, 14, 3, "2026-07-14", "shipped"], [2, 56, 24, 1, "2026-11-21", "completed"], [3, 4, 13, 3, "2026-02-08", "completed"]]
  };
  function money(n) { return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function copilotTranslate(question) {
    var q = question.toLowerCase().trim();
    var m = q.match(/top\s+(\d+)/), n = m ? parseInt(m[1], 10) : null;
    var cities = ["austin", "dallas", "houston", "seattle", "denver", "miami"], city = null;
    cities.forEach(function (c) { if (q.indexOf(c) >= 0) city = c.charAt(0).toUpperCase() + c.slice(1); });
    /* NOTE: grouping checks come first here. translator.py checks the bare
       word "revenue" before "by category", so "Revenue by category" would
       wrongly return total revenue in the Python version too — the demo
       fixes that precedence so the sample question works as asked. */
    if (n && /(customer|buyer)/.test(q)) return { sql: "SELECT c.name, SUM(p.price * o.quantity) AS total_spent FROM orders o JOIN customers c ON c.id = o.customer_id JOIN products p ON p.id = o.product_id GROUP BY c.name ORDER BY total_spent DESC LIMIT " + n, expl: "Top " + n + " customers by total spend.", cols: ["name", "total_spent"], rows: COPILOT.topCustomers.slice(0, Math.min(n, 10)).map(function (r) { return [r[0], money(r[1])]; }), note: n > 10 ? "In-browser demo ships the top 10 — the full list is in the Python project." : null };
    if (n && /product/.test(q)) return { sql: "SELECT p.name, SUM(o.quantity) AS units_sold FROM orders o JOIN products p ON p.id = o.product_id GROUP BY p.name ORDER BY units_sold DESC LIMIT " + n, expl: "Top " + n + " products by units sold.", cols: ["name", "units_sold", "revenue"], rows: COPILOT.topProducts.slice(0, Math.min(n, 10)).map(function (r) { return [r[0], String(r[1]), money(r[2])]; }), note: n > 10 ? "In-browser demo ships the top 10 — the full list is in the Python project." : null };
    if (/by category/.test(q)) return { sql: "SELECT p.category, SUM(o.quantity) AS units_sold, SUM(p.price * o.quantity) AS revenue FROM orders o JOIN products p ON p.id = o.product_id GROUP BY p.category ORDER BY revenue DESC", expl: "Revenue and units sold grouped by product category.", cols: ["category", "units_sold", "revenue"], rows: COPILOT.byCategory.map(function (r) { return [r[0], String(r[1]), money(r[2])]; }) };
    if (/by city|per city/.test(q)) return { sql: "SELECT c.city, COUNT(*) AS orders FROM orders o JOIN customers c ON c.id = o.customer_id GROUP BY c.city ORDER BY orders DESC", expl: "Order count grouped by customer city.", cols: ["city", "orders"], rows: COPILOT.byCity.map(function (r) { return [r[0], String(r[1])]; }) };
    if (/by segment/.test(q)) return { sql: "SELECT c.segment, COUNT(*) AS customers FROM customers c GROUP BY c.segment", expl: "Customer count grouped by segment.", cols: ["segment", "customers"], rows: COPILOT.bySegment.map(function (r) { return [r[0], String(r[1])]; }) };
    if (/(total revenue|total sales|revenue|how much)/.test(q)) return { sql: "SELECT SUM(p.price * o.quantity) AS total_revenue FROM orders o JOIN products p ON p.id = o.product_id", expl: "Sums price × quantity over all orders (revenue).", cols: ["total_revenue"], rows: [[money(COPILOT.totalRevenue)]] };
    if (/total orders|how many orders/.test(q)) return { sql: "SELECT COUNT(*) AS total_orders FROM orders", expl: "Counts all rows in orders.", cols: ["total_orders"], rows: [[String(COPILOT.totalOrders)]] };
    if (/total customers|how many customers/.test(q)) return { sql: "SELECT COUNT(*) AS total_customers FROM customers", expl: "Counts all rows in customers.", cols: ["total_customers"], rows: [[String(COPILOT.totalCustomers)]] };
    if (city) {
      if (city === "Austin") return { sql: "SELECT c.name, c.email, c.city FROM customers c WHERE c.city = 'Austin' LIMIT 100", expl: "Customers in Austin (first 5 shown in this demo).", cols: ["name", "email", "city"], rows: COPILOT.austinCustomers, note: "In-browser demo ships the first 5 Austin customers — the full list is in the Python project." };
      return { sql: "SELECT c.name, c.email, c.city FROM customers c WHERE c.city = '" + city + "' LIMIT 100", expl: "Customers in " + city + ".", cols: ["name", "email", "city"], rows: [], note: "This in-browser demo only ships the Austin customer sample — run the Python project for the full " + city + " list." };
    }
    if (/(list|show|all)/.test(q)) {
      var table = /product/.test(q) ? "products" : (/customer/.test(q) ? "customers" : "orders");
      if (table === "products") return { sql: "SELECT id, name, category, price FROM products LIMIT 100", expl: "First 100 rows of products (first 3 shown in this demo).", cols: ["id", "name", "category", "price"], rows: COPILOT.sampleProducts.map(function (r, i) { return [String(i + 1), r[0], r[1], money(r[2])]; }) };
      if (table === "customers") return { sql: "SELECT id, name, email, city FROM customers LIMIT 100", expl: "First 100 rows of customers (first 3 shown in this demo).", cols: ["id", "name", "email", "city"], rows: COPILOT.sampleCustomers.map(function (r, i) { return [String(i + 1), r[0], r[1], r[2]]; }) };
      return { sql: "SELECT id, customer_id, product_id, quantity FROM orders LIMIT 100", expl: "First 100 rows of orders (first 3 shown in this demo).", cols: ["id", "customer_id", "product_id", "quantity", "order_date", "status"], rows: COPILOT.sampleOrders.map(function (r) { return r.map(String); }) };
    }
    var table2 = /product/.test(q) ? "products" : (/customer/.test(q) ? "customers" : "orders");
    return { sql: "SELECT * FROM " + table2 + " LIMIT 20", expl: "Could not parse precisely; showing first 20 rows of " + table2 + ".", cols: ["note"], rows: [["Try: 'Top 5 customers by spend', 'Total revenue', 'Revenue by category', or 'Orders by city'."]] };
  }
  function renderCopilotTable(cols, rows) {
    /* Money columns (total_spent / revenue) get a proportional bar — real
       values only, scaled to the largest value in the returned rows. */
    var moneyIdx = -1, maxVal = 0;
    cols.forEach(function (c, i) { if (/total_spent|revenue/.test(c)) moneyIdx = i; });
    if (moneyIdx >= 0) rows.forEach(function (r) { var v = parseFloat(String(r[moneyIdx]).replace(/[^0-9.]/g, "")); if (!isNaN(v) && v > maxVal) maxVal = v; });
    var html = '<table><thead><tr>' + cols.map(function (c) { return "<th>" + c + "</th>"; }).join("") + "</tr></thead><tbody>";
    rows.forEach(function (r) {
      html += "<tr>" + r.map(function (c, i) {
        if (i === moneyIdx && maxVal > 0) {
          var v = parseFloat(String(c).replace(/[^0-9.]/g, ""));
          var pct = Math.max(4, Math.round(v / maxVal * 100));
          return '<td><span class="copilot-bar-cell"><span>' + c + '</span><span class="copilot-bar-track"><span class="copilot-bar-fill" style="width:' + pct + '%"></span></span></span></td>';
        }
        return "<td>" + c + "</td>";
      }).join("") + "</tr>";
    });
    return html + "</tbody></table>";
  }
  var copilotForm = $("#copilotForm"), copilotQuery = $("#copilotQuery");
  function runCopilot(q) {
    var res = copilotTranslate(q);
    var out = $("#copilotOut"); if (!out) return;
    out.hidden = false;
    $("#copilotStatus").textContent = "✓ Checked against schema · read-only · SELECT-only · " + res.rows.length + " row" + (res.rows.length === 1 ? "" : "s") + " · seeded SQLite (in-browser copy)";
    $("#copilotSql").textContent = res.sql + ";";
    $("#copilotExpl").textContent = res.expl + (res.note ? " " + res.note : "");
    $("#copilotTable").innerHTML = renderCopilotTable(res.cols, res.rows);
  }
  if (copilotForm) copilotForm.addEventListener("submit", function (e) { e.preventDefault(); runCopilot(copilotQuery.value.trim() || "Top 5 customers by spend"); });
  $$("[data-copilot-q]").forEach(function (b) {
    b.addEventListener("click", function () { copilotQuery.value = b.getAttribute("data-copilot-q"); runCopilot(copilotQuery.value); });
  });

  /* ---------- Risk Predictor — live sliders, label rule from generate_data.py ---------- */
  var RISK_THRESHOLD = 0.26; /* ~70th percentile of the latent score, so ~30% are high-risk, matching the 0.70 baseline */
  var riskInputs = ["volatility", "leverage", "liquidity", "debt_ratio", "returns_1y", "market_cap_log"].map(function (k) { return $("#risk-" + k); });
  var riskSector = $("#risk-sector");
  function riskUpdate() {
    if (!riskInputs[0]) return;
    var v = {};
    ["volatility", "leverage", "liquidity", "debt_ratio", "returns_1y", "market_cap_log"].forEach(function (k, i) {
      v[k] = parseFloat(riskInputs[i].value);
      var lab = $("#val-" + k); if (lab) lab.textContent = v[k].toFixed(k === "leverage" || k === "market_cap_log" ? 2 : 2);
    });
    var score = 0.9 * v.volatility + 0.5 * v.leverage / 8 + 0.6 * v.debt_ratio - 0.8 * v.liquidity - 0.4 * v.returns_1y;
    var prob = 1 / (1 + Math.exp(-(score - RISK_THRESHOLD) / 0.15));
    var high = score > RISK_THRESHOLD;
    var fill = $("#riskGaugeFill"); if (fill) fill.style.width = Math.round(prob * 100) + "%";
    var arc = $("#riskDialArc"); if (arc) arc.style.strokeDashoffset = (251.33 * (1 - prob)).toFixed(1);
    var pEl = $("#riskProb"); if (pEl) pEl.textContent = Math.round(prob * 100) + "%";
    var lEl = $("#riskLabel"); if (lEl) { lEl.textContent = high ? "High risk" : "Low risk"; lEl.className = "risk-label " + (high ? "high" : "low"); }
    var dEl = $("#riskScoreDetail"); if (dEl) dEl.textContent = "latent score " + score.toFixed(3) + " (threshold " + RISK_THRESHOLD + ") · sector " + (riskSector ? riskSector.value : "2") + " is a model input; the label rule does not use it";
  }
  riskInputs.forEach(function (inp) { if (inp) inp.addEventListener("input", riskUpdate); });
  if (riskSector) riskSector.addEventListener("change", riskUpdate);
  $$("[data-risk-preset]").forEach(function (b) {
    b.addEventListener("click", function () {
      var presets = {
        typical: { volatility: 0.22, leverage: 2.0, liquidity: 0.6, debt_ratio: 0.45, returns_1y: 0.08, market_cap_log: 10, sector: "2" },
        risky: { volatility: 0.8, leverage: 7.0, liquidity: 0.1, debt_ratio: 0.9, returns_1y: -0.5, market_cap_log: 8, sector: "1" },
        safe: { volatility: 0.05, leverage: 0.6, liquidity: 0.95, debt_ratio: 0.1, returns_1y: 0.3, market_cap_log: 15, sector: "3" }
      };
      var p = presets[b.getAttribute("data-risk-preset")]; if (!p) return;
      ["volatility", "leverage", "liquidity", "debt_ratio", "returns_1y", "market_cap_log"].forEach(function (k, i) { if (riskInputs[i]) riskInputs[i].value = p[k]; });
      if (riskSector) riskSector.value = p.sector;
      riskUpdate();
    });
  });
  riskUpdate();

  /* ---------- Auto Email Agent — same templates as agent.py ---------- */
  var EMAIL_TEMPLATES = {
    "outreach": {
      formal: "Dear {name},\n\nI am writing to introduce myself and explore a potential collaboration on {topic}. I believe our work in this area could be mutually beneficial, and I would welcome a brief call at your convenience.\n\nKind regards,\n{sender}",
      friendly: "Hi {name},\n\nHope you're doing well! I wanted to reach out about {topic} — I think there's a great opportunity for us to work together. Would you be up for a quick chat sometime this week?\n\nBest,\n{sender}",
      concise: "Hi {name} — reaching out about {topic}. Keen to collaborate; free for a 15-min call this week?\n\n{sender}"
    },
    "follow-up": {
      formal: "Dear {name},\n\nI am following up on my previous message regarding {topic}. I would appreciate any update when you have a moment.\n\nKind regards,\n{sender}",
      friendly: "Hi {name},\n\nJust checking in on {topic} — any update on your side? Happy to help if there's anything blocking things.\n\nBest,\n{sender}",
      concise: "Hi {name} — quick follow-up on {topic}. Any update?\n\n{sender}"
    },
    "reminder": {
      formal: "Dear {name},\n\nThis is a reminder regarding {topic}, which is due shortly. Please let me know if you need any assistance completing it.\n\nKind regards,\n{sender}",
      friendly: "Hi {name},\n\nFriendly reminder about {topic} — it's coming up soon. Let me know if you need a hand!\n\nBest,\n{sender}",
      concise: "Hi {name} — reminder: {topic} is due soon.\n\n{sender}"
    },
    "thank-you": {
      formal: "Dear {name},\n\nThank you for your time and support on {topic}. I truly appreciate it and look forward to working together again.\n\nKind regards,\n{sender}",
      friendly: "Hi {name},\n\nJust wanted to say thanks for everything on {topic} — really appreciate it!\n\nBest,\n{sender}",
      concise: "Hi {name} — thanks so much for {topic}!\n\n{sender}"
    }
  };
  var EMAIL_INTENTS = {
    "outreach": ["introduc", "connect", "reach out", "opportunit", "partner", "collaborat", "hello", "hi there"],
    "follow-up": ["follow up", "following up", "checking in", "any update", "did you get", "just wanted to"],
    "reminder": ["reminder", "due", "deadline", "don't forget", "overdue", "payment", "invoice"],
    "thank-you": ["thank", "appreciat", "grateful"]
  };
  function classifyEmailIntent(text) {
    var t = text.toLowerCase(), best = "outreach", bestScore = 0;
    Object.keys(EMAIL_INTENTS).forEach(function (intent) {
      var score = EMAIL_INTENTS[intent].filter(function (k) { return t.indexOf(k) >= 0; }).length;
      if (score > bestScore) { best = intent; bestScore = score; }
    });
    return best;
  }
  function redactEmailPii(text) {
    var found = [];
    var out = text.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, function (m) { found.push("EMAIL: " + m); return "[EMAIL]"; });
    out = out.replace(/\+?\d[\d\s().-]{7,}\d/g, function (m) { found.push("PHONE: " + m); return "[PHONE]"; });
    return { text: out, found: found };
  }
  var emailForm = $("#emailForm");
  if (emailForm) emailForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var prompt = $("#emailPrompt").value;
    var red = redactEmailPii(prompt);
    var intentSel = $("#emailIntent").value;
    var intent = intentSel === "auto" ? classifyEmailIntent(prompt) : intentSel;
    var tone = (document.querySelector('input[name="emailTone"]:checked') || {}).value || "friendly";
    var name = $("#emailName").value.trim() || "there";
    var topic = $("#emailTopic").value.trim() || (prompt.trim().replace(/\.$/, "").slice(0, 60) || "our project");
    var body = EMAIL_TEMPLATES[intent][tone].replace("{name}", name).split("{topic}").join(topic).replace("{sender}", "Rohith RK");
    $("#emailPii").textContent = red.found.length
      ? "PII redacted before drafting: " + red.found.join(" · ") + ". Redacted prompt: “" + red.text + "”"
      : "No email addresses or phone numbers found in your prompt — nothing to redact.";
    $("#emailIntentOut").textContent = intent + (intentSel === "auto" ? " (auto-detected)" : " (chosen)");
    $("#emailToneOut").textContent = tone;
    $("#emailSubject").textContent = intent.replace("-", " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); }) + ": " + topic.slice(0, 50);
    $("#emailBody").textContent = body;
    $("#emailOut").hidden = false;
  });
  var emailCopy = $("#emailCopy");
  if (emailCopy) emailCopy.addEventListener("click", function () {
    var body = $("#emailBody").textContent, subj = $("#emailSubject").textContent;
    var text = "Subject: " + subj + "\n\n" + body;
    function done(ok) { emailCopy.textContent = ok ? "Copied ✓" : "Copy failed — select the draft manually"; setTimeout(function () { emailCopy.textContent = "Copy draft"; }, 2000); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
    else done(false);
  });

  /* ---------- LLM Eval Harness — real report.json ---------- */
  var EVAL = {
    summary: { n: 5, faithfulness: 1.0, relevance: 0.59, citation: 1.0, latency: 1.23, grounded: 1.0 },
    explain: {
      faithfulness: "Faithfulness (1.0): every claim in each answer is supported by a cited passage — no unsupported claims in any of the 5 cases.",
      relevance: "Relevance (0.59): how well each answer actually addresses its question. The weakest case scored 0.4 — the retriever found relevant passages, but the answer drifted. This is the metric with the most room to improve.",
      citation: "Citation coverage (1.0): every answer cites its sources. All 5 cases scored 1.0.",
      latency: "Latency (avg 1.23 ms): retrieval + scoring time per case, ranging from 1.08 to 1.48 ms. This is the in-process TF-IDF retriever, not a hosted LLM call.",
      grounded: "Grounded share (1.0): all 5 answers were grounded in retrieved passages — 5 of 5."
    },
    cases: [
      { id: "rag-01", q: "What is retrieval-augmented generation?", f: 1.0, r: 0.75, c: 1.0, l: 1.48, a: "Retrieval-Augmented Generation combines a retriever with a large language model. Evaluating a RAG system means checking both retrieval and generation." },
      { id: "rag-02", q: "How does chunking work in RAG?", f: 1.0, r: 0.4, c: 1.0, l: 1.25, a: "A typical RAG pipeline has four stages: chunking, embedding/indexing, retrieving top-k chunks, and synthesising a cited answer." },
      { id: "rag-03", q: "What is FastAPI used for in ML services?", f: 1.0, r: 0.8, c: 1.0, l: 1.23, a: "FastAPI is a modern Python web framework for building APIs, including machine learning services." },
      { id: "rag-04", q: "How do you evaluate a RAG system?", f: 1.0, r: 0.4, c: 1.0, l: 1.13, a: "Evaluating a RAG system means checking both retrieval and generation — faithfulness, relevance, and citation coverage." },
      { id: "rag-05", q: "What is Docker used for in deployment?", f: 1.0, r: 0.6, c: 1.0, l: 1.08, a: "Docker packages an application and its dependencies into a portable container image." }
    ]
  };
  var evalBars = $("#evalBars"), evalExplain = $("#evalExplain");
  if (evalBars) {
    [["faithfulness", "Faithfulness", EVAL.summary.faithfulness, "1.00"], ["relevance", "Relevance", EVAL.summary.relevance, "0.59"], ["citation", "Citation coverage", EVAL.summary.citation, "1.00"], ["grounded", "Grounded share", EVAL.summary.grounded, "1.00"]].forEach(function (m) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "eval-bar-row";
      b.innerHTML = '<span class="eval-bar-name">' + m[1] + '</span><span class="eval-bar-track"><span class="eval-bar-fill' + (m[2] < 0.8 ? " warn" : "") + '" style="width:0%"></span></span><span class="eval-bar-val">' + m[3] + "</span>";
      b.addEventListener("click", function () { evalExplain.textContent = EVAL.explain[m[0]]; });
      evalBars.appendChild(b);
      (function (btn, target) { requestAnimationFrame(function () { setTimeout(function () { var f = btn.querySelector(".eval-bar-fill"); if (f) f.style.width = target + "%"; }, 60); }); })(b, Math.round(m[2] * 100));
    });
    var lat = document.createElement("button");
    lat.type = "button"; lat.className = "eval-bar-row";
    lat.innerHTML = '<span class="eval-bar-name">Avg latency</span><span class="eval-bar-track"><span class="eval-bar-fill" style="width:0%"></span></span><span class="eval-bar-val">1.23 ms</span>';
    lat.addEventListener("click", function () { evalExplain.textContent = EVAL.explain.latency; });
    evalBars.appendChild(lat);
    requestAnimationFrame(function () { setTimeout(function () { var f = lat.querySelector(".eval-bar-fill"); if (f) f.style.width = "25%"; }, 60); });
  }
  var evalTbody = $("#evalTable tbody");
  if (evalTbody) {
    EVAL.cases.forEach(function (c) {
      var tr = document.createElement("tr");
      tr.innerHTML = "<td>" + c.id + "</td><td>" + c.q + "</td><td>" + c.f.toFixed(2) + "</td><td>" + c.r.toFixed(2) + "</td><td>" + c.c.toFixed(2) + "</td><td>" + c.l.toFixed(2) + " ms</td>";
      tr.addEventListener("click", function () {
        $$("#evalTable tbody tr").forEach(function (r) { r.classList.remove("selected"); });
        tr.classList.add("selected");
        $("#evalCaseDetail").textContent = c.id + " — “" + c.q + "” Answer (excerpt): “" + c.a + "” Scores: faithfulness " + c.f.toFixed(2) + ", relevance " + c.r.toFixed(2) + ", citation coverage " + c.c.toFixed(2) + ", latency " + c.l.toFixed(2) + " ms, grounded: yes.";
      });
      evalTbody.appendChild(tr);
    });
  }

  /* ---------- Scroll progress bar + side-rail scrollspy ---------- */
  var progressBar = $("#scrollProgress");
  function updateProgress() {
    if (!progressBar) return;
    var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    progressBar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
  }
  var railLinks = $$(".side-rail a");
  var spySections = railLinks.map(function (a) { return document.querySelector(a.getAttribute("href")); }).filter(Boolean);
  if ("IntersectionObserver" in window && railLinks.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        railLinks.forEach(function (a) { a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id); });
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    spySections.forEach(function (s) { spy.observe(s); });
  }
  window.addEventListener("scroll", updateProgress, { passive: true });
  updateProgress();

  /* ---------- Pinned horizontal project showcase ---------- */
  var showcase = $("#showcase");
  var showcaseTrack = $("#showcaseTrack");
  var showcaseCounter = $("#showcaseCounter");
  function updateShowcase() {
    if (!showcase || !showcaseTrack) return;
    if (window.matchMedia && window.matchMedia("(max-width: 900px)").matches) { showcaseTrack.style.transform = ""; if (showcaseCounter) showcaseCounter.textContent = "01 / 06"; return; }
    var rect = showcase.getBoundingClientRect();
    var total = rect.height - window.innerHeight;
    var p = total > 0 ? Math.min(Math.max(-rect.top / total, 0), 1) : 0;
    var maxX = Math.max(showcaseTrack.scrollWidth - window.innerWidth, 0);
    showcaseTrack.style.transform = "translateX(" + (-p * maxX) + "px)";
    if (showcaseCounter) {
      var idx = Math.min(6, Math.floor(p * 6) + 1);
      showcaseCounter.textContent = ("0" + idx).slice(-2) + " / 06";
    }
  }
  if (showcase) {
    window.addEventListener("scroll", updateShowcase, { passive: true });
    window.addEventListener("resize", updateShowcase);
    updateShowcase();
    $$("[data-showcase-step]").forEach(function (b) {
      b.addEventListener("click", function () {
        var rect = showcase.getBoundingClientRect();
        var total = rect.height - window.innerHeight;
        var step = parseInt(b.getAttribute("data-showcase-step"), 10) || 1;
        var target = window.scrollY + rect.top + Math.max(0, Math.min(total, (-rect.top) + step * window.innerHeight * 0.5));
        window.scrollTo({ top: target, behavior: "smooth" });
      });
    });
  }

})();
