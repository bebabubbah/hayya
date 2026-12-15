import type { CSSProperties } from "react";
import {
  Camera, Castle, Coffee, Compass, Flag, Flame, Gem, Handshake, HeartHandshake, Home, Landmark, Moon, Mountain,
  Send, Shapes, Shell, ShoppingBasket, Sparkles, Sprout, Star, Store, Sunrise, Telescope, Ticket, TreePalm, Waves,
  Leaf, BookOpen, PawPrint, Feather,
  type LucideIcon,
} from "lucide-react";

const map: Record<string, LucideIcon> = {
  Camera, Castle, Coffee, Compass, Flag, Flame, Gem, Handshake, HeartHandshake, Home, Landmark, Moon, Mountain,
  Send, Shapes, Shell, ShoppingBasket, Sparkles, Sprout, Star, Store, Sunrise, Telescope, Ticket, TreePalm, Waves,
  Leaf, BookOpen, PawPrint, Feather,
};

export function Glyph({ name, className, strokeWidth, style }: { name: string; className?: string; strokeWidth?: number; style?: CSSProperties }) {
  const C = map[name] ?? Star;
  return <C className={className} strokeWidth={strokeWidth} style={style} aria-hidden="true" />;
}
