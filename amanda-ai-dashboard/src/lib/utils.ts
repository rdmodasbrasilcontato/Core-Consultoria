import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { ClientTemperature, Emotion } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return num.toString();
}

export function formatCurrency(value: number, currency = "BRL"): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(value);
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(date));
}

export function formatDateTime(date: string | Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

export function timeAgo(date: string | Date): string {
  const now = new Date();
  const past = new Date(date);
  const diffMs = now.getTime() - past.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "agora";
  if (diffMins < 60) return `${diffMins}min atrás`;
  if (diffHours < 24) return `${diffHours}h atrás`;
  if (diffDays < 7) return `${diffDays}d atrás`;
  return formatDate(date);
}

export function getTemperatureColor(temp: ClientTemperature): string {
  const colors: Record<ClientTemperature, string> = {
    cold: "#4D9EFF",
    cool: "#6B5EFF",
    warm: "#FFB800",
    hot: "#FF6B35",
    fire: "#FF1F6D",
  };
  return colors[temp];
}

export function getTemperatureLabel(temp: ClientTemperature): string {
  const labels: Record<ClientTemperature, string> = {
    cold: "Frio",
    cool: "Levemente Interessado",
    warm: "Morno",
    hot: "Quente",
    fire: "Extremamente Quente",
  };
  return labels[temp];
}

export function getTemperatureFromScore(score: number): ClientTemperature {
  if (score < 80) return "cold";
  if (score < 200) return "cool";
  if (score < 350) return "warm";
  if (score < 500) return "hot";
  return "fire";
}

export function getEmotionEmoji(emotion: Emotion): string {
  const emojis: Record<Emotion, string> = {
    happy: "😊",
    sad: "😢",
    neutral: "😐",
    excited: "🤩",
    frustrated: "😤",
    curious: "🤔",
    interested: "😍",
  };
  return emojis[emotion];
}

export function getEmotionColor(emotion: Emotion): string {
  const colors: Record<Emotion, string> = {
    happy: "#00E5A0",
    sad: "#4D9EFF",
    neutral: "#888888",
    excited: "#FFB800",
    frustrated: "#FF4444",
    curious: "#A855F7",
    interested: "#FF1F6D",
  };
  return colors[emotion];
}

export function getScoreDecay(daysSinceInteraction: number): number {
  if (daysSinceInteraction >= 30) return -250;
  if (daysSinceInteraction >= 15) return -120;
  if (daysSinceInteraction >= 7) return -60;
  if (daysSinceInteraction >= 3) return -30;
  if (daysSinceInteraction >= 1) return -10;
  return 0;
}

export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength) + "...";
}

export function generateInitials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
}

export function getAvatarUrl(name: string): string {
  const initials = generateInitials(name);
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(initials)}&background=FF1F6D&color=fff&bold=true&size=128`;
}

export function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  return function (...args: Parameters<T>) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

export const LEAD_SCORE_THRESHOLDS = {
  cold: { min: 0, max: 79 },
  cool: { min: 80, max: 199 },
  warm: { min: 200, max: 349 },
  hot: { min: 350, max: 499 },
  fire: { min: 500, max: 9999 },
};
