/** harness stub: expo-secure-store (dev-only). The harness never persists a
 *  device preference — a no-op KV. No real secret is ever touched. */
export async function getItemAsync(_key: string): Promise<string | null> {
  return null;
}
export async function setItemAsync(_key: string, _value: string): Promise<void> {}
export async function deleteItemAsync(_key: string): Promise<void> {}
