/* Windows 98 desktop behaviour: windows, taskbar, and the five apps. */

const windows = new Map();
let zTop = 100;
let winCounter = 0;

const $ = (sel) => document.querySelector(sel);

function clampPos(x, y, width) {
  return [
    Math.max(0, Math.min(x, window.innerWidth - Math.min(width, 120))),
    Math.max(0, Math.min(y, window.innerHeight - 90)),
  ];
}

function createWindow({ title, icon = "assets/notepad.png", body, menu = null, status = null, width = 420, x = 200, y = 80, id = null }) {
  const winId = id || `win-${++winCounter}`;
  if (windows.has(winId)) {
    focusWindow(winId);
    return winId;
  }

  const [px, py] = clampPos(x, y, width);

  const el = document.createElement("div");
  el.className = "win inactive";
  el.id = winId;
  el.style.width = `${width}px`;
  el.style.left = `${px}px`;
  el.style.top = `${py}px`;

  const tbButtons = `
    <button class="tb" data-action="min" title="Minimize">_</button>
    <button class="tb" data-action="max" title="Maximize">&#9633;</button>
    <button class="tb" data-action="close" title="Close">&times;</button>`;

  const menuHtml = menu
    ? `<div class="menubar">${menu.map((m) => `<button type="button">${m}</button>`).join("")}</div>`
    : "";

  const statusHtml = status
    ? `<div class="statusbar">${status.map((s) => `<span>${s}</span>`).join("")}</div>`
    : "";

  el.innerHTML = `
    <div class="titlebar">
      <img class="title-icon" src="${icon}" alt="">
      <span class="title-text">${title}</span>
      <div class="title-buttons">${tbButtons}</div>
    </div>
    ${menuHtml}
    <div class="win-body">${body}</div>
    ${statusHtml}`;

  $("#windows").appendChild(el);
  el.classList.add("opening");
  setTimeout(() => el.classList.remove("opening"), 220);

  const taskBtn = document.createElement("button");
  taskBtn.className = "task-button";
  taskBtn.textContent = title.replace(/ - Notepad$/, "");
  taskBtn.addEventListener("click", () => {
    if (el.classList.contains("minimized")) {
      el.classList.remove("minimized", "minimizing");
      el.classList.add("opening");
      setTimeout(() => el.classList.remove("opening"), 220);
      focusWindow(winId);
    } else if (el.classList.contains("active")) {
      el.classList.add("minimizing");
      setActive(winId, false);
      setTimeout(() => { el.classList.add("minimized"); el.classList.remove("minimizing"); }, 220);
    } else {
      focusWindow(winId);
    }
  });
  $("#task-buttons").appendChild(taskBtn);

  windows.set(winId, { el, taskBtn });

  el.addEventListener("pointerdown", () => focusWindow(winId));
  el.querySelectorAll("[data-action]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const action = btn.dataset.action;
      if (action === "close") closeWindow(winId);
      if (action === "min") {
        el.classList.add("minimizing");
        setActive(winId, false);
        setTimeout(() => { el.classList.add("minimized"); el.classList.remove("minimizing"); }, 220);
      }
      if (action === "max") toggleMaximize(winId);
    });
  });

  makeDraggable(el);
  focusWindow(winId);
  return winId;
}

function focusWindow(winId) {
  windows.forEach((w, id) => setActive(id, id === winId));
  const w = windows.get(winId);
  if (!w) return;
  w.el.style.zIndex = ++zTop;
  if (w.el.classList.contains("minimized")) w.el.classList.remove("minimized");
}

function setActive(winId, active) {
  const w = windows.get(winId);
  if (!w) return;
  w.el.classList.toggle("active", active);
  w.el.classList.toggle("inactive", !active);
  w.taskBtn.classList.toggle("active", active);
}

function closeWindow(winId) {
  const w = windows.get(winId);
  if (!w) return;
  w.el.classList.add("closing");
  w.taskBtn.remove();
  windows.delete(winId);
  setTimeout(() => w.el.remove(), 150);
}

function toggleMaximize(winId) {
  const w = windows.get(winId);
  if (!w) return;
  const el = w.el;
  el.classList.add("max-anim");
  setTimeout(() => el.classList.remove("max-anim"), 200);
  if (el.dataset.maximized === "true") {
    ["left", "top", "width", "height"].forEach((p) => {
      el.style[p] = el.dataset[`prev${p}`] || "";
    });
    el.dataset.maximized = "false";
  } else {
    el.dataset.prevleft = el.style.left;
    el.dataset.prevtop = el.style.top;
    el.dataset.prevwidth = el.style.width;
    el.dataset.prevheight = el.style.height;
    el.style.left = "4px";
    el.style.top = "4px";
    el.style.width = "calc(100vw - 8px)";
    el.style.height = "calc(100vh - 42px)";
    el.dataset.maximized = "true";
  }
}

function makeDraggable(el) {
  const bar = el.querySelector(".titlebar");
  let dragging = false;
  let dx = 0;
  let dy = 0;

  bar.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".tb")) return;
    dragging = true;
    dx = e.clientX - el.offsetLeft;
    dy = e.clientY - el.offsetTop;
    bar.setPointerCapture(e.pointerId);
  });
  bar.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const x = Math.max(0, Math.min(e.clientX - dx, window.innerWidth - 60));
    const y = Math.max(0, Math.min(e.clientY - dy, window.innerHeight - 60));
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
  });
  bar.addEventListener("pointerup", () => { dragging = false; });
  bar.addEventListener("lostpointercapture", () => { dragging = false; });
}

/* ---------- App 1: ChatGPT water calculator ---------- */

function estimateWater(prompt) {
  const chars = prompt.trim().length;
  if (!chars) return 0;
  // Map prompt length onto the 0.15–45 mL per-prompt range from the sources.
  return Math.min(45, 0.15 + chars * 0.06);
}

function openChat() {
  const id = createWindow({
    id: "win-chatgpt",
    title: "ChatGPT - Water Calculator",
    icon: "assets/chatgpt-old.png",
    width: 420,
    x: 210,
    y: 70,
    body: `
      <div class="chat-log" id="chat-log">
        <div class="chat-line bot"><b>ChatGPT</b><span>Type a prompt and I'll estimate how much water it consumes.</span></div>
      </div>
      <div class="chat-controls">
        <input id="chat-input" type="text" placeholder="Type your prompt here..." autocomplete="off">
        <button class="w98-button" id="chat-send">Send</button>
      </div>
      <div class="chat-note">Estimate based on the 0.15 mL – 45 mL per-prompt range in the sources. Not a live measurement.</div>`,
  });

  const log = document.querySelector(`#${id} #chat-log`);
  const input = document.querySelector(`#${id} #chat-input`);
  const send = document.querySelector(`#${id} #chat-send`);

  const submit = () => {
    const text = input.value.trim();
    if (!text) return;
    const userLine = document.createElement("div");
    userLine.className = "chat-line";
    userLine.innerHTML = `<b>You</b><span></span>`;
    userLine.querySelector("span").textContent = text;
    log.appendChild(userLine);

    const botLine = document.createElement("div");
    botLine.className = "chat-line bot";
    botLine.innerHTML = `<b>ChatGPT</b><span class="answer"></span>`;
    botLine.querySelector(".answer").textContent = `Estimated water use: ~${estimateWater(text).toFixed(2)} mL.`;
    log.appendChild(botLine);

    input.value = "";
    log.scrollTop = log.scrollHeight;
  };

  send.addEventListener("click", submit);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); submit(); }
  });
}

/* ---------- App 2: introduction ---------- */

function openIntro() {
  createWindow({
    id: "win-intro",
    title: "introduction - Notepad",
    width: 440,
    x: 240,
    y: 100,
    menu: ["File", "Edit", "Search", "Help"],
    status: ["i"],
    body: `<div class="notepad-body">- How do data centers affect our environment?

- Why do these affect the environment?

- What does it look like in the near future?</div>`,
  });
}

/* ---------- App 3: Data centers ---------- */

function openDataCenters() {
  createWindow({
    id: "win-datacenter",
    title: "Data Centers - Window",
    width: 580,
    x: 180,
    y: 45,
    body: `
      <img class="dc-photo" src="assets/datacenter.png" alt="Server room in a data center">
      <div class="dc-subtitle">What the old Notepad says:</div>
      <div class="dc-notes">
        <p>- Closed-loop chillers keep the water in — lower consumption</p>
        <p>- Not always the case</p>
        <p>- A minority of data centers use a different system: evaporative cooling</p>
        <p>- Evaporative cooling consumes large amounts of water — harms the environment</p>
        <p>- No direct statistic on what percentage of AI data centers are harmful</p>
        <p>- Data centers also consume large amounts of electricity</p>
        <p>- Electricity produced irresponsibly harms the environment</p>
      </div>`,
  });
}

/* ---------- App 4: why does those effects us + animation ---------- */

function openWhy() {
  createWindow({
    id: "win-why",
    title: "why does those effects us - Notepad",
    width: 440,
    x: 270,
    y: 120,
    menu: ["File", "Edit", "Search", "Help"],
    status: ["i"],
    body: `<div class="notepad-body">- Why do these affect the environment?
- A single base prompt uses 0.15 mL to 45 mL of water
- If the AI data center is not set up properly
- That is heavily harmful to nature
- Most data centers are in the USA
- The USA is not known for environmentally friendly energy production</div>`,
  });

  createWindow({
    id: "win-animation",
    title: "Animation",
    width: 380,
    x: Math.min(window.innerWidth - 400, 800),
    y: 60,
    body: `
      <div class="video-frame">
        <video src="assets/wmremove-transformed.mp4" autoplay loop muted playsinline></video>
      </div>
      <div class="video-note">Playing silently — no background music.</div>`,
  });
}

/* ---------- App 5: what to do now? ---------- */

function openWhatToDo() {
  createWindow({
    id: "win-whattodo",
    title: "what to do now? - Notepad",
    width: 470,
    x: 250,
    y: 130,
    menu: ["File", "Edit", "Search", "Help"],
    status: ["i"],
    body: `<div class="notepad-body">- Not much we can do right now
- Except hoping companies reach AGI quickly one day
- Once companies reach AGI, demand for AI will drop
- Basically, one AI will replace them all
- If we slow down AI development, China and other countries will get ahead
- Recently China launched Qwen 4 — one of the strongest open-source models
- So we can't realistically slow down by implementing regulations</div>`,
  });
}

/* ---------- App 6: Sources ---------- */

function openSources() {
  createWindow({
    id: "win-sources",
    title: "Sources - Notepad",
    width: 500,
    x: 300,
    y: 170,
    menu: ["File", "Edit", "Search", "Help"],
    status: ["i"],
    body: `
      <p class="sources-intro">Sources for the information on this desktop:</p>
      <ol class="sources-list">
        <li><a href="https://globalrealassets.georgetown.edu/insight/ai-driven-data-center-development/" target="_blank" rel="noopener noreferrer">Georgetown Global Real Assets — AI-driven data center development</a></li>
        <li><a href="https://greencalculus.com/data/ai-water-usage/" target="_blank" rel="noopener noreferrer">Green Calculus — AI water usage</a></li>
        <li><a href="https://www.eesi.org/articles/view/data-centers-and-water-consumption" target="_blank" rel="noopener noreferrer">EESI — Data centers and water consumption</a></li>
        <li><a href="https://www.fwpcoa.org/content.aspx?page_id=5&amp;club_id=859275&amp;item_id=130961" target="_blank" rel="noopener noreferrer">FWPOA — data centers and water</a></li>
      </ol>`,
  });
}

const apps = {
  chatgpt: openChat,
  intro: openIntro,
  datacenter: openDataCenters,
  why: openWhy,
  whattodo: openWhatToDo,
  sources: openSources,
  boot: () => { stopScreensaver(); playBoot(); },
};

/* ---------- Desktop wiring ---------- */

document.querySelectorAll(".desktop-icon").forEach((icon) => {
  icon.addEventListener("click", () => {
    document.querySelectorAll(".desktop-icon").forEach((i) => i.classList.remove("selected"));
    icon.classList.add("selected");
    apps[icon.dataset.app]();
  });
});

const startBtn = $("#start-btn");
const startMenu = $("#start-menu");

startBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  const open = startMenu.hidden;
  startMenu.hidden = !open;
  startBtn.classList.toggle("open", open);
});

startMenu.querySelectorAll("[data-app]").forEach((btn) => {
  btn.addEventListener("click", () => {
    apps[btn.dataset.app]();
    startMenu.hidden = true;
    startBtn.classList.remove("open");
  });
});

document.addEventListener("click", (e) => {
  if (!startMenu.hidden && !startMenu.contains(e.target) && !startBtn.contains(e.target)) {
    startMenu.hidden = true;
    startBtn.classList.remove("open");
  }
});

$("#shutdown-btn").addEventListener("click", () => {
  $("#shutdown-screen").hidden = false;
  startMenu.hidden = true;
  startBtn.classList.remove("open");
});

$("#restart-btn").addEventListener("click", () => {
  $("#shutdown-screen").hidden = true;
  playBoot();
});

/* ---------- Title slide ---------- */

function openCover() {
  if ($("#win-cover")) { focusWindow("win-cover"); return; }
  createWindow({
    id: "win-cover",
    title: "Presentation - Title",
    icon: "assets/datacenter.png",
    width: 520,
    x: Math.max(20, (window.innerWidth - 520) / 2),
    y: 110,
    body: `
      <div class="cover">
        <div class="cover-kicker">A Windows 98 Presentation</div>
        <div class="cover-banner">
          <img src="assets/pixel-datacenter.png" alt="Pixel-art data center">
          <div class="cover-banner-shade"></div>
          <div class="cover-banner-title">Are AI Data Centers<br>Affecting Our<br>Environment?</div>
        </div>
        <div class="cover-sub">Water use, electricity, and what comes next</div>
        <div class="cover-rule"></div>
        <div class="cover-points">
          - How do data centers affect our environment?<br>
          - Why do these affect the environment?<br>
          - What does the near future look like?<br>
          - What should we do now?
        </div>
        <div class="cover-actions">
          <button class="w98-button" id="cover-start">Start Presentation &#9654;</button>
        </div>
        <div class="cover-foot">Use the bar above, or the arrow keys, to move between slides.</div>
      </div>`,
  });
  $("#cover-start").addEventListener("click", () => {
    closeWindow("win-cover");
    enterPresentation();
  });
}

/* ---------- Slide deck ---------- */

const slides = [
  { app: "intro", label: "introduction" },
  { app: "datacenter", label: "Data Centers" },
  { app: "why", label: "why does those effects us" },
  { app: "chatgpt", label: "ChatGPT calculator" },
  { app: "whattodo", label: "what to do now?" },
  { app: "sources", label: "Sources" },
];
let slideIndex = -1;
let presenting = false;

function closeAllWindowsNow() {
  windows.forEach((w) => { w.el.remove(); w.taskBtn.remove(); });
  windows.clear();
}

function placeWindowsForSlide(app) {
  if (app === "why") {
    const note = windows.get("win-why");
    const anim = windows.get("win-animation");
    if (note && anim) {
      note.el.style.width = "500px";
      anim.el.style.width = "440px";
      const total = note.el.offsetWidth + anim.el.offsetWidth + 24;
      const start = Math.max(20, (window.innerWidth - total) / 2);
      const top = Math.max(60, (window.innerHeight - 340) / 2);
      note.el.style.left = `${start}px`;
      note.el.style.top = `${top}px`;
      anim.el.style.left = `${start + note.el.offsetWidth + 24}px`;
      anim.el.style.top = `${top - 30}px`;
    }
  } else if (windows.size === 1) {
    const w = windows.values().next().value;
    w.el.style.left = `${Math.max(20, (window.innerWidth - w.el.offsetWidth) / 2)}px`;
    w.el.style.top = `${Math.max(60, (window.innerHeight - w.el.offsetHeight) / 2)}px`;
  }
}

function updateSlideBar() {
  const n = Math.max(1, slideIndex + 1);
  $("#slide-label").textContent = `Slide ${n} of ${slides.length} — ${slides[slideIndex] ? slides[slideIndex].label : "Title"}`;
  $("#slide-progress-fill").style.width = `${(n / slides.length) * 100}%`;
}

function showSlide(i) {
  slideIndex = (i + slides.length) % slides.length;
  closeAllWindowsNow();
  apps[slides[slideIndex].app]();
  placeWindowsForSlide(slides[slideIndex].app);
  updateSlideBar();
}

function enterPresentation() {
  presenting = true;
  $("#desktop").classList.add("presenting");
  $("#present-toggle").classList.add("on");
  $("#present-toggle").textContent = "Exit Presentation";
  showSlide(0);
}

function exitPresentation() {
  presenting = false;
  $("#desktop").classList.remove("presenting");
  $("#present-toggle").classList.remove("on");
  $("#present-toggle").textContent = "Presentation Mode";
  updateSlideBar();
}

$("#present-toggle").addEventListener("click", () => presenting ? exitPresentation() : enterPresentation());
$("#present-mode-btn").addEventListener("click", () => {
  enterPresentation();
  startMenu.hidden = true;
  startBtn.classList.remove("open");
});
$("#slide-next").addEventListener("click", () => presenting ? showSlide(slideIndex + 1) : enterPresentation());
$("#slide-prev").addEventListener("click", () => presenting ? showSlide(slideIndex - 1) : enterPresentation());

document.addEventListener("keydown", (e) => {
  if (!presenting) return;
  if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); showSlide(slideIndex + 1); }
  if (e.key === "ArrowLeft") { e.preventDefault(); showSlide(slideIndex - 1); }
  if (e.key === "Escape") exitPresentation();
});

function tickClock() {
  $("#clock").textContent = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}
tickClock();
setInterval(tickClock, 10000);

/* ---------- Boot animation ---------- */

const bootMarkup = `
  <div class="boot-logo">
    <div class="boot-flag"><i></i><i></i><i></i><i></i></div>
    <div class="boot-word">Microsoft</div>
    <div class="boot-win">Windows<span>98</span></div>
  </div>
  <div class="boot-bar"><div class="boot-fill"></div></div>
  <div class="boot-hint">Starting Windows 98...</div>`;

function endBoot(node) {
  if (!node || node.classList.contains("done")) return;
  node.classList.add("done");
  setTimeout(() => { node.remove(); openCover(); }, 480);
}

function playBoot() {
  if ($("#boot")) return;
  const node = document.createElement("div");
  node.id = "boot";
  node.className = "boot";
  node.title = "Click to skip";
  node.innerHTML = bootMarkup;
  document.body.appendChild(node);
  node.addEventListener("click", () => endBoot(node));
  setTimeout(() => endBoot(node), 2700);
}

playBoot();

/* ---------- Flying Windows screensaver ---------- */

const ss = $("#screensaver");
const canvas = $("#fly-canvas");
const ctx = canvas.getContext("2d");
const flagColors = ["#ff3b30", "#34c759", "#007aff", "#ffcc00"];
let ssRunning = false;
let ssFrameId = 0;
let flyingFlags = [];

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function makeFlag() {
  const size = 26 + Math.random() * 48;
  return {
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    size,
    vx: 1.1 + Math.random() * 1.9,
    vy: 0.7 + Math.random() * 1.2,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.012,
    phase: Math.random() * 6.28,
  };
}

function drawFlag(flag, time) {
  ctx.save();
  ctx.translate(flag.x, flag.y);
  ctx.rotate(flag.angle);
  ctx.transform(1, 0, -0.22 + Math.sin(time * 0.002 + flag.phase) * 0.09, 1, 0, 0);
  const h = flag.size / 2;
  const wave = Math.sin(time * 0.003 + flag.phase) * h * 0.12;
  ctx.fillStyle = flagColors[0]; ctx.fillRect(-h, -h + wave, h - 1, h - 1);
  ctx.fillStyle = flagColors[1]; ctx.fillRect(1, -h - wave, h - 1, h - 1);
  ctx.fillStyle = flagColors[2]; ctx.fillRect(-h, 1 + wave, h - 1, h - 1);
  ctx.fillStyle = flagColors[3]; ctx.fillRect(1, 1 - wave, h - 1, h - 1);
  ctx.restore();
}

function ssLoop(time) {
  if (!ssRunning) return;
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  flyingFlags.forEach((flag) => {
    flag.x += flag.vx;
    flag.y += flag.vy;
    flag.angle += flag.spin;
    if (flag.x > canvas.width + 90) { flag.x = -90; flag.y = Math.random() * canvas.height; }
    if (flag.y > canvas.height + 90) { flag.y = -90; flag.x = Math.random() * canvas.width; }
    drawFlag(flag, time);
  });
  ssFrameId = requestAnimationFrame(ssLoop);
}

function startScreensaver() {
  if (ssRunning || $("#boot")) return;
  ssRunning = true;
  ss.hidden = false;
  resizeCanvas();
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  flyingFlags = Array.from({ length: 22 }, makeFlag);
  ssFrameId = requestAnimationFrame(ssLoop);
}

function stopScreensaver() {
  if (!ssRunning) return;
  ssRunning = false;
  cancelAnimationFrame(ssFrameId);
  ss.hidden = true;
}

$("#replay-boot-btn").addEventListener("click", () => {
  stopScreensaver();
  playBoot();
  startMenu.hidden = true;
  startBtn.classList.remove("open");
});

$("#screensaver-btn").addEventListener("click", () => {
  startScreensaver();
  startMenu.hidden = true;
  startBtn.classList.remove("open");
});

ss.addEventListener("pointerdown", stopScreensaver);
document.addEventListener("mousemove", stopScreensaver);
document.addEventListener("keydown", stopScreensaver);
window.addEventListener("resize", () => { if (ssRunning) resizeCanvas(); });

let idleTimer;
function resetIdle() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(startScreensaver, 120000);
}
["pointerdown", "mousemove", "keydown"].forEach((evt) => document.addEventListener(evt, resetIdle));
resetIdle();
