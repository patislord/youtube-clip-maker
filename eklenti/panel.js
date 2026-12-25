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

const host = el("div", { id: "yt-klip-alici", hidden: true });
const startInput = el("input", { type: "text", placeholder: "0:00", autocomplete: "off" });
const endInput = el("input", { type: "text", placeholder: "0:30", autocomplete: "off" });
const startNow = el("button", { type: "button", textContent: "Şu an", title: "Başlangıcı videonun şu anki yerine ayarla" });
const endNow = el("button", { type: "button", textContent: "Şu an", title: "Bitişi videonun şu anki yerine ayarla" });
const format = el("select", {},
  el("option", { value: "original", textContent: "Orijinal" }),
  el("option", { value: "vertical", textContent: "Dikey 9:16" }));
const quality = el("select", {},
  el("option", { value: "1080", textContent: "1080p" }),
  el("option", { value: "720", textContent: "720p" }),
  el("option", { value: "best", textContent: "En yüksek" }));
const crop = el("input", { type: "range", min: 0, max: 100, value: 50 });
const cropLabel = el("label", { hidden: true }, "Kırpma yeri", crop);
const go = el("button", { type: "submit", className: "go", textContent: "Klibi indir" });
const cancel = el("button", { type: "button", textContent: "İptal", hidden: true });
const showButton = el("button", { type: "button", textContent: "Klasörde göster", hidden: true });
const status = el("p");
status.setAttribute("role", "status");
const bar = el("progress", { max: 1, value: 0, hidden: true });
const canvas = el("canvas", { hidden: true });
const form = el("form", {},
  el("main", {},
    el("div", { className: "row" },
      el("div", { className: "group" }, el("label", {}, "Başlangıç", startInput), startNow),
      el("div", { className: "group" }, el("label", {}, "Bitiş", endInput), endNow),
      el("label", {}, "Format", format), el("label", {}, "Kalite", quality), cropLabel, go, cancel, showButton),
    status, bar),
  canvas);
host.attachShadow({ mode: "open" }).append(el("style", { textContent: CSS_TEXT }), form);

const DISCONNECTED_TEXT = "Eklentiyle bağlantı koptu. Sayfayı yenileyip tekrar dene.";

let job = null; // süren indirmenin arka plan bağlantısı
let savedFile = null;
let currentId = null;

const videoId = () =>
  location.pathname === "/watch" ? new URLSearchParams(location.search).get("v") : null;
const isVertical = () => format.value === "vertical";
const cropX = () => crop.value / 100;

function say(text, isError = false) {
  if (status.textContent !== text) status.textContent = text;
  status.className = isError ? "error" : "";
}

function readRange() {
  const start = parseTime(startInput.value);
  const end = parseTime(endInput.value);
  if (start === null || end === null) return { error: "Başlangıç ve bitişi 1:23 biçiminde yaz." };
  if (end <= start) return { error: "Bitiş, başlangıçtan sonra olmalı." };
  return { start, end };
}

function describe() {
  if (job) return;
  if (!startInput.value || !endInput.value) {
    return say("Klibin başlangıcını ve bitişini yaz.");
  }
  const range = readRange();
  if (range.error) return say(range.error, true);
  say(`Klip süresi ${formatTime(range.end - range.start)}.`);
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
  if (range.error) return say(range.error, true);

  let port;
  try {
    port = chrome.runtime.connect();
  } catch {
    return say(DISCONNECTED_TEXT, true); // eklenti yeniden yüklenmiş, sayfa eski
  }
  job = port;
  showButton.hidden = true;
  setBusy(true);
  say("Başlatılıyor…");
  bar.removeAttribute("value"); // oran gelene kadar belirsiz ilerleme

  port.onMessage.addListener((message) => {
    if (job !== port) return; // iptal edilmiş eski indirme
    if (message.type === "status") say(message.text);
    else if (message.type === "progress") {
      bar.value = message.ratio;
      say(`İndiriliyor, %${Math.floor(message.ratio * 100)}`);
    } else if (message.type === "done") {
      savedFile = message.file;
      const size = (message.size / 1e6).toFixed(1).replace(".", ",");
      endJob(`İndirildi: ${message.name} (${message.quality}p, ${size} MB)`);
      showButton.hidden = false;
    } else if (message.type === "error") endJob(message.text, true);
  });
  port.onDisconnect.addListener(() => {
    if (job === port) endJob(DISCONNECTED_TEXT, true);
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

function endJob(text, isError = false) {
  job = null;
  setBusy(false);
  say(text, isError);
}

function cancelJob() {
  if (!job) return;
  job.postMessage({ type: "cancel" });
  endJob("Klip iptal edildi.");
}

function showSavedFile() {
  const port = chrome.runtime.connect();
  port.onMessage.addListener((message) => message.type === "error" && say(message.text, true));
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
setInterval(refresh, 500);
document.addEventListener("yt-navigate-finish", refresh);
refresh();
