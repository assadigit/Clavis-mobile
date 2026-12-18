/** harness stubs: the file-system / picker / sharing seams the App shell uses.
 *  The harness mounts the components directly, never the App shell — these are
 *  reached only if a transitive import resolves here. */

export const documentDirectory = "/fake/";
export const cacheDirectory = "/fake/cache/";
export function readAsStringAsync(_path: string): Promise<string> {
  return Promise.resolve("");
}
export function writeAsStringAsync(_path: string, _contents: string): Promise<void> {
  return Promise.resolve();
}
export default {};
