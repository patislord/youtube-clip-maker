// Süre metni <-> saniye dönüşümleri.
"use strict";

// "83", "1:23", "1:02:03", "1:23.5" kabul eder; geçersizse null döner.
function parseTime(text) {
  const parts = text.trim().replace(",", ".").split(":");
  if (parts.length > 3) return null;
  let total = 0;
  for (let i = 0; i < parts.length; i++) {
    const last = i === parts.length - 1;
    if (!(last ? /^\d+(\.\d+)?$/ : /^\d+$/).test(parts[i])) return null;
    const n = Number(parts[i]);
    if (i > 0 && n >= 60) return null;
    total = total * 60 + n;
  }
  return total;
}

function formatTime(seconds) {
  const tenths = Math.round(seconds * 10);
  const whole = Math.floor(tenths / 10);
  const h = Math.floor(whole / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const s = String(whole % 60).padStart(2, "0");
  const base = h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
  return tenths % 10 ? `${base}.${tenths % 10}` : base;
}

if (typeof module !== "undefined") module.exports = { parseTime, formatTime };
