// Inline SVG equipment for the Barista Table, tinted with cup colours.
import { Cloud, Droplet, Milk, Sparkles, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  CONCENTRATE_COLOR,
  DAIRY_COLOR,
  FOAM_COLOR,
  SYRUP_COLOR,
  TOPPING_COLOR,
  WATER_COLOR,
} from "@/components/cup-illustration";
import type { ConcentrateKind, Preset } from "../catalog";
import type { PantryItem, StationItem } from "../station";

export function itemColor(item: StationItem, preset?: Preset): string {
  switch (item.group) {
    case "water":
      return WATER_COLOR;
    case "concentrate":
      return preset ? CONCENTRATE_COLOR[preset.concentrate] : "#3b1f14";
    case "dairy":
      return DAIRY_COLOR[item.key];
    case "syrup":
      return SYRUP_COLOR[item.key];
    case "foam":
      return FOAM_COLOR[item.key];
    case "topping":
      return TOPPING_COLOR[item.key];
  }
}

/** One mark per shelf category, on the item and on its category button. */
export const CATEGORY_ICON: Record<"dairy" | "syrup" | "foam" | "topping", LucideIcon> = {
  dairy: Milk,
  syrup: Droplet,
  foam: Cloud,
  topping: Sparkles,
};

type Vessel = "pitcher" | "frother" | "bottle" | "shaker" | "squeeze" | "jar" | "can";

function vesselFor(item: StationItem): Vessel {
  if (item.group === "dairy") return "pitcher";
  if (item.group === "foam") return "frother";
  if (item.group === "syrup") return "bottle";
  if (item.group === "topping") {
    if (item.key === "cinnamon" || item.key === "nutmeg" || item.key === "cocoaDust")
      return "shaker";
    if (item.key === "caramelDrizzle" || item.key === "mapleDrizzle") return "squeeze";
    if (item.key === "whippedCream") return "can";
    return "jar";
  }
  return "pitcher";
}

const OUTLINE = "currentColor";
const PAPER = "var(--card-solid)";

// ---- Ingredient emblems (drawn around 0,0 in a 16 × 16 box) -----------------------

function leaf(fill: string, vein: string, transform?: string) {
  return (
    <g transform={transform}>
      <path d="M-6 6C-6-2 0-7 7-7 7 0 2 6-6 6Z" fill={fill} />
      <path d="M-5 5 4-4" stroke={vein} strokeWidth="0.9" strokeLinecap="round" />
    </g>
  );
}

function bean(fill = "#5a3420") {
  return (
    <g transform="rotate(30)">
      <ellipse rx="4.6" ry="6.6" fill={fill} />
      <path d="M-.6-5.4C2-2-2 2 .6 5.4" fill="none" stroke="#c9a27a" strokeWidth="1" />
    </g>
  );
}

function pumpkin() {
  return (
    <g transform="translate(0 1)">
      <ellipse cx="-3" rx="3.6" ry="4.6" fill="#ea8a2c" />
      <ellipse cx="3" rx="3.6" ry="4.6" fill="#ea8a2c" />
      <ellipse rx="3" ry="4.8" fill="#d96f12" />
      <path d="M0-4.6c0-1.6.6-2.4 1.8-2.8" stroke="#4d7c2a" strokeWidth="1.6" fill="none" />
    </g>
  );
}

function drop(fill: string) {
  return <path d="M0-7C4-2 5 1 5 3A5 5 0 0 1-5 3C-5 1-4-2 0-7Z" fill={fill} />;
}

function star(points: number, outer: number, inner: number): string {
  return Array.from({ length: points * 2 }, (_, i) => {
    const r = i % 2 ? inner : outer;
    const a = (Math.PI * i) / points - Math.PI / 2;
    return `${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`;
  }).join(" ");
}

function itemEmblem(item: StationItem): ReactNode {
  switch (item.group) {
    case "water":
      return drop("#7cc4ef");
    case "concentrate":
      return bean();
    case "dairy":
      switch (item.key) {
        case "whole": // a cow-print milk carton
          return (
            <g>
              <path d="M-5-2 0-7 5-2Z" fill="#fff" stroke="#1c100b" strokeWidth=".8" />
              <rect
                x="-5"
                y="-2"
                width="10"
                height="9"
                fill="#fff"
                stroke="#1c100b"
                strokeWidth=".8"
              />
              <ellipse cx="-2" cy="1.5" rx="1.8" ry="1.3" fill="#1c100b" />
              <ellipse cx="2.4" cy="4.4" rx="1.5" ry="1.1" fill="#1c100b" />
              <rect x="-1" y="-6.6" width="2" height="1.4" fill="#3b82c4" />
            </g>
          );
        case "oat":
          return (
            <g>
              <path d="M0 8V-7" stroke="#8a6a2f" strokeWidth="1" />
              {[-4.5, -0.5, 3.5].map((y) => (
                <g key={y}>
                  <ellipse
                    cx="-2.3"
                    cy={y}
                    rx="1.6"
                    ry="2.8"
                    transform={`rotate(-28 -2.3 ${y})`}
                    fill="#d9b871"
                  />
                  <ellipse
                    cx="2.3"
                    cy={y}
                    rx="1.6"
                    ry="2.8"
                    transform={`rotate(28 2.3 ${y})`}
                    fill="#d9b871"
                  />
                </g>
              ))}
            </g>
          );
        case "almond":
          return (
            <g transform="rotate(-20)">
              <path d="M0-7.5C5.5-3 5 4 0 7 -5 4-5.5-3 0-7.5Z" fill="#b9773f" />
              <path d="M0-5V5M-2-2.5l1 .8M2 0l-1 .8" stroke="#8a5226" strokeWidth=".9" />
            </g>
          );
        case "soy":
          return (
            <g transform="rotate(-25)">
              <rect x="-7.5" y="-3.2" width="15" height="6.4" rx="3.2" fill="#7fa64c" />
              {[-4, 0, 4].map((x) => (
                <circle key={x} cx={x} r="1.9" fill="#c9dd8f" />
              ))}
            </g>
          );
        case "condensed": // a sweet little tin with a drip
          return (
            <g>
              <rect
                x="-5.5"
                y="-4"
                width="11"
                height="10"
                rx="1.6"
                fill="#e8dcc2"
                stroke="#8a6a2f"
                strokeWidth=".8"
              />
              <rect x="-5.5" y="-1" width="11" height="3.4" fill="#3b6ea5" />
              <path
                d="M2-4c0 2 1.6 2 1.6 3.4"
                stroke="#fff8ee"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </g>
          );
        case "coconut":
          return (
            <g transform="translate(0 1.5)">
              <path d="M-7.2-1A7.2 7.2 0 0 0 7.2-1Z" fill="#6b4226" />
              <path d="M-5.4-1A5.4 5.4 0 0 0 5.4-1Z" fill="#fff8ee" />
              <path d="M-8-1H8" stroke="#6b4226" strokeWidth="1.2" />
            </g>
          );
      }
      return null;
    case "syrup":
      switch (item.key) {
        case "vanilla":
          return (
            <g>
              <path
                d="M-6 7C-2 1 2-1 6-6"
                stroke="#3b2416"
                strokeWidth="2"
                strokeLinecap="round"
                fill="none"
              />
              <g transform="translate(-2 -2.5)">
                {[0, 72, 144, 216, 288].map((a) => (
                  <ellipse
                    key={a}
                    cy="-2.4"
                    rx="1.4"
                    ry="2.4"
                    transform={`rotate(${a})`}
                    fill="#f4dfa0"
                  />
                ))}
                <circle r="1.2" fill="#d9a521" />
              </g>
            </g>
          );
        case "hazelnut":
          return (
            <g>
              <circle cy="1.8" r="5.4" fill="#a0622d" />
              <path d="M-5.6-.6Q0-8 5.6-.6Z" fill="#6b3d1a" />
              <path d="M0-4.6V-7" stroke="#6b3d1a" strokeWidth="1.2" strokeLinecap="round" />
            </g>
          );
        case "caramel":
          return (
            <g transform="rotate(12)">
              <rect x="-5.2" y="-5.2" width="10.4" height="10.4" rx="2" fill="#c47a2c" />
              <path d="M-3-3h3" stroke="#f0c48a" strokeWidth="1.2" strokeLinecap="round" />
            </g>
          );
        case "pumpkinSpice":
          return pumpkin();
        case "brownSugar":
          return (
            <g>
              <rect x="-7" y="-.5" width="7.5" height="7.5" rx="1" fill="#a8692f" />
              <rect x="-.5" y="-5.5" width="7.5" height="7.5" rx="1" fill="#c48a4c" />
            </g>
          );
      }
      return null;
    case "foam":
      switch (item.key) {
        case "coldFoam":
          return (
            <g>
              <path
                d="M-6.5 4h12a3.2 3.2 0 0 0 0-6.4 4.4 4.4 0 0 0-8.4-1.2A3.8 3.8 0 0 0-6.5 4Z"
                fill="#e6f0fa"
                stroke="#7aa7d4"
                strokeWidth=".9"
              />
              <path
                d="M0 5.5v3M-1.3 6.2l2.6 1.6M1.3 6.2-1.3 7.8"
                stroke="#7aa7d4"
                strokeWidth=".8"
              />
            </g>
          );
        case "espressoFoam":
          return bean("#6b3d1a");
        case "pumpkinCream":
          return pumpkin();
      }
      return null;
    case "topping":
      switch (item.key) {
        case "cinnamon":
          return (
            <g transform="rotate(-30)">
              {[-2.4, 2.4].map((y) => (
                <g key={y}>
                  <rect x="-6.5" y={y - 2} width="13" height="4" rx="2" fill="#8b4a24" />
                  <circle cx="6" cy={y} r="1.6" fill="#c07a48" />
                </g>
              ))}
            </g>
          );
        case "nutmeg":
          return (
            <g>
              <ellipse rx="5" ry="6.4" fill="#7a4b2a" />
              <path
                d="M-3-3c2 1 4 1 6 0M-3.6 1c2.4 1 4.8 1 7.2 0"
                stroke="#b07d55"
                strokeWidth=".9"
                fill="none"
              />
            </g>
          );
        case "cocoaDust":
          return (
            <g transform="rotate(20)">
              <ellipse rx="4.6" ry="7" fill="#7b3f20" />
              <path d="M-2-6v12M2-6v12" stroke="#a35a32" strokeWidth=".9" />
            </g>
          );
        case "caramelDrizzle":
          return drop("#c47a2c");
        case "whippedCream":
          return (
            <path
              d="M-6 5h12Q7 1 2.5 0 4.5-3.5 0-7-4.5-3.5-2.5 0-7 1-6 5Z"
              fill="#fffaf0"
              stroke="#c9b79a"
              strokeWidth=".9"
            />
          );
        case "bobaPearls":
          return (
            <g fill="#2a1810">
              <circle cx="-3" cy="2.4" r="2.8" />
              <circle cx="3" cy="2.4" r="2.8" />
              <circle cy="-2.8" r="2.8" />
              <circle cx="-.8" cy="-3.6" r=".7" fill="#fff" opacity=".6" />
            </g>
          );
        case "chocolateChips":
          return (
            <g fill="#3b1f14">
              {[
                [-3.5, 2],
                [3.5, 2.5],
                [0, -3],
              ].map(([x, y]) => (
                <path
                  key={x}
                  d="M0-3C2 0 3 2 0 2-3 2-2 0 0-3Z"
                  transform={`translate(${x} ${y}) scale(1.2)`}
                />
              ))}
            </g>
          );
        case "mapleDrizzle":
          return (
            <path
              d="M0-7 1.5-3.5 4-5 3.5-1.5 7-2 5 1 6.5 2.5H1V7H-1V2.5H-6.5L-5 1-7-2l3.5.5L-4-5l2.5 1.5Z"
              fill="#c2410c"
            />
          );
      }
      return null;
  }
}

function pantryEmblem(kind: ConcentrateKind): ReactNode {
  switch (kind) {
    case "espresso":
      return bean();
    case "decafEspresso":
      return (
        <g>
          <g transform="translate(-1.5 1)">{bean("#7a5236")}</g>
          <path
            d="M3-7h3.6L3-3.4h3.6"
            stroke="#3b6ea5"
            strokeWidth="1.2"
            fill="none"
            strokeLinejoin="round"
          />
        </g>
      );
    case "brew":
      return (
        <g>
          <path d="M-7 5Q0-6 7 5Z" fill="#3b1f14" />
          {[
            [-2, 1],
            [1.5, -0.5],
            [3, 3],
            [-4, 3.5],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r=".7" fill="#c9a27a" />
          ))}
        </g>
      );
    case "blackTea":
      return leaf("#6b3f1f", "#c9a27a");
    case "greenTea":
      return leaf("#5b8c3a", "#c9dd8f");
    case "chai":
      return (
        <g>
          <polygon points={star(8, 7, 2.6)} fill="#8b4a24" />
          <circle r="1.6" fill="#d9a066" />
        </g>
      );
    case "herbal":
      return (
        <g>
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse
              key={a}
              cy="-3.4"
              rx="2.4"
              ry="3.4"
              transform={`rotate(${a})`}
              fill="#d9779b"
            />
          ))}
          <circle r="1.8" fill="#f4c542" />
        </g>
      );
    case "matcha":
      return (
        <g>
          {leaf("#6fa33a", "#d6eab0", "translate(-1.5 1) rotate(-15) scale(.85)")}
          {leaf("#4d7c2a", "#c9dd8f", "translate(2.5 -1.5) rotate(40) scale(.7)")}
        </g>
      );
    case "chocolate":
      return (
        <g>
          <rect x="-6" y="-6" width="12" height="12" rx="1.4" fill="#4a2616" />
          <path d="M0-6v12M-6 0h12" stroke="#7a4b2a" strokeWidth="1" />
        </g>
      );
  }
}

/** Ingredient badge on the bottom-right corner. */
function Badge({ children }: { children: ReactNode }) {
  return (
    <g transform="translate(35 35)">
      {/* A cream sticker in both themes, so dark emblems stay visible. */}
      <circle r="13" fill="#fbf4ea" stroke={OUTLINE} strokeWidth="1.2" />
      <g transform="scale(1.3)">{children}</g>
    </g>
  );
}

/** Category mark on the top-left corner (milk, syrup, foam or topping). */
function CategoryMark({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <g>
      <circle cx="8" cy="8" r="7.5" fill="var(--primary)" />
      <Icon
        x={3}
        y={3}
        width={10}
        height={10}
        color="var(--primary-foreground)"
        strokeWidth={2.4}
      />
    </g>
  );
}

/** Shelf equipment: pitcher, frother, bottle, shaker, squeeze bottle, jar or can. */
export function ItemArt({
  item,
  size = 44,
  tilted = false,
}: {
  item: StationItem;
  size?: number;
  tilted?: boolean;
}) {
  const color = itemColor(item);
  const v = vesselFor(item);
  const mark =
    item.group in CATEGORY_ICON ? CATEGORY_ICON[item.group as keyof typeof CATEGORY_ICON] : null;
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      aria-hidden
      className="overflow-visible text-foreground/70"
      style={
        tilted ? { transform: "rotate(-38deg)", transition: "transform 160ms ease-out" } : undefined
      }
    >
      <g transform="translate(-5 -2) scale(.95)">
        {v === "pitcher" || v === "frother" ? (
          <>
            <path
              d="M12 12h22l-2 28a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4z"
              fill={PAPER}
              stroke={OUTLINE}
              strokeWidth="1.6"
            />
            <path d="M13.2 24h20.6l-1.3 16a3 3 0 0 1-3 3H17.5a3 3 0 0 1-3-3z" fill={color} />
            {v === "frother" ? (
              // A foam cap of bubbles on top of the liquid.
              <g fill={color} stroke={OUTLINE} strokeWidth=".8">
                {[
                  [16.5, 21],
                  [21, 19.5],
                  [25.5, 20],
                  [30, 21],
                  [19, 23.5],
                  [27.5, 23.5],
                ].map(([x, y]) => (
                  <circle key={`${x}-${y}`} cx={x} cy={y} r="2.8" />
                ))}
              </g>
            ) : null}
            <path d="M34 16c6 0 6 14 0 14" fill="none" stroke={OUTLINE} strokeWidth="1.8" />
            <path d="M12 12l-4-2" stroke={OUTLINE} strokeWidth="1.8" strokeLinecap="round" />
          </>
        ) : v === "bottle" ? (
          <>
            <rect x="20" y="4" width="8" height="6" rx="1.5" fill={OUTLINE} />
            <path
              d="M19 10h10v4l3 5v22a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3V19l3-5z"
              fill={PAPER}
              stroke={OUTLINE}
              strokeWidth="1.6"
            />
            <rect x="17.5" y="22" width="13" height="19" rx="2" fill={color} />
          </>
        ) : v === "shaker" ? (
          <>
            <path
              d="M15 14h18v26a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4z"
              fill={color}
              stroke={OUTLINE}
              strokeWidth="1.6"
            />
            <path d="M14 8h20v6H14z" fill={PAPER} stroke={OUTLINE} strokeWidth="1.6" />
            {[18, 24, 30].map((x) => (
              <circle key={x} cx={x} cy={11} r="1.2" fill={OUTLINE} />
            ))}
          </>
        ) : v === "squeeze" ? (
          <>
            <path d="M22 2h4l1 8h-6z" fill={OUTLINE} />
            <path
              d="M16 12h16l1 28a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4z"
              fill={color}
              stroke={OUTLINE}
              strokeWidth="1.6"
            />
            <rect
              x="15"
              y="10"
              width="18"
              height="4"
              rx="1"
              fill={PAPER}
              stroke={OUTLINE}
              strokeWidth="1.4"
            />
          </>
        ) : v === "can" ? (
          <>
            <path d="M22 4h4v6h-4z" fill={OUTLINE} />
            <path d="M18 10h12l2 4H16z" fill={PAPER} stroke={OUTLINE} strokeWidth="1.4" />
            <rect
              x="15"
              y="14"
              width="18"
              height="30"
              rx="3"
              fill="#c2410c"
              stroke={OUTLINE}
              strokeWidth="1.6"
            />
            <rect x="15" y="22" width="18" height="10" fill={color} />
          </>
        ) : (
          <>
            <rect x="14" y="8" width="20" height="6" rx="2" fill={OUTLINE} />
            <path
              d="M13 14h22v26a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4z"
              fill={PAPER}
              stroke={OUTLINE}
              strokeWidth="1.6"
            />
            {[
              [19, 26],
              [27, 24],
              [22, 33],
              [30, 34],
              [18, 39],
              [26, 40],
            ].map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" fill={color} />
            ))}
          </>
        )}
      </g>
      {mark ? <CategoryMark icon={mark} /> : null}
      <Badge>{itemEmblem(item)}</Badge>
    </svg>
  );
}

/** Pantry containers: bean bag, tea box, matcha tin or jar, with an ingredient badge. */
export function PantryArt({ item, size = 40 }: { item: PantryItem; size?: number }) {
  const color = CONCENTRATE_COLOR[item.kind as ConcentrateKind];
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      aria-hidden
      className="overflow-visible text-foreground/70"
    >
      <g transform="translate(-5 -2) scale(.95)">
        {item.vessel === "bag" ? (
          <>
            <path
              d="M12 10l4-4h16l4 4-2 32a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3z"
              fill="#c9a27a"
              stroke={OUTLINE}
              strokeWidth="1.6"
            />
            <ellipse cx="24" cy="26" rx="6" ry="8" fill={color} />
            <path d="M24 19c-2 4-2 10 0 14" stroke="#c9a27a" strokeWidth="1.4" fill="none" />
          </>
        ) : item.vessel === "box" ? (
          <>
            <rect
              x="10"
              y="12"
              width="28"
              height="30"
              rx="3"
              fill={PAPER}
              stroke={OUTLINE}
              strokeWidth="1.6"
            />
            <rect x="10" y="12" width="28" height="9" rx="3" fill={color} />
            <path d="M24 26v8m-4-4h8" stroke={color} strokeWidth="2" strokeLinecap="round" />
          </>
        ) : item.vessel === "tin" ? (
          <>
            <rect x="13" y="8" width="22" height="6" rx="2" fill={OUTLINE} />
            <rect
              x="13"
              y="14"
              width="22"
              height="28"
              rx="3"
              fill={color}
              stroke={OUTLINE}
              strokeWidth="1.6"
            />
            <rect x="13" y="22" width="22" height="9" fill={PAPER} opacity=".85" />
          </>
        ) : (
          <>
            <rect x="15" y="8" width="18" height="6" rx="2" fill={OUTLINE} />
            <path
              d="M13 14h22v26a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4z"
              fill={color}
              stroke={OUTLINE}
              strokeWidth="1.6"
            />
          </>
        )}
      </g>
      <Badge>{pantryEmblem(item.kind as ConcentrateKind)}</Badge>
    </svg>
  );
}
