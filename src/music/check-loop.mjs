// Decode/clipping/join checks for the PEPE RUN loop. Pure Node, no dependencies.
//   node src/music/check-loop.mjs master.wav [decoded-ogg.wav ...]
// Each argument must be a RIFF WAV (PCM s16 or IEEE float32). Decode the Ogg first, e.g.
//   ffmpeg -i pepe-run-loop.ogg -c:a pcm_f32le decoded.wav
// Reports per file: samples, seconds, peak dBFS, clipped samples, RMS, loop-join discontinuity
// (|x[0]-x[N-1]| compared with the distribution of all adjacent-sample steps), and for files after
// the first, the error vs the master (SNR, max abs diff) to prove they are encodings of the same asset.
import { readFileSync } from 'node:fs';

export function readWav(path) {
  const b = readFileSync(path); if (b.toString('ascii', 0, 4) !== 'RIFF') throw Error(path + ': not RIFF');
  let p = 12, fmt, data;
  while (p + 8 <= b.length) { const id = b.toString('ascii', p, p + 4), sz = b.readUInt32LE(p + 4);
    if (id === 'fmt ') fmt = { tag: b.readUInt16LE(p + 8), ch: b.readUInt16LE(p + 10), sr: b.readUInt32LE(p + 12), bits: b.readUInt16LE(p + 22) };
    if (id === 'data') data = b.subarray(p + 8, p + 8 + sz);
    p += 8 + sz + (sz & 1); }
  let tag = fmt.tag; if (tag === 0xfffe) tag = fmt.bits === 32 ? 3 : 1;
  const bps = fmt.bits / 8, n = Math.floor(data.length / (bps * fmt.ch)), chans = [...Array(fmt.ch)].map(() => new Float32Array(n));
  for (let i = 0; i < n; i++) for (let c = 0; c < fmt.ch; c++) { const o = (i * fmt.ch + c) * bps;
    chans[c][i] = tag === 3 ? data.readFloatLE(o) : data.readInt16LE(o) / 32768; }
  return { ...fmt, n, chans };
}

export function analyse(w) {
  let peak = 0, clipped = 0, sq = 0; const steps = [];
  for (const ch of w.chans) for (let i = 0; i < w.n; i++) { const a = Math.abs(ch[i]); peak = Math.max(peak, a);
    if (a >= 0.999) clipped++; sq += ch[i] * ch[i]; if (i && i % 7 === 0) steps.push(Math.abs(ch[i] - ch[i - 1])); }
  steps.sort((a, b) => a - b);
  const join = Math.max(...w.chans.map((ch) => Math.abs(ch[0] - ch[w.n - 1])));
  const pct = (q) => steps[Math.floor(q * (steps.length - 1))];
  const rank = steps.filter((s) => s < join).length / steps.length;
  return { samples: w.n, sampleRate: w.sr, channels: w.ch, seconds: w.n / w.sr,
    peakDbfs: +(20 * Math.log10(peak)).toFixed(2), clippedSamples: clipped,
    rmsDbfs: +(10 * Math.log10(sq / (w.n * w.ch))).toFixed(2),
    join: { absStep: +join.toFixed(5), medianStep: +pct(0.5).toFixed(5), p99Step: +pct(0.99).toFixed(5), percentileOfAllSteps: +(100 * rank).toFixed(1) } };
}

const files = process.argv.slice(2);
if (files.length) {
  const master = readWav(files[0]), report = {};
  for (const f of files) {
    const w = f === files[0] ? master : readWav(f), r = analyse(w);
    if (w !== master) { let e = 0, s = 0, mx = 0; const n = Math.min(w.n, master.n);
      for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) { const d = w.chans[c][i] - master.chans[c][i]; e += d * d; s += master.chans[c][i] ** 2; mx = Math.max(mx, Math.abs(d)); }
      r.vsMaster = { sameLength: w.n === master.n, snrDb: +(10 * Math.log10(s / e)).toFixed(1), maxAbsDiff: +mx.toFixed(4) }; }
    report[f] = r;
  }
  console.log(JSON.stringify(report, null, 2));
}
