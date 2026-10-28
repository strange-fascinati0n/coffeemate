// Maps a creation icon key to its lucide icon.
import {
  Candy,
  Coffee,
  Cookie,
  Flame,
  Heart,
  Leaf,
  Moon,
  Snowflake,
  Sparkles,
  Star,
  Sun,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { CreationIcon } from "../service";

export const ICONS: Record<CreationIcon, LucideIcon> = {
  coffee: Coffee,
  leaf: Leaf,
  flame: Flame,
  snowflake: Snowflake,
  heart: Heart,
  star: Star,
  zap: Zap,
  moon: Moon,
  sun: Sun,
  cookie: Cookie,
  candy: Candy,
  sparkles: Sparkles,
};

export function CreationIconView({ iconKey, className }: { iconKey: string; className?: string }) {
  const Icon = ICONS[iconKey as CreationIcon] ?? Coffee;
  return <Icon className={className} aria-hidden />;
}
