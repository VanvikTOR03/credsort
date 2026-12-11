"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, invalidate } from "@/lib/client/api";
import { Icon, Tile } from "./Icon";

export type Note = { id: string; kind: string; title: string; body: string; link: string | null; created_at: string; read_at: string | null };

/** Kinds that pop up as a banner: things that happen to a loan request (offers, unlock, payout), not routine import messages. */
const POPS = (k: string) => k.startsWith("offer") || k.startsWith("loan") || k === "access.requested";

const read = <T,>(key: string, fallback: T): T => { try { return JSON.parse(sessionStorage.getItem(key) ?? "null") ?? fallback; } catch { return fallback; } };
const ago = (iso: string) => { const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000); return s < 60 ? "now" : s < 3600 ? `${Math.floor(s / 60)} min ago` : `${Math.floor(s / 3600)} h ago`; };

/**
 * Phone-style banners at the top of every app screen. A new offer slides in as soon as it arrives and stays until it is opened or
 * dismissed, so an audience sees offers come in one by one wherever the demo is. Notifications that existed before this browser
 * session started do not pop up again. The stack survives page changes (session storage).
 */
export function NotificationStack({ org, items }: { org: string; items?: Note[] }) {
  const router = useRouter();
  const seenKey = `archia-notes-seen:${org}`, stackKey = `archia-notes-stack:${org}`;
  const [stack, setStack] = useState<Note[]>([]);
  const seen = useRef<Set<string> | null>(null);
  const [, tick] = useState(0);

  useEffect(() => { setStack(read<Note[]>(stackKey, [])); seen.current = null; }, [stackKey]);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 30000); return () => clearInterval(t); }, []); // keeps "2 min ago" current

  useEffect(() => {
    if (!items) return;
    const stored = read<string[] | null>(seenKey, null);
    const known = seen.current ?? new Set(stored ?? []);
    const fresh = stored === null && seen.current === null ? [] : items.filter((x) => !x.read_at && !known.has(x.id) && POPS(x.kind));
    items.forEach((x) => known.add(x.id));
    seen.current = known;
    sessionStorage.setItem(seenKey, JSON.stringify([...known].slice(-200)));
    if (fresh.length) {
      setStack((s) => { const next = [...fresh, ...s].slice(0, 6); sessionStorage.setItem(stackKey, JSON.stringify(next)); return next; });
      invalidate("marketplace"); // the open page shows the new offer right away
    }
  }, [items]); // eslint-disable-line react-hooks/exhaustive-deps

  function remove(n: Note) {
    setStack((s) => { const next = s.filter((x) => x.id !== n.id); sessionStorage.setItem(stackKey, JSON.stringify(next)); return next; });
    api("notification", `/v1/notifications/${n.id}/read`, { method: "POST" }).then(() => invalidate("notification")).catch(() => {});
  }

  if (!stack.length) return null;
  return (
    <div className="notes" role="region" aria-label="New notifications" aria-live="polite">
      {stack.length > 1 && <button type="button" className="notes-clear" onClick={() => stack.forEach(remove)}>Clear all</button>}
      {stack.map((n) => (
        <div key={n.id} className="note-banner">
          <button type="button" className="note-main" onClick={() => { remove(n); if (n.link) router.push(n.link); }}>
            <Tile name="check" tone="ok" size="sm" />
            <span className="note-text">
              <span className="note-top"><span className="note-title">{n.title}</span><span>{ago(n.created_at)}</span></span>
              <span className="note-body">{n.body}</span>
            </span>
          </button>
          <button type="button" className="note-x" aria-label="Dismiss" onClick={() => remove(n)}><Icon name="x" /></button>
        </div>
      ))}
    </div>
  );
}
