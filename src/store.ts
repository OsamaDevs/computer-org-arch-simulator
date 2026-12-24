export function load(key: string): string | null { try { return localStorage.getItem('ce.' + key); } catch { return null; } }
export function save(key: string, value: string) { try { localStorage.setItem('ce.' + key, value); } catch { /* storage may be blocked */ } }
