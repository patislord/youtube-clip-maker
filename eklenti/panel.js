// Oynatıcının altındaki klip paneli.
"use strict";

const CSS_TEXT = `
:host { display: block; --fg: #0f0f0f; --dim: #606060; --bg: #f2f2f2; --field: #fff; --line: #ccc; }
:host([hidden]) { display: none; }
:host-context(html[dark]) { --fg: #f1f1f1; --dim: #aaa; --bg: #272727; --field: #121212; --line: #4a4a4a; }
* { box-sizing: border-box; font: 500 14px/20px Roboto, Arial, sans-serif; }
[hidden] { display: none !important; }
form { display: flex; gap: 16px; margin: 12px 0; padding: 12px; border-radius: 12px; background: var(--bg); color: var(--fg); }
main { flex: 1; min-width: 0; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; }
label, .group { display: flex; align-items: center; gap: 8px; }
input[type=text], select { height: 36px; padding: 0 10px; color: var(--fg); background: var(--field); border: 1px solid var(--line); border-radius: 8px; }
input[type=text] { width: 88px; font-variant-numeric: tabular-nums; }
input[type=range] { width: 140px; accent-color: #d9001b; }
button { height: 36px; padding: 0 14px; border: 0; border-radius: 18px; cursor: pointer; color: var(--fg); background: color-mix(in srgb, var(--fg) 12%, transparent); }
button:hover { background: color-mix(in srgb, var(--fg) 20%, transparent); }
button.go { color: #fff; background: #d9001b; }
button.go:hover { background: #b80017; }
button:disabled, input:disabled, select:disabled { opacity: .5; cursor: default; }
:focus-visible { outline: 2px solid #3ea6ff; outline-offset: 1px; }
.language { margin-left: auto; }
p { margin: 8px 0 0; color: var(--dim); font-weight: 400; font-variant-numeric: tabular-nums; }
p.error { color: #d9001b; }
:host-context(html[dark]) p.error { color: #ff8080; }
progress { display: block; width: 100%; height: 4px; margin-top: 8px; accent-color: #d9001b; }
canvas { height: 128px; border-radius: 6px; background: #000; }
`;

const getPlayer = () => document.querySelector("#movie_player");
const getVideo = () => getPlayer()?.querySelector("video") ?? null;
const isAd = () => !!getPlayer()?.matches(".ad-showing, .ad-interrupting");

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

// Dil değişince güncellenecek metinler: [öğe, özellik, anahtar]
const translated = [];
function localize(node, key, property = "textContent") {
  translated.push([node, property, key]);
  return node;
}
const button = (key, props = {}) => localize(el("button", { type: "button", ...props }), key);
const option = (value, key) => localize(el("option", { value }), key);
const field = (key, control) => el("label", {}, localize(el("span"), key), control);

const host = el("div", { id: "yt-klip-alici", hidden: true });
const startInput = el("input", { type: "text", placeholder: "0:00", autocomplete: "off" });
const endInput = el("input", { type: "text", placeholder: "0:30", autocomplete: "off" });
const startNow = localize(button("now"), "startNowTitle", "title");
const endNow = localize(button("now"), "endNowTitle", "title");
const format = el("select", {}, option("original", "original"), option("vertical", "vertical"));
const quality = el("select", {},
  el("option", { value: "1080", textContent: "1080p" }),
  el("option", { value: "720", textContent: "720p" }),
  option("best", "best"));
const crop = el("input", { type: "range", min: 0, max: 100, value: 50 });
const cropLabel = field("crop", crop);
cropLabel.hidden = true;
const go = button("download", { type: "submit", className: "go" });
const cancel = button("cancel", { hidden: true });
const showButton = button("show", { hidden: true });
const languageSelect = localize(el("select", { className: "language" },
  el("option", { value: "tr", textContent: "TR" }),
  el("option", { value: "en", textContent: "EN" })), "language", "ariaLabel");
const status = el("p");
status.setAttribute("role", "status");
const bar = el("progress", { max: 1, value: 0, hidden: true });
const canvas = el("canvas", { hidden: true });
const form = el("form", {},
  el("main", {},
    el("div", { className: "row" },
      el("div", { className: "group" }, field("start", startInput), startNow),
      el("div", { className: "group" }, field("end", endInput), endNow),
      field("format", format), field("quality", quality), cropLabel, go, cancel, showButton, languageSelect),
    status, bar),
  canvas);
host.attachShadow({ mode: "open" }).append(el("style", { textContent: CSS_TEXT }), form);

let shown = { key: "enterTimes" }; // ekrandaki durum yazısı
let job = null; // süren indirmenin arka plan bağlantısı
let savedFile = null;
let currentId = null;

const videoId = () =>
  location.pathname === "/watch" ? new URLSearchParams(location.search).get("v") : null;
const isVertical = () => format.value === "vertical";
const cropX = () => crop.value / 100;

function say(key, params, isError = false) {
  shown = { key, params, isError };
  const text = t(key, params);
  if (status.textContent !== text) status.textContent = text;
  status.className = isError ? "error" : "";
}

function setLanguage(value) {
  if (value in STRINGS) language = value;
  languageSelect.value = language;
  form.lang = language;
  for (const [node, property, key] of translated) node[property] = t(key);
  say(shown.key, shown.params, shown.isError);
}

function readRange() {
  const start = parseTime(startInput.value);
  const end = parseTime(endInput.value);
  if (start === null || end === null) return { error: "badTime" };
  if (end <= start) return { error: "badOrder" };
  return { start, end };
}

function describe() {
  if (job) return;
  if (!startInput.value || !endInput.value) return say("enterTimes");
  const range = readRange();
  if (range.error) return say(range.error, {}, true);
  say("length", { length: formatTime(range.end - range.start) });
}

function preview() {
  if (host.hidden || canvas.hidden) return;
  if (canvas.width !== 216) [canvas.width, canvas.height] = [216, 384];
  const video = getVideo();
  if (!video?.videoWidth || video.readyState < 2) return;
  // Yardımcıdaki ffmpeg kırpmasıyla aynı alan gösterilir.
  const sw = Math.min(video.videoWidth, (video.videoHeight * 9) / 16);
  const sh = Math.min(video.videoHeight, (video.videoWidth * 16) / 9);
  canvas.getContext("2d").drawImage(video, (video.videoWidth - sw) * cropX(), (video.videoHeight - sh) / 2, sw, sh, 0, 0, canvas.width, canvas.height);
}

function setBusy(busy) {
  for (const node of [startInput, endInput, startNow, endNow, format, quality, crop, go]) node.disabled = busy;
  go.hidden = busy;
  cancel.hidden = bar.hidden = !busy;
}

function makeClip() {
  const range = readRange();
  if (range.error) return say(range.error, {}, true);

  let port;
  try {
    port = chrome.runtime.connect();
  } catch {
    return say("disconnected", {}, true); // eklenti yeniden yüklenmiş, sayfa eski
  }
  job = port;
  showButton.hidden = true;
  setBusy(true);
  say("starting");
  bar.removeAttribute("value"); // oran gelene kadar belirsiz ilerleme

  port.onMessage.addListener((message) => {
    if (job !== port) return; // iptal edilmiş eski indirme
    if (message.type === "status") say(message.key, message.params);
    else if (message.type === "progress") {
      bar.value = message.ratio;
      say("downloading", { percent: Math.floor(message.ratio * 100) });
    } else if (message.type === "done") {
      savedFile = message.file;
      const size = Math.round(message.size / 1e5) / 10;
      endJob("done", { name: message.name, quality: message.quality, size });
      showButton.hidden = false;
    } else if (message.type === "error") endJob(message.key, message.params, true);
  });
  port.onDisconnect.addListener(() => {
    if (job === port) endJob("disconnected", {}, true);
  });
  port.postMessage({
    type: "clip",
    videoId: currentId,
    start: range.start,
    end: range.end,
    vertical: isVertical(),
    cropX: cropX(),
    quality: quality.value,
  });
}

function endJob(key, params, isError = false) {
  job = null;
  setBusy(false);
  say(key, params, isError);
}

function cancelJob() {
  if (!job) return;
  job.postMessage({ type: "cancel" });
  endJob("cancelled");
}

function showSavedFile() {
  const port = chrome.runtime.connect();
  port.onMessage.addListener((message) => message.type === "error" && say(message.key, message.params, true));
  port.postMessage({ type: "show", file: savedFile });
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!job) makeClip();
});
cancel.addEventListener("click", cancelJob);
showButton.addEventListener("click", showSavedFile);
for (const [button, input] of [[startNow, startInput], [endNow, endInput]]) {
  button.addEventListener("click", () => {
    const video = getVideo();
    if (!video || isAd()) return;
    input.value = formatTime(video.currentTime);
    describe();
  });
  input.addEventListener("input", describe);
}
format.addEventListener("change", () => {
  canvas.hidden = cropLabel.hidden = !isVertical();
  preview();
});
crop.addEventListener("input", preview);
languageSelect.addEventListener("change", () => {
  setLanguage(languageSelect.value);
  chrome.storage?.local.set({ language });
});
// Panelde yazarken YouTube kısayolları (rakamla sarma vb.) çalışmasın.
for (const type of ["keydown", "keyup", "keypress"]) {
  host.addEventListener(type, (e) => e.stopPropagation());
}

// Kapatmak süren indirmeyi durdurmaz; panel yeniden açılınca ilerleme görünür.
chrome.runtime.onMessage.addListener((message) => {
  if (message !== "toggle-panel") return;
  host.hidden = !host.hidden;
  if (!host.hidden) {
    refresh();
    host.scrollIntoView({ block: "nearest" });
  }
});

// YouTube sayfayı yenilemeden gezindiği için panelin yeri düzenli denetlenir.
function refresh() {
  const id = videoId();
  if (id !== currentId) {
    currentId = id;
    startInput.value = endInput.value = "";
    describe();
  }
  if (!id) return host.remove();
  const below = document.querySelector("ytd-watch-flexy #below");
  if (below && host.parentElement !== below) below.prepend(host);
  preview();
}
setLanguage(language);
chrome.storage.local.get("language").then((saved) => setLanguage(saved.language));
setInterval(refresh, 500);
document.addEventListener("yt-navigate-finish", refresh);
refresh();
