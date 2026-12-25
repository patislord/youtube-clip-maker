// Eklentinin konuştuğu yerel yardımcı (native messaging).
// Adresleri yt-dlp bulur, ffmpeg yalnızca istenen aralığı indirip MP4 yapar.
"use strict";

const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const config = JSON.parse(fs.readFileSync(path.join(__dirname, "config.json"), "utf8").replace(/^\uFEFF/, ""));
const YTDLP = path.join(__dirname, "yt-dlp.exe");
const FFMPEG = path.join(__dirname, "ffmpeg.exe");
const QUALITIES = ["best", "1080", "720"];

let child = null;
let tempFile = null;
let closing = false;

function send(message) {
  const body = Buffer.from(JSON.stringify(message));
  const size = Buffer.alloc(4);
  size.writeUInt32LE(body.length);
  process.stdout.write(Buffer.concat([size, body]));
}

function run(file, args, onStdout) {
  return new Promise((resolve, reject) => {
    child = spawn(file, args, { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (text) => (onStdout ? onStdout(text) : (stdout += text)));
    child.stderr.on("data", (text) => (stderr = (stderr + text).slice(-20000)));
    child.on("error", reject);
    child.on("close", (code) => {
      child = null;
      if (code === 0) resolve(stdout);
      else reject(new Error(stderr.trim() || `${path.basename(file)} ${code} koduyla kapandı`));
    });
  });
}

function validate(job) {
  const ok =
    /^[\w-]{11}$/.test(job.videoId) &&
    Number.isFinite(job.start) && Number.isFinite(job.end) &&
    job.start >= 0 && job.end > job.start &&
    typeof job.vertical === "boolean" &&
    job.cropX >= 0 && job.cropX <= 1 &&
    QUALITIES.includes(job.quality);
  if (!ok) throw new Error("Geçersiz istek.");
}

async function getInfo({ videoId, quality }) {
  const args = [
    "--ignore-config", "--no-playlist", "--no-warnings", "--encoding", "utf-8",
    "--js-runtimes", `node:${process.execPath}`,
    "-f", "bv*[dynamic_range=SDR]+ba/bv*+ba/b",
    ...(quality === "best" ? [] : ["-S", `res:${quality}`]),
    "-J", "--", `https://www.youtube.com/watch?v=${videoId}`,
  ];
  try {
    return JSON.parse(await run(YTDLP, args));
  } catch (error) {
    if (closing || knownError(error.message)) throw error;
    // YouTube değişmiş olabilir: yt-dlp'nin yenisi varsa güncelleyip bir kez daha dene.
    send({ type: "status", text: "yt-dlp güncelleniyor…" });
    await run(YTDLP, ["--ignore-config", "-U"]).catch(() => {});
    return JSON.parse(await run(YTDLP, args));
  }
}

function knownError(text) {
  if (/403 Forbidden/.test(text)) return "YouTube dosyayı vermedi (403). Biraz sonra tekrar dene.";
  if (/private video/i.test(text)) return "Bu video gizli.";
  if (/confirm your age|age-restricted/i.test(text)) return "Yaş sınırlı video indirilemiyor.";
  if (/members-only|join this channel/i.test(text)) return "Bu video yalnızca kanal üyelerine açık.";
  if (/not a bot/i.test(text)) return "YouTube şu an indirmeye izin vermiyor. Bir süre sonra tekrar dene.";
  if (/DRM/.test(text)) return "Bu video kopya korumalı, indirilemez.";
  if (/video (is )?unavailable|not available/i.test(text)) return "Video kullanılamıyor.";
  if (/getaddrinfo|timed out|Unable to connect/i.test(text)) return "İnternet bağlantısı kurulamadı.";
  return null;
}

function formatTime(seconds) {
  const tenths = Math.round(seconds * 10);
  const s = Math.floor(tenths / 10);
  const pad = (n) => String(n).padStart(2, "0");
  const base = s >= 3600
    ? `${Math.floor(s / 3600)}.${pad(Math.floor(s / 60) % 60)}.${pad(s % 60)}`
    : `${Math.floor(s / 60)}.${pad(s % 60)}`;
  return tenths % 10 ? `${base},${tenths % 10}` : base;
}

function targetPath(title, start, end) {
  const safe = title.replace(/[\\/:*?"<>|\p{Cc}]+/gu, " ").replace(/\s+/g, " ").trim();
  const base = `${[...safe].slice(0, 100).join("").trim() || "klip"} [${formatTime(start)}-${formatTime(end)}]`;
  for (let i = 1; ; i++) {
    const file = path.join(config.downloads, `${base}${i > 1 ? ` (${i})` : ""}.mp4`);
    if (!fs.existsSync(file)) return file;
  }
}

function videoFilter({ vertical, cropX }, { width, height }) {
  if (!vertical) return "crop=trunc(iw/2)*2:trunc(ih/2)*2,setsar=1";
  const size = Math.min(width, height) >= 1080 ? "1080:1920" : "720:1280";
  return `crop=w='min(iw,ih*9/16)':h='min(ih,iw*16/9)':x='(iw-ow)*${cropX}':y='(ih-oh)/2',scale=${size},setsar=1`;
}

// Reklamlı videolarda YouTube, dosya adresini reklam süresi dolunca açar; erken istek 403 alır.
async function waitUntilAvailable(formats) {
  const opensAt = Math.max(0, ...formats.map((format) => format.available_at ?? 0)) * 1000;
  const delay = opensAt - Date.now() + 500;
  if (!opensAt || delay <= 0) return;
  send({ type: "status", text: `YouTube'un reklam süresi bekleniyor (${Math.ceil(delay / 1000)} sn)…` });
  await new Promise((resolve) => setTimeout(resolve, delay));
}

async function makeClip(job) {
  validate(job);
  try {
    await downloadClip(job);
  } catch (error) {
    if (closing || !/403 Forbidden/.test(error.message)) throw error;
    await downloadClip(job); // adres geçersizleşmiş olabilir, yenisiyle bir kez daha
  }
}

async function downloadClip(job) {
  send({ type: "status", text: "Video aranıyor…" });
  const info = await getInfo(job);
  if (info.is_live || info.live_status === "is_live") throw new Error("Canlı yayından klip alınamaz.");
  if (info.duration && job.start >= info.duration) throw new Error("Başlangıç, videonun süresinden sonra.");
  const end = info.duration ? Math.min(job.end, info.duration) : job.end;
  const length = end - job.start;

  const formats = info.requested_formats ?? [info];
  const video = formats[0];
  await waitUntilAvailable(formats);
  const inputs = formats.flatMap((format) => {
    const headers = Object.entries(format.http_headers ?? {}).map(([k, v]) => `${k}: ${v}\r\n`).join("");
    // YouTube tek parça uzun istekleri yavaşlatır; 10 MB'lık parçalarla istenir.
    const chunks = format.protocol === "https" ? ["-request_size", "10000000"] : [];
    return [...chunks, "-headers", headers, "-ss", String(job.start), "-t", String(length), "-i", format.url];
  });

  fs.mkdirSync(path.join(__dirname, "gecici"), { recursive: true });
  tempFile = path.join(__dirname, "gecici", `${process.pid}.mp4`);
  send({ type: "progress", ratio: 0 });
  await run(FFMPEG, [
    "-hide_banner", "-loglevel", "error", "-nostdin", "-y",
    ...inputs,
    "-map", "0:v:0", "-map", `${formats.length - 1}:a:0?`,
    "-vf", videoFilter(job, video),
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
    "-progress", "pipe:1", tempFile,
  ], (text) => {
    const times = [...text.matchAll(/out_time_us=(\d+)/g)];
    if (times.length) send({ type: "progress", ratio: Math.min(1, times.at(-1)[1] / 1e6 / length) });
  });

  const file = targetPath(info.title, job.start, end);
  // Farklı sürücüde olabileceği için taşımak yerine kopyala.
  fs.copyFileSync(tempFile, file, fs.constants.COPYFILE_EXCL);
  const shortSide = Math.min(video.width, video.height);
  send({ type: "done", file, name: path.basename(file), size: fs.statSync(file).size, quality: shortSide });
}

function showFile(file) {
  const full = path.resolve(String(file));
  if (path.dirname(full) !== path.resolve(config.downloads) || !fs.existsSync(full)) {
    throw new Error("Dosya artık İndirilenler klasöründe değil.");
  }
  spawn("explorer.exe", [`/select,"${full}"`], { windowsVerbatimArguments: true, detached: true, stdio: "ignore" }).unref();
}

function cleanUp() {
  if (tempFile) fs.rmSync(tempFile, { force: true, maxRetries: 10, retryDelay: 100 });
}

async function handle(message) {
  try {
    if (message.type === "clip") await makeClip(message);
    else if (message.type === "show") showFile(message.file);
    else throw new Error("Bilinmeyen istek.");
  } catch (error) {
    if (closing) return;
    const lines = error.message.split("\n").filter(Boolean);
    send({ type: "error", text: knownError(error.message) ?? (lines.at(-1) ?? "Bilinmeyen hata").slice(0, 300) });
  }
  cleanUp();
  process.stdout.end(() => process.exit(0));
}

// Tek istek okunur; bağlantı kapanırsa (iptal) çalışan işlem durdurulur.
let buffer = Buffer.alloc(0);
let received = false;
process.stdin.on("data", (chunk) => {
  if (received) return;
  buffer = Buffer.concat([buffer, chunk]);
  if (buffer.length < 4) return;
  const size = buffer.readUInt32LE(0);
  if (size > 65536) process.exit(1);
  if (buffer.length < 4 + size) return;
  received = true;
  handle(JSON.parse(buffer.subarray(4, 4 + size).toString("utf8")));
});
process.stdin.on("end", () => {
  closing = true;
  const exit = () => {
    try { cleanUp(); } finally { process.exit(0); }
  };
  if (!child) return exit();
  child.once("close", exit);
  spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], { windowsHide: true, stdio: "ignore" });
});
process.stdout.on("error", () => {});
