// Draws the 1080×1350 share PNG: table photo, cup, name, taste strip.
"use client";

import { renderToStaticMarkup } from "react-dom/server";
import { CupIllustration } from "@/components/cup-illustration";
import type { Recipe } from "@/features/builder/catalog";
import { TASTE_AXES, type Taste } from "@/features/builder/taste";
import { shareTitle } from "@/features/creations/service";

export const SHARE_W = 1080;
export const SHARE_H = 1350;
const PHOTO_URL = "/share/table.jpg";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image failed"));
    img.src = src;
  });
}

/** Cover-fit an image into the canvas. */
function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement) {
  const scale = Math.max(SHARE_W / img.width, SHARE_H / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  ctx.drawImage(img, (SHARE_W - w) / 2, (SHARE_H - h) / 2, w, h);
}

/** Fallback: a wood-grain table under a blurred café wall, drawn in code. */
function drawTableFallback(ctx: CanvasRenderingContext2D) {
  const wall = ctx.createLinearGradient(0, 0, 0, SHARE_H * 0.55);
  wall.addColorStop(0, "#5a3d2b");
  wall.addColorStop(1, "#8a6248");
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, SHARE_W, SHARE_H * 0.55);
  ctx.save();
  ctx.filter = "blur(30px)";
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = i % 2 ? "rgba(253,220,160,0.35)" : "rgba(255,245,225,0.25)";
    ctx.beginPath();
    ctx.arc(80 + i * 75, 160 + ((i * 53) % 220), 40 + ((i * 17) % 50), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  const wood = ctx.createLinearGradient(0, SHARE_H * 0.55, 0, SHARE_H);
  wood.addColorStop(0, "#a8744c");
  wood.addColorStop(1, "#6e4528");
  ctx.fillStyle = wood;
  ctx.fillRect(0, SHARE_H * 0.55, SHARE_W, SHARE_H * 0.45);
  ctx.strokeStyle = "rgba(60,30,10,0.18)";
  ctx.lineWidth = 3;
  for (let y = SHARE_H * 0.58; y < SHARE_H; y += 46) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= SHARE_W; x += 60) ctx.lineTo(x, y + Math.sin(x / 90 + y) * 6);
    ctx.stroke();
  }
}

async function cupImage(recipe: Recipe, goldRim: boolean): Promise<HTMLImageElement> {
  const markup = renderToStaticMarkup(
    <CupIllustration
      recipe={recipe}
      size={640}
      goldRim={goldRim}
      animate={false}
      idPrefix="share"
      title=""
    />,
  );
  const url = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml" }));
  try {
    return await loadImage(url);
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 5_000);
  }
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function renderShareImage(input: {
  recipe: Recipe;
  name: string;
  taste: Taste;
  goldRim: boolean;
}): Promise<{ blob: Blob | null; usedFallback: boolean }> {
  const canvas = document.createElement("canvas");
  canvas.width = SHARE_W;
  canvas.height = SHARE_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { blob: null, usedFallback: false };

  let usedFallback = false;
  try {
    drawCover(ctx, await loadImage(PHOTO_URL));
  } catch {
    usedFallback = true;
    drawTableFallback(ctx);
  }

  // Soft dark band at the top for the title.
  const shade = ctx.createLinearGradient(0, 0, 0, 420);
  shade.addColorStop(0, "rgba(28,16,11,0.72)");
  shade.addColorStop(1, "rgba(28,16,11,0)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, SHARE_W, 420);

  // Cup on the tabletop with a shadow ellipse.
  const cup = await cupImage(input.recipe, input.goldRim);
  const cupW = 640;
  const cupH = (cupW * 240) / 200;
  const cupX = (SHARE_W - cupW) / 2;
  const cupY = SHARE_H - cupH - 150;
  ctx.save();
  ctx.filter = "blur(18px)";
  ctx.fillStyle = "rgba(0,0,0,0.38)";
  ctx.beginPath();
  ctx.ellipse(SHARE_W / 2, cupY + cupH - 40, 250, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.drawImage(cup, cupX, cupY, cupW, cupH);

  // Title.
  const family = '-apple-system, "SF Pro Display", Inter, system-ui, sans-serif';
  ctx.fillStyle = "#fdfbf7";
  ctx.textAlign = "center";
  ctx.font = `700 76px ${family}`;
  ctx.fillText(shareTitle(input.name), SHARE_W / 2, 140);

  // Taste strip: four labelled bars.
  const stripX = 140;
  const stripW = SHARE_W - 280;
  const barW = (stripW - 3 * 24) / 4;
  TASTE_AXES.forEach((axis, i) => {
    const x = stripX + i * (barW + 24);
    const value = input.taste[axis.key];
    ctx.fillStyle = "rgba(253,251,247,0.25)";
    roundRect(ctx, x, 190, barW, 16, 8);
    ctx.fill();
    ctx.fillStyle = "#d97706";
    roundRect(ctx, x, 190, Math.max(16, (barW * value) / 100), 16, 8);
    ctx.fill();
    ctx.fillStyle = "#fdfbf7";
    ctx.font = `500 26px ${family}`;
    ctx.fillText(axis.label.split(" / ")[0]!, x + barW / 2, 248);
  });

  // Footer badge.
  ctx.font = `600 34px ${family}`;
  const label = "Made with CoffeeMate";
  const tw = ctx.measureText(label).width + 64;
  ctx.fillStyle = "rgba(28,16,11,0.66)";
  roundRect(ctx, (SHARE_W - tw) / 2, SHARE_H - 104, tw, 64, 32);
  ctx.fill();
  ctx.fillStyle = "#fdfbf7";
  ctx.fillText(label, SHARE_W / 2, SHARE_H - 60);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  return { blob, usedFallback };
}
