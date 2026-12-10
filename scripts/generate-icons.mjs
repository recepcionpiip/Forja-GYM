// Rasterización determinista de la marca geométrica original, sin recursos externos.
import { deflateSync } from 'node:zlib';
import { mkdir, writeFile } from 'node:fs/promises';
const polygons = [
  [
    [37, 30],
    [98, 30],
    [90, 48],
    [58, 48],
    [53, 61],
    [83, 61],
    [75, 79],
    [46, 79],
    [38, 101],
    [17, 101],
  ],
  [
    [96, 66],
    [110, 61],
    [96, 100],
    [82, 100],
  ],
];
const inside = (x, y, points) => {
  let hit = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i],
      [xj, yj] = points[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};
const table = Array.from({ length: 256 }, (_, i) => {
  let c = i;
  for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (b) => {
  let c = 0xffffffff;
  for (const n of b) c = table[(c ^ n) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function chunk(name, data) {
  const type = Buffer.from(name),
    len = Buffer.alloc(4),
    check = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  check.writeUInt32BE(crc(Buffer.concat([type, data])));
  return Buffer.concat([len, type, data, check]);
}
function png(size, maskable = false) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  const scale = maskable ? 0.78 : 1;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let hits = 0;
      for (let sy = 0; sy < 3; sy++)
        for (let sx = 0; sx < 3; sx++) {
          const px = (((x + (sx + 0.5) / 3) / size) * 128 - 64) / scale + 64,
            py = (((y + (sy + 0.5) / 3) / size) * 128 - 64) / scale + 64;
          if (polygons.some((p) => inside(px, py, p))) hits++;
        }
      const t = hits / 9;
      const at = y * (size * 3 + 1) + 1 + x * 3;
      [11, 14, 19].forEach((v, c) => {
        raw[at + c] = Math.round(v + ([128, 178, 255][c] - v) * t);
      });
    }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
await mkdir('public/icons', { recursive: true });
for (const [name, size, mask] of [
  ['icon-192', 192, false],
  ['icon-512', 512, false],
  ['maskable-512', 512, true],
  ['apple-touch-icon', 180, false],
])
  await writeFile(`public/icons/${name}-blue.png`, png(size, mask));
console.log('4 iconos PNG originales generados.');
