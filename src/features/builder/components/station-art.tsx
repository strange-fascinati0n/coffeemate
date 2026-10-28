// Inline SVG equipment for the Barista Table, tinted with cup colours.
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

type Vessel = "pitcher" | "bottle" | "shaker" | "squeeze" | "jar" | "can";

function vesselFor(item: StationItem): Vessel {
  if (item.group === "dairy" || item.group === "foam") return "pitcher";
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

/** Shelf equipment: pitcher, syrup bottle, shaker, squeeze bottle, jar or can. */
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
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      aria-hidden
      className="text-foreground/70"
      style={
        tilted ? { transform: "rotate(-38deg)", transition: "transform 160ms ease-out" } : undefined
      }
    >
      {v === "pitcher" ? (
        <>
          <path
            d="M12 12h22l-2 28a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4z"
            fill="var(--card-solid)"
            stroke={OUTLINE}
            strokeWidth="1.6"
          />
          <path d="M13.2 24h20.6l-1.3 16a3 3 0 0 1-3 3H17.5a3 3 0 0 1-3-3z" fill={color} />
          <path d="M34 16c6 0 6 14 0 14" fill="none" stroke={OUTLINE} strokeWidth="1.8" />
          <path d="M12 12l-4-2" stroke={OUTLINE} strokeWidth="1.8" strokeLinecap="round" />
        </>
      ) : v === "bottle" ? (
        <>
          <rect x="20" y="4" width="8" height="6" rx="1.5" fill={OUTLINE} />
          <path
            d="M19 10h10v4l3 5v22a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3V19l3-5z"
            fill="var(--card-solid)"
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
          <path d="M14 8h20v6H14z" fill="var(--card-solid)" stroke={OUTLINE} strokeWidth="1.6" />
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
            fill="var(--card-solid)"
            stroke={OUTLINE}
            strokeWidth="1.4"
          />
        </>
      ) : v === "can" ? (
        <>
          <path d="M22 4h4v6h-4z" fill={OUTLINE} />
          <path d="M18 10h12l2 4H16z" fill="var(--card-solid)" stroke={OUTLINE} strokeWidth="1.4" />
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
            fill="var(--card-solid)"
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
    </svg>
  );
}

/** Pantry containers: bean bag, tea box, matcha tin or jar. */
export function PantryArt({ item, size = 40 }: { item: PantryItem; size?: number }) {
  const color = CONCENTRATE_COLOR[item.kind as ConcentrateKind];
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden className="text-foreground/70">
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
            fill="var(--card-solid)"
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
          <rect x="13" y="22" width="22" height="9" fill="var(--card-solid)" opacity=".85" />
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
    </svg>
  );
}
