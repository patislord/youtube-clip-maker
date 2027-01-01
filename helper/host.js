// Eklentinin konuştuğu yerel yardımcı (native messaging).
// Adresleri yt-dlp bulur, ffmpeg yalnızca istenen aralığı indirip MP4, MP3 veya GIF yapar.
"use strict";

const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const config = JSON.parse(fs.readFileSync(path.join(__dirname, "config.json"), "utf8").replace(/^\uFEFF/, ""));
const YTDLP = path.join(__dirname, "yt-dlp.exe");
const FFMPEG = path.join(__dirname, "ffmpeg.exe");
const FORMATS = ["mp4", "mp3", "gif"];
const QUALITIES = ["best", "2160", "1440", "1080", "720", "480", "360", "240", "144"];
const SIZES = [[1080, 1920], [720, 1280], [480, 854], [360, 640], [240, 426], [144, 256]]; // [kısa kenar, uzun kenar]
const GIF_MAX_SECONDS = 30; // paneldeki sınırla aynı
const GIF_MAX_QUALITY = 1080;

let child = null;
let tempDir = null;
let closing = false;

// Mesajı, eklentideki i18n.js anahtarıdır.
class ClipError extends Error {}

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
      else reject(new Error(stderr.trim() || `${path.basename(file)} exit code ${code}`));
    });
  });
}

function validate(job) {
  const ok =
    /^[\w-]{11}$/.test(job.videoId) &&
    Number.isFinite(job.start) && Number.isFinite(job.end) &&
    job.start >= 0 && job.end > job.start &&
    FORMATS.includes(job.format) &&
    typeof job.vertical === "boolean" &&
    job.cropX >= 0 && job.cropX <= 1 &&
    QUALITIES.includes(job.quality) &&
    (job.format !== "gif" || (job.end - job.start <= GIF_MAX_SECONDS + 0.001 && Number(job.quality) <= GIF_MAX_QUALITY));
  if (!ok) throw new ClipError("badRequest");
}

// yt-dlp'nin hangi akışları seçeceği.
function streamArgs({ format, quality, vertical }) {
  if (format === "mp3") return ["-f", "ba/b"];
  if (format === "gif") {
    // Dikey kırpma görüntünün üçte birini alır; bulanık büyütme olmasın diye bir üst kalite indirilir.
    const [, long] = SIZES.find(([short]) => short === Number(quality));
    const source = vertical ? QUALITIES.findLast((value) => Number(value) >= long) : quality;
    return ["-f", "bv*[dynamic_range=SDR]/bv*/b", "-S", `res:${source}`];
  }
  return ["-f", "bv*[dynamic_range=SDR]+ba/bv*+ba/b", ...(quality === "best" ? [] : ["-S", `res:${quality}`])];
}

async function getInfo(job) {
  const args = [
    "--ignore-config", "--no-playlist", "--no-warnings", "--encoding", "utf-8",
    "--js-runtimes", `node:${process.execPath}`,
    ...streamArgs(job),
    "-J", "--", `https://www.youtube.com/watch?v=${job.videoId}`,
  ];
  try {
    return JSON.parse(await run(YTDLP, args));
  } catch (error) {
    if (closing || knownError(error.message)) throw error;
    // YouTube değişmiş olabilir: yt-dlp'nin yenisi varsa güncelleyip bir kez daha dene.
    send({ type: "status", key: "updating" });
    await run(YTDLP, ["--ignore-config", "-U"]).catch(() => {});
    return JSON.parse(await run(YTDLP, args));
  }
}

// yt-dlp ve ffmpeg çıktısını i18n.js anahtarına çevirir.
function knownError(text) {
  if (/403 Forbidden/.test(text)) return "forbidden";
  if (/private video/i.test(text)) return "private";
  if (/confirm your age|age-restricted/i.test(text)) return "age";
  if (/members-only|join this channel/i.test(text)) return "members";
  if (/not a bot/i.test(text)) return "blocked";
  if (/DRM/.test(text)) return "drm";
  // "Requested format is not available" buraya girmez: o, yt-dlp'nin eskidiğini gösterir ve güncelleme ister.
  if (/video (is )?(unavailable|not available)/i.test(text)) return "unavailable";
  if (/getaddrinfo|timed out|Unable to connect/i.test(text)) return "network";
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

function targetPath(title, start, end, extension) {
  const safe = title.replace(/[\\/:*?"<>|\p{Cc}]+/gu, " ").replace(/\s+/g, " ").trim();
  const base = `${[...safe].slice(0, 100).join("").trim() || "clip"} [${formatTime(start)}-${formatTime(end)}]`;
  for (let i = 1; ; i++) {
    const file = path.join(config.downloads, `${base}${i > 1 ? ` (${i})` : ""}.${extension}`);
    if (!fs.existsSync(file)) return file;
  }
}

function cropFilter({ vertical, cropX }) {
  return vertical
    ? `crop=w='min(iw,ih*9/16)':h='min(ih,iw*16/9)':x='(iw-ow)*${cropX}':y='(ih-oh)/2'`
    : "crop=trunc(iw/2)*2:trunc(ih/2)*2";
}

// Dikey klibin boyutu: sınırı ve kaynağın kalitesini aşmayan en büyük standart boyut.
function verticalSize(limit, { width, height }) {
  return SIZES.find(([short]) => short <= Math.min(limit, width, height)) ?? SIZES.at(-1);
}

function videoFilter(job, source) {
  const scale = job.vertical ? `scale=${verticalSize(1080, source).join(":")},` : "";
  return `${cropFilter(job)},${scale}setsar=1`;
}

// GIF seçilen kaliteye sığdırılır, küçük kaynak büyütülmez.
function gifSize(job, source) {
  const limit = Number(job.quality);
  if (job.vertical) return verticalSize(limit, source);
  const [short, long] = SIZES.find(([short]) => short === limit);
  const { width, height } = source;
  const scale = Math.min(1, short / Math.min(width, height), long / Math.max(width, height));
  return [width, height].map((side) => Math.round((side * scale) / 2) * 2);
}

// MP4 ve MP3 için ffmpeg'in çıktı ayarları.
function outputArgs(job, formats) {
  if (job.format === "mp3") return ["-map", "0:a:0", "-c:a", "libmp3lame", "-b:a", "192k"];
  return [
    "-map", "0:v:0", "-map", `${formats.length - 1}:a:0?`,
    "-vf", videoFilter(job, formats[0]),
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
  ];
}

// Reklamlı videolarda YouTube, dosya adresini reklam süresi dolunca açar; erken istek 403 alır.
async function waitUntilAvailable(formats) {
  const opensAt = Math.max(0, ...formats.map((format) => format.available_at ?? 0)) * 1000;
  const delay = opensAt - Date.now() + 500;
  if (!opensAt || delay <= 0) return;
  send({ type: "status", key: "adWait", params: { seconds: Math.ceil(delay / 1000) } });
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

// ffmpeg'i çalıştırır, ilerlemesini panele bildirir.
async function encode(args, length, key) {
  send({ type: "progress", ratio: 0, key });
  await run(FFMPEG, ["-hide_banner", "-loglevel", "error", "-nostdin", "-y", "-progress", "pipe:1", ...args], (text) => {
    const times = [...text.matchAll(/out_time_us=(\d+)/g)];
    if (times.length) send({ type: "progress", ratio: Math.min(1, times.at(-1)[1] / 1e6 / length), key });
  });
}

// Önce küçültülmüş kareler ile klibe özel 256 renklik palet, sonra GIF çıkar.
// Tek adımda yapılsaydı ffmpeg bütün kareleri bellekte tutardı.
async function encodeGif(job, size, inputs, output, length) {
  const frames = path.join(tempDir, "frames.mkv");
  const palette = path.join(tempDir, "palette.png");
  await encode([
    ...inputs,
    "-filter_complex", `[0:v:0]${cropFilter(job)},fps=15,scale=${size.join(":")}:flags=lanczos,setsar=1,split[v][c];[c]palettegen[p]`,
    "-map", "[v]", "-c:v", "libx264rgb", "-preset", "ultrafast", "-qp", "0", frames, // kayıpsız
    "-map", "[p]", "-frames:v", "1", "-update", "1", palette,
  ], length);
  await encode(["-i", frames, "-i", palette, "-lavfi", "paletteuse=dither=bayer:bayer_scale=5", output], length, "makingGif");
}

async function downloadClip(job) {
  send({ type: "status", key: "searching" });
  const info = await getInfo(job);
  if (info.is_live || info.live_status === "is_live") throw new ClipError("live");
  if (info.duration && job.start >= info.duration) throw new ClipError("pastEnd");
  const end = info.duration ? Math.min(job.end, info.duration) : job.end;
  const length = end - job.start;

  const formats = info.requested_formats ?? [info];
  if (job.format === "mp3" && formats[0].acodec === "none") throw new ClipError("noAudio");
  await waitUntilAvailable(formats);
  const inputs = formats.flatMap((format) => {
    const headers = Object.entries(format.http_headers ?? {}).map(([k, v]) => `${k}: ${v}\r\n`).join("");
    // YouTube tek parça uzun istekleri yavaşlatır; 10 MB'lık parçalarla istenir.
    const chunks = format.protocol === "https" ? ["-request_size", "10000000"] : [];
    return [...chunks, "-headers", headers, "-ss", String(job.start), "-t", String(length), "-i", format.url];
  });

  tempDir = path.join(__dirname, "temp", String(process.pid));
  fs.mkdirSync(tempDir, { recursive: true });
  const output = path.join(tempDir, `clip.${job.format}`);
  let size = [formats[0].width, formats[0].height];
  if (job.format === "gif") {
    size = gifSize(job, formats[0]);
    await encodeGif(job, size, inputs, output, length);
  } else await encode([...inputs, ...outputArgs(job, formats), output], length);

  const file = targetPath(info.title, job.start, end, job.format);
  // Farklı sürücüde olabileceği için taşımak yerine kopyala.
  fs.copyFileSync(output, file, fs.constants.COPYFILE_EXCL);
  const quality = job.format === "mp3" ? null : Math.min(...size);
  send({ type: "done", file, name: path.basename(file), size: fs.statSync(file).size, quality });
}

function showFile(file) {
  const full = path.resolve(String(file));
  if (path.dirname(full) !== path.resolve(config.downloads) || !fs.existsSync(full)) {
    throw new ClipError("fileGone");
  }
  spawn("explorer.exe", [`/select,"${full}"`], { windowsVerbatimArguments: true, detached: true, stdio: "ignore" }).unref();
}

function cleanUp() {
  if (tempDir) fs.rmSync(tempDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
}

async function handle(message) {
  try {
    if (message.type === "clip") await makeClip(message);
    else if (message.type === "show") showFile(message.file);
    else throw new ClipError("badRequest");
  } catch (error) {
    if (closing) return;
    const key = error instanceof ClipError ? error.message : knownError(error.message);
    const text = error.message.split("\n").filter(Boolean).at(-1)?.slice(0, 300);
    send(key ? { type: "error", key } : { type: "error", key: "raw", params: { text } });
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
