/** harness stub: expo-secure-store (dev-only). An in-memory KV so a stage
 *  can SEED a device preference through `seed()` before it mounts (the
 *  picker's Recently used row, docs/picker/SPEC.md §6) — nothing persists
 *  past the page, and no real secret is ever touched. */
const items = new Map<string, string>();

/** Pre-populate one item (the harness stage calls this before mount). */
export function seed(key: string, value: string): void {
  items.set(key, value);
}

export async function getItemAsync(key: string): Promise<string | null> {
  return items.get(key) ?? null;
}
export async function setItemAsync(key: string, value: string): Promise<void> {
  items.set(key, value);
}
export async function deleteItemAsync(key: string): Promise<void> {
  items.delete(key);
}
