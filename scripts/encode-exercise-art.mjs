// Technical format/size conversion only; no changes to illustration content.
import { chromium } from '@playwright/test';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const sourceDir = process.argv[3] ?? 'artifacts/exercise-art';
const outputDir = process.argv[4] ?? 'public/exercise-art';
await mkdir(outputDir, { recursive: true });
const entries = JSON.parse(
  await readFile(process.argv[2] ?? 'artifacts/exercise-art/generated.json', 'utf8'),
);
const browser = await chromium.launch();
const output = [];
try {
  const page = await browser.newPage();
  for (const { id } of entries) {
    const source = await readFile(`${sourceDir}/${id}.png`);
    const result = await page.evaluate(async (data) => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + data;
      await img.decode();
      const ratio = Math.min(1, 1100 / img.width);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * ratio);
      canvas.height = Math.round(img.height * ratio);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      return {
        data: canvas.toDataURL('image/webp', 0.86).split(',')[1],
        width: canvas.width,
        height: canvas.height,
      };
    }, source.toString('base64'));
    const encoded = Buffer.from(result.data, 'base64');
    await writeFile(`${outputDir}/${id}.webp`, encoded);
    output.push({ id, width: result.width, height: result.height, bytes: encoded.length });
  }
  await writeFile(`${sourceDir}/encoded.json`, JSON.stringify(output, null, 2));
  console.log(
    JSON.stringify({ files: output.length, bytes: output.reduce((sum, e) => sum + e.bytes, 0) }),
  );
} finally {
  await browser.close();
}
