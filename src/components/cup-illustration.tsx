// Layered SVG cup for a recipe; pure, renders to static markup.
import type { CSSProperties } from "react";
import {
  CUP_CAPACITY_ML,
  DAIRY_KEYS,
  getPreset,
  SYRUP_KEYS,
  type ConcentrateKind,
  type DairyKey,
  type Recipe,
  type SyrupKey,
} from "@/features/builder/catalog";

export const CONCENTRATE_COLOR: Record<ConcentrateKind, string> = {
  espresso: "#3b1f14",
  decafEspresso: "#4a2a1c",
  brew: "#2a160d",
  blackTea: "#8a3b12",
  greenTea: "#9c9a35",
  chai: "#b06b33",
  herbal: "#d9b44a",
  matcha: "#6b8e23",
  chocolate: "#4a2512",
};
export const WATER_COLOR = "#d6e9f2";
export const DAIRY_COLOR: Record<DairyKey, string> = {
  whole: "#f5ead8",
  oat: "#ead9b8",
  almond: "#efe1cc",
  soy: "#f1e6cf",
  condensed: "#f3dfa8",
  coconut: "#fbf6ec",
};
export const SYRUP_COLOR: Record<SyrupKey, string> = {
  vanilla: "#f2d28b",
  hazelnut: "#b97a3d",
  caramel: "#c8782a",
  pumpkinSpice: "#d9772b",
  brownSugar: "#8b5a2b",
};

export const FOAM_COLOR = {
  coldFoam: "#fbf7ef",
  espressoFoam: "#c49a6c",
  pumpkinCream: "#f0c58f",
} as const;
export const TOPPING_COLOR = {
  cinnamon: "#8a4b20",
  nutmeg: "#6b3e1f",
  cocoaDust: "#3f2112",
  caramelDrizzle: "#b8641c",
  whippedCream: "#fffdf8",
  bobaPearls: "#2b1510",
  chocolateChips: "#3a1d10",
  mapleDrizzle: "#9c5a12",
} as const;

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Weighted average of colours. */
export function mix(parts: { color: string; weight: number }[]): string {
  const total = parts.reduce((a, p) => a + p.weight, 0);
  if (total <= 0) return "transparent";
  const rgb = [0, 0, 0];
  for (const p of parts) {
    const c = hexToRgb(p.color);
    for (let i = 0; i < 3; i++) rgb[i]! += c[i]! * (p.weight / total);
  }
  return `rgb(${rgb.map((v) => Math.round(v)).join(" ")})`;
}

// Cup geometry (viewBox 0 0 200 240), shared with the builder's live cup.
export const TOP_Y = 46;
export const BOTTOM_Y = 212;
export const LIQUID_H = BOTTOM_Y - TOP_Y; // 480 ml fills this
export const TOP_HALF = 70;
export const BOTTOM_HALF = 54;
export const CX = 100;
export const VIEW_W = 200;
export const VIEW_H = 240;

export function cupPath(): string {
  const r = 10;
  return [
    `M ${CX - TOP_HALF} ${TOP_Y - 14}`,
    `L ${CX + TOP_HALF} ${TOP_Y - 14}`,
    `L ${CX + BOTTOM_HALF} ${BOTTOM_Y - r}`,
    `Q ${CX + BOTTOM_HALF - 1} ${BOTTOM_Y} ${CX + BOTTOM_HALF - r} ${BOTTOM_Y}`,
    `L ${CX - BOTTOM_HALF + r} ${BOTTOM_Y}`,
    `Q ${CX - BOTTOM_HALF + 1} ${BOTTOM_Y} ${CX - BOTTOM_HALF} ${BOTTOM_Y - r}`,
    "Z",
  ].join(" ");
}

export function halfWidthAt(y: number): number {
  const t = (y - (TOP_Y - 14)) / (BOTTOM_Y - (TOP_Y - 14));
  return TOP_HALF + (BOTTOM_HALF - TOP_HALF) * t;
}

/** Where each layer sits for a recipe (also used to place the live cup's effects). */
export function cupLayout(recipe: Recipe | null) {
  const preset = recipe ? getPreset(recipe.baseId) : undefined;
  const ml = (n: number) => (n / CUP_CAPACITY_ML) * LIQUID_H;
  const baseMl = recipe ? recipe.waterMl + recipe.concentrateMl : 0;
  const dairyMl = recipe ? DAIRY_KEYS.reduce((a, k) => a + recipe.dairy[k], 0) : 0;
  const syrupMl = recipe ? SYRUP_KEYS.reduce((a, k) => a + recipe.syrups[k], 0) : 0;

  const baseColor =
    recipe && preset
      ? mix([
          { color: CONCENTRATE_COLOR[preset.concentrate], weight: recipe.concentrateMl * 12 },
          { color: WATER_COLOR, weight: recipe.waterMl },
        ])
      : "transparent";
  const dairyColor = recipe
    ? mix(DAIRY_KEYS.map((k) => ({ color: DAIRY_COLOR[k], weight: recipe.dairy[k] })))
    : "transparent";
  const syrupColor = recipe
    ? mix(SYRUP_KEYS.map((k) => ({ color: SYRUP_COLOR[k], weight: recipe.syrups[k] })))
    : "transparent";

  // Stack liquid layers from the bottom.
  const baseTop = BOTTOM_Y - ml(baseMl);
  const dairyTop = baseTop - ml(dairyMl);
  const syrupTop = dairyTop - ml(Math.max(syrupMl, syrupMl > 0 ? 12 : 0));
  const liquidTop = Math.min(baseTop, dairyTop, syrupTop);

  const foams = recipe ? recipe.foams : null;
  const foamG = foams ? foams.coldFoam + foams.espressoFoam + foams.pumpkinCream : 0;
  const foamColor = foams
    ? mix([
        { color: FOAM_COLOR.coldFoam, weight: foams.coldFoam },
        { color: FOAM_COLOR.espressoFoam, weight: foams.espressoFoam },
        { color: FOAM_COLOR.pumpkinCream, weight: foams.pumpkinCream },
      ])
    : "transparent";
  const foamH = foamG > 0 ? 6 + (foamG / 120) * 22 : 0;
  const foamTop = liquidTop - foamH;
  const t = recipe?.toppings;
  const surface = foamG > 0 ? foamTop : liquidTop;
  const hw = halfWidthAt(Math.max(surface, TOP_Y - 14)) - 6;
  return {
    ml,
    baseMl,
    dairyMl,
    syrupMl,
    baseColor,
    dairyColor,
    syrupColor,
    baseTop,
    dairyTop,
    syrupTop,
    liquidTop,
    foams,
    foamG,
    foamColor,
    foamH,
    foamTop,
    t,
    surface,
    hw,
  };
}

type Props = {
  recipe: Recipe | null;
  size?: number;
  goldRim?: boolean;
  /** Re-plays the pour/drop animation when amounts change (CSS only). */
  animate?: boolean;
  title?: string;
  className?: string;
  idPrefix?: string;
};

export function CupIllustration({
  recipe,
  size = 220,
  goldRim = false,
  animate = true,
  title = "Your drink",
  className,
  idPrefix = "cup",
}: Props) {
  const preset = recipe ? getPreset(recipe.baseId) : undefined;
  const iced = preset?.iced ?? false;
  const clipId = `${idPrefix}-clip`;
  const glassId = `${idPrefix}-glass`;

  const {
    baseMl,
    dairyMl,
    syrupMl,
    baseColor,
    dairyColor,
    syrupColor,
    baseTop,
    dairyTop,
    syrupTop,
    liquidTop,
    foamG,
    foamColor,
    foamH,
    foamTop,
    t,
    surface,
    hw,
  } = cupLayout(recipe);

  const anim = (name = "cm-pour"): { style?: CSSProperties } =>
    animate
      ? {
          style: {
            animation: `${name} 420ms cubic-bezier(.2,.8,.2,1)`,
            transformOrigin: "50% 100%",
            transformBox: "fill-box",
          },
        }
      : {};

  const sprinkles: { x: number; y: number; color: string }[] = [];
  if (t) {
    const add = (count: number, color: string, seed: number) => {
      for (let i = 0; i < count * 5; i++) {
        const u = ((i * 37 + seed * 101) % 97) / 97;
        const v = ((i * 53 + seed * 59) % 89) / 89;
        sprinkles.push({ x: CX - hw + u * hw * 2, y: surface - 2 + v * 5, color });
      }
    };
    add(t.cinnamon, TOPPING_COLOR.cinnamon, 1);
    add(t.nutmeg, TOPPING_COLOR.nutmeg, 2);
    add(t.cocoaDust, TOPPING_COLOR.cocoaDust, 3);
  }

  const whippedH = t && t.whippedCream > 0 ? 10 + (t.whippedCream / 60) * 26 : 0;
  const rimColor = goldRim ? "#d4a017" : iced ? "rgb(255 255 255 / 0.85)" : "#f3ece2";

  return (
    <svg
      viewBox="0 0 200 240"
      width={size}
      height={(size * 240) / 200}
      role="img"
      aria-label={title}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <clipPath id={clipId}>
          <path d={cupPath()} />
        </clipPath>
        <linearGradient id={glassId} x1="0" x2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity={iced ? 0.35 : 0} />
          <stop offset="0.25" stopColor="#ffffff" stopOpacity={iced ? 0.08 : 0} />
          <stop offset="0.8" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="#ffffff" stopOpacity={iced ? 0.25 : 0} />
        </linearGradient>
      </defs>

      {/* Shadow */}
      <ellipse cx={CX} cy={BOTTOM_Y + 12} rx={70} ry={8} fill="#000" opacity="0.12" />

      {/* Mug handle for hot drinks */}
      {!iced ? (
        <path
          d={`M ${CX + 64} 80 C ${CX + 104} 80, ${CX + 104} 160, ${CX + 58} 160`}
          fill="none"
          stroke="#f3ece2"
          strokeWidth="14"
          strokeLinecap="round"
        />
      ) : null}

      {/* Cup body */}
      <path d={cupPath()} fill={iced ? "rgb(255 255 255 / 0.18)" : "#fbf8f3"} />

      <g clipPath={`url(#${clipId})`}>
        {baseMl > 0 ? (
          <rect
            key={`b${baseMl}`}
            {...anim()}
            x="0"
            y={baseTop}
            width="200"
            height={BOTTOM_Y - baseTop}
            fill={baseColor}
          />
        ) : null}
        {dairyMl > 0 ? (
          <rect
            key={`d${dairyMl}`}
            {...anim()}
            x="0"
            y={dairyTop}
            width="200"
            height={baseTop - dairyTop}
            fill={dairyColor}
          />
        ) : null}
        {syrupMl > 0 ? (
          <rect
            key={`s${syrupMl}`}
            {...anim()}
            x="0"
            y={syrupTop}
            width="200"
            height={dairyTop - syrupTop}
            fill={syrupColor}
            opacity="0.85"
          />
        ) : null}
        {/* Boba at the bottom */}
        {t && t.bobaPearls > 0
          ? Array.from({ length: Math.min(18, Math.ceil(t.bobaPearls / 6)) }, (_, i) => (
              <circle
                key={`bo${i}-${t.bobaPearls}`}
                {...anim("cm-drop")}
                cx={CX - 44 + ((i * 17) % 88)}
                cy={BOTTOM_Y - 8 - Math.floor(i / 6) * 11}
                r="5.5"
                fill={TOPPING_COLOR.bobaPearls}
              />
            ))
          : null}
        {/* Ice cubes */}
        {iced && baseMl + dairyMl > 0
          ? [0, 1, 2].map((i) => (
              <rect
                key={`ice${i}`}
                x={CX - 40 + i * 26}
                y={Math.max(liquidTop - 6, TOP_Y) + 10 + (i % 2) * 16}
                width="24"
                height="22"
                rx="5"
                fill="#ffffff"
                opacity="0.38"
                transform={`rotate(${i * 12 - 10} ${CX - 28 + i * 26} ${liquidTop + 20})`}
              />
            ))
          : null}
        {/* Foam cap */}
        {foamG > 0 ? (
          <rect
            key={`f${foamG}`}
            {...anim("cm-drop")}
            x="0"
            y={foamTop}
            width="200"
            height={foamH + 2}
            fill={foamColor}
          />
        ) : null}
        {/* Powders */}
        {sprinkles.map((s, i) => (
          <circle key={`sp${i}`} cx={s.x} cy={s.y} r="1.4" fill={s.color} />
        ))}
        {/* Glass shine */}
        <rect x="0" y="0" width="200" height="240" fill={`url(#${glassId})`} />
      </g>

      {/* Whipped cream dome above the surface */}
      {whippedH > 0 ? (
        <path
          key={`w${t!.whippedCream}`}
          {...anim("cm-drop")}
          d={`M ${CX - hw} ${surface} C ${CX - hw} ${surface - whippedH}, ${CX - 10} ${surface - whippedH * 1.5}, ${CX} ${surface - whippedH * 1.3} C ${CX + 10} ${surface - whippedH * 1.5}, ${CX + hw} ${surface - whippedH}, ${CX + hw} ${surface} Z`}
          fill={TOPPING_COLOR.whippedCream}
          stroke="#efe6d8"
          strokeWidth="1"
        />
      ) : null}
      {/* Drizzles */}
      {t && (t.caramelDrizzle > 0 || t.mapleDrizzle > 0) ? (
        <path
          key={`dz${t.caramelDrizzle}-${t.mapleDrizzle}`}
          {...anim("cm-drop")}
          d={`M ${CX - hw + 6} ${surface - whippedH * 0.6} l 14 -6 l 14 8 l 14 -8 l 14 8 l 14 -8 l 14 8 l 14 -6`}
          fill="none"
          stroke={
            t.caramelDrizzle >= t.mapleDrizzle
              ? TOPPING_COLOR.caramelDrizzle
              : TOPPING_COLOR.mapleDrizzle
          }
          strokeWidth={2 + Math.max(t.caramelDrizzle, t.mapleDrizzle) / 10}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : null}
      {/* Chocolate chips */}
      {t && t.chocolateChips > 0
        ? Array.from({ length: Math.min(10, Math.ceil(t.chocolateChips / 3)) }, (_, i) => (
            <rect
              key={`ch${i}`}
              x={CX - 36 + ((i * 23) % 72)}
              y={surface - whippedH * 0.8 - 4 - (i % 3) * 3}
              width="5"
              height="5"
              rx="1"
              fill={TOPPING_COLOR.chocolateChips}
              transform={`rotate(${i * 30} ${CX - 33 + ((i * 23) % 72)} ${surface - whippedH * 0.8})`}
            />
          ))
        : null}

      {/* Rim and outline */}
      <path
        d={cupPath()}
        fill="none"
        stroke={iced ? "rgb(255 255 255 / 0.6)" : "#cdb8a1"}
        strokeWidth="2.5"
      />
      <line
        x1={CX - TOP_HALF}
        y1={TOP_Y - 14}
        x2={CX + TOP_HALF}
        y2={TOP_Y - 14}
        stroke={rimColor}
        strokeWidth={goldRim ? 6 : 4}
        strokeLinecap="round"
      />
      {!recipe ? (
        <text
          x={CX}
          y={130}
          textAnchor="middle"
          fontSize="12"
          fill="#a08c7d"
          fontFamily="system-ui, sans-serif"
        >
          Pick a base
        </text>
      ) : null}
    </svg>
  );
}
