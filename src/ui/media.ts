import { useEffect, useState } from "react";

export function useMedia(query: string): boolean {
  const [matches, setMatches] = useState(() => (typeof window !== "undefined" ? window.matchMedia(query).matches : false));
  useEffect(() => {
    const media = window.matchMedia(query);
    const onChange = () => setMatches(media.matches);
    onChange();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}

export function usePortrait(): boolean {
  return useMedia("(orientation: portrait), (max-width: 800px)");
}

export function useDark(): boolean {
  return useMedia("(prefers-color-scheme: dark)");
}

export function useNow(interval = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), interval);
    return () => window.clearInterval(id);
  }, [interval]);
  return now;
}

export function formatRemaining(iso: string, now: number): { hours: number; minutes: number; seconds: number; hourAngle: number; minuteAngle: number; local: string } {
  const target = Date.parse(iso);
  const ms = Number.isFinite(target) ? Math.max(0, target - now) : 0;
  const hours = Math.floor(ms / 3_600_000);
  const minutes = Math.floor((ms % 3_600_000) / 60_000);
  const seconds = Math.floor((ms % 60_000) / 1000);
  const local = Number.isFinite(target)
    ? new Date(target).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", timeZoneName: "short" })
    : "";
  return {
    hours,
    minutes,
    seconds,
    hourAngle: ((ms / 3_600_000) % 12) * 30,
    minuteAngle: ((ms / 60_000) % 60) * 6,
    local,
  };
}
