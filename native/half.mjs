// node native/half.mjs file.dds...   takes the biggest size out of ready-made pictures (native/bake.sh) wider than 2048: what a phone gets. The smaller sizes are in the file already
import { readFileSync, writeFileSync } from 'node:fs';
for (const f of process.argv.slice(2)) {
  let b = readFileSync(f); const HEAD = 148; let h = b.readUInt32LE(12), w = b.readUInt32LE(16), n = b.readUInt32LE(28), at = HEAD; const block = [71, 72, 80, 81].includes(b.readUInt32LE(128)) ? 8 : 16; if (w <= 2048) continue; // 71 72 BC1, 80 81 BC4: half as big a block
  while (w > 2048 && n > 1) { at += Math.ceil(w / 4) * Math.ceil(h / 4) * block; w >>= 1; h >>= 1; n--; }
  const o = Buffer.concat([b.subarray(0, HEAD), b.subarray(at)]); o.writeUInt32LE(h, 12); o.writeUInt32LE(w, 16); o.writeUInt32LE(n, 28); writeFileSync(f, o);
}
