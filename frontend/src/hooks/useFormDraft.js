import { useState, useCallback } from "react";
import { supabase } from "../lib/supabase";
const prefix = "unimanage:draft:";
let owner = null;
function purge() {
  try { for (const key of Object.keys(sessionStorage)) if (key.startsWith(prefix)) sessionStorage.removeItem(key); } catch { /* storage unavailable */ }
}
supabase.auth.onAuthStateChange((event, session) => {
  const next = session?.user?.id ?? null;
  if (event === "SIGNED_OUT" || (owner && owner !== next)) purge();
  owner = next;
});
function keyFor(key) { return key === "signup-email" ? prefix + "public:" + key : owner ? prefix + owner + ":" + key : null; }
export function readDraft(key, fallback) {
  try { const k = keyFor(key); if (!k) return fallback; const raw = sessionStorage.getItem(k); if (!raw) return fallback; const entry = JSON.parse(raw); if (Date.now() - entry.time > 1800000) { sessionStorage.removeItem(k); return fallback; } return entry.value; } catch { return fallback; }
}
export function clearDraft(key) { try { const k = keyFor(key); if (k) sessionStorage.removeItem(k); } catch { /* storage unavailable */ } }
export function useFormDraft(key, initial) {
  const [value, setValue] = useState(() => readDraft(key, initial));
  const save = useCallback(next => {
    const updated = typeof next === "function" ? next(value) : next;
    setValue(updated);
    try { const k = keyFor(key); if (k) sessionStorage.setItem(k, JSON.stringify({time: Date.now(), value: updated})); } catch { /* storage unavailable */ }
  }, [key, value]);
  return [value, save, setValue];
}
