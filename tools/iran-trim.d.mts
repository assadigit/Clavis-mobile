/** The type view of tools/iran-trim.mjs for the TypeScript pins (the
 *  module itself is plain ESM JavaScript; the declaration keeps the
 *  node-pure vitest pin under the app's strict tsconfig). */

export interface Coverage {
  readonly w: number;
  readonly h: number;
}

export interface RasterImage {
  readonly width: number;
  readonly height: number;
  readonly data: Buffer;
}

export interface TrimPass {
  readonly mode: "passthrough" | "trimmed" | "unchanged";
  readonly png: Buffer | null;
  readonly before: Coverage;
  readonly after: Coverage;
  readonly width: number;
  readonly height: number;
}

export const TRIM: Readonly<{
  alpha: number;
  luma: number;
  margin: number;
  canvas: number;
  fullBleed: number;
  coverageMin: number;
}>;

export declare function decodePng(buffer: Buffer): RasterImage;
export declare function isWhitespace(r: number, g: number, b: number, a: number): boolean;
export declare function contentBox(
  img: RasterImage,
): { x0: number; y0: number; x1: number; y1: number; w: number; h: number } | null;
export declare function coverageOf(img: RasterImage): Coverage;
export declare function isFullBleed(cov: Coverage): boolean;
export declare function trimRaster(buffer: Buffer): TrimPass;
export declare function encodeRgba(width: number, height: number, data: Buffer): Buffer;
export declare function coverageLine(slug: string, cov: Coverage): string;
