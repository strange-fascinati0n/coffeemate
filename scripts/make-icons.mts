// Renders the app icon SVG to the manifest PNG sizes.
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

// sharp ships with Next.js; resolve it through next so no extra dependency is added.
const require = createRequire(import.meta.url);
type Sharp = (input: Buffer) => { resize(size: number): { png(): { toFile(path: string): Promise<unknown> } } };
const sharp = require(
  require.resolve("sharp", { paths: [require.resolve("next")] }),
) as Sharp;

function iconSvg(padding: number): string {
  // padding: share of the canvas kept free around the cup (maskable icons need ~10%).
  const s = 512;
  const inner = s * (1 - padding * 2);
  const k = inner / 512;
  const o = s * padding;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ea580c"/><stop offset="1" stop-color="#c2410c"/></linearGradient></defs>
  <rect width="${s}" height="${s}" rx="${padding ? 0 : 112}" fill="url(#g)"/>
  <g transform="translate(${o} ${o}) scale(${k})">
    <path d="M136 176h208l-22 196a36 36 0 0 1-36 32H194a36 36 0 0 1-36-32z" fill="#fdfbf7"/>
    <path d="M150 230h180l-6 52H156z" fill="#d97706"/>
    <path d="M344 214c58 0 58 92 0 92" fill="none" stroke="#fdfbf7" stroke-width="26" stroke-linecap="round"/>
    <rect x="122" y="150" width="236" height="34" rx="17" fill="#fdfbf7"/>
    <path d="M210 120c0-24 24-24 24-48M262 120c0-24 24-24 24-48" fill="none" stroke="#fdfbf7" stroke-width="16" stroke-linecap="round" opacity=".85"/>
  </g>
</svg>`;
}

async function main() {
  mkdirSync("public/icons", { recursive: true });
  const rounded = Buffer.from(iconSvg(0));
  const maskable = Buffer.from(iconSvg(0.1));
  writeFileSync("src/app/icon.svg", iconSvg(0));
  await sharp(rounded).resize(192).png().toFile("public/icons/icon-192.png");
  await sharp(rounded).resize(512).png().toFile("public/icons/icon-512.png");
  await sharp(maskable).resize(512).png().toFile("public/icons/maskable-512.png");
  await sharp(maskable).resize(180).png().toFile("src/app/apple-icon.png");
  console.log("Icons written.");
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
