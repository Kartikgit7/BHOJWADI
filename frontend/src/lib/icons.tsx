import React from 'react';
import {
  Flame,
  Crown,
  Sun,
  Coffee,
  ChefHat,
  Leaf,
  Package,
  ShieldCheck,
  Truck,
  Sparkles,
  IndianRupee,
  Award,
  Star,
  Heart,
  ShoppingBag,
  Store,
  Box,
  Clock,
  CheckCircle2,
  MapPin,
  Phone,
  Mail,
  MessageCircle,
  Gift,
  Percent,
  Tag,
  Wheat,
  Sprout,
  Soup,
  Utensils,
  Zap,
  Globe,
  BadgeCheck,
  ThumbsUp,
  Layers,
  type LucideProps,
} from 'lucide-react';

export const ICON_MAP: Record<string, React.ComponentType<LucideProps>> = {
  Flame,
  Crown,
  Sun,
  Coffee,
  ChefHat,
  Leaf,
  Package,
  ShieldCheck,
  Truck,
  Sparkles,
  IndianRupee,
  Award,
  Star,
  Heart,
  ShoppingBag,
  Store,
  Box,
  Clock,
  CheckCircle2,
  MapPin,
  Phone,
  Mail,
  MessageCircle,
  Gift,
  Percent,
  Tag,
  Wheat,
  Sprout,
  Soup,
  Utensils,
  Zap,
  Globe,
  BadgeCheck,
  ThumbsUp,
  Layers,
};

export const ICON_NAMES = Object.keys(ICON_MAP);

export function DynamicIcon({
  name,
  className = 'w-5 h-5',
  strokeWidth = 1.9,
}: {
  name?: string;
  className?: string;
  strokeWidth?: number;
}) {
  const Icon = (name && ICON_MAP[name]) || Flame;
  return <Icon className={className} strokeWidth={strokeWidth} />;
}
