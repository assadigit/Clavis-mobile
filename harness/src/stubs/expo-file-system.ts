/** harness stubs: the file-system / picker / sharing seams the App shell uses.
 *  The harness mounts the components directly, never the App shell — these are
 *  reached only if a transitive import resolves here. The /legacy specifier
 *  (FilesImportSheet's import — the settings stage's graph) resolves through
 *  the same stub: EncodingType joins the surface so a stray read would not
 *  crash on the enum alone (the harness never opens the picker flow). */

export const documentDirectory = "/fake/";
export const cacheDirectory = "/fake/cache/";
export const EncodingType = { UTF8: "utf8" as const };
export function readAsStringAsync(_path: string): Promise<string> {
  return Promise.resolve("");
}
export function writeAsStringAsync(_path: string, _contents: string): Promise<void> {
  return Promise.resolve();
}
export default {};
