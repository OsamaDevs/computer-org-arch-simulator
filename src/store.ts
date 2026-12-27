const ears = new Set<() => void>();
const tell = () => ears.forEach((f) => f());
/** Calls `f` after every saved change, also when another tab saved it. */
export function listen(f: () => void) { ears.add(f); addEventListener('storage', f); return () => { ears.delete(f); removeEventListener('storage', f); }; }
export function load(key: string): string | null { try { return localStorage.getItem('ce.' + key); } catch { return null; } }
export function save(key: string, value: string) { try { localStorage.setItem('ce.' + key, value); } catch { /* storage may be blocked */ } tell(); }
