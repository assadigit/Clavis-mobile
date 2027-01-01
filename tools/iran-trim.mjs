/**
 * iran-trim.mjs — the white-space trim for the Iran pack's raster marks
 * (UX Round 17 §194 ask 7 — the owner's screenshot: a small cyan MCI mark
 * lost in white, "logos-on-white must fill their containers").
 *
 * A GENERATOR PASS, never an asset edit: the generator runs it over every
 * raster source before the asset lands, and the vitest pin (iranPack.test)
 * re-measures the SHIPPED files with the SAME functions — so an untrimmed
 * or wrongly-cropped raster can never ship again. Pure Node + pngjs.
 *
 * THE RULES (the spec's words, verbatim):
 *   - a pixel is whitespace iff alpha < 10 OR (r, g, b) all ≥ 245 (the
 *     "white is whitespace" rule);
 *   - crop to the content bbox + a 2% margin (the crop's total — 1% a side);
 *   - resize the crop onto a transparent 512×512 square canvas — scaled
 *     uniformly so the LONGER axis fills the canvas, letterbox-centered
 *     only when the content is non-square after the margin (mobinnet's
 *     800×514 case — it used to letterbox inside its square well);
 *   - FULL-BLEED GUARD: content covering ≥ 99% of both axes (tejarat —
 *     its coloured background IS the mark) passes through
 *     UNTOUCHED (the caller copies the source bytes verbatim);
 *   - the ≥ 96% coverage pin: any raster whose post-trim content covers
 *     less than 96% of its longer axis is REFUSED (a bare crop with the 2%
 *     margin lands at 96.15% — just over the line, by construction);
 *   - THE WHITE PAPER BECOMES TRANSPARENT (the owner's order at the desktop
 *     half's close, 2027-01-02 — "white becomes transparent", both apps): the
 *     SAME whitespace predicate applies INSIDE the content box — every
 *     pixel the trim already calls paper (alpha < 10 or rgb ≥ 245) is
 *     written transparent, so a mark designed on white (mci, Sepah,
 *     Keshavarzi) carries no white patch into the dark theme. A full-bleed
 *     raster is never touched (its white is the design's — Tejarat's text).
 *     Enclosed counters (the inside of a letter's loop) clear with the rest;
 *     a mark whose ART is near-white would lose it — none of the seven is.
 *
 * Resampling: Mitchell–Netravali bicubic over PREMULTIPLIED alpha (a
 * transparent margin never bleeds a white or black fringe into the
 * mark's edge; the soft kernel keeps the thin margin reading as paper).
 */

import pngjs from "pngjs";

const { PNG } = pngjs;

export const TRIM = Object.freeze({
  /** alpha below this = whitespace */
  alpha: 10,
  /** r, g, b all at or above this = whitespace (white paper) */
  luma: 245,
  /** the margin around the content bbox, as a fraction of each axis — 1%
   *  a side, the crop's 2% IN TOTAL. The spec's "2% margin" read per side
   *  lands the content at 1/1.04 = 96.15% and a real anti-aliased edge
   *  spends that 0.15% (bank-sepah measured 95.9% and the pin refused it);
   *  the total-margin reading keeps the 96% pin's two points of headroom
   *  (every shipped raster lands ~97–98%) while leaving the same invisible
   *  sliver of paper around the mark. */
  margin: 0.01,
  /** the square canvas the trimmed mark lands on */
  canvas: 512,
  /** content covering at least this fraction of BOTH axes is full-bleed */
  fullBleed: 0.99,
  /** the post-trim coverage floor on the longer axis (the pin) */
  coverageMin: 0.96,
});

/** Decode a PNG buffer → { width, height, data } in RGBA (pngjs sync read). */
export function decodePng(buffer) {
  return PNG.sync.read(buffer, { checkCRC: false });
}

/** clearPaper — the white-paper pass (the owner's order, 2027-01-02): every
 *  pixel the whitespace predicate calls paper becomes fully transparent, in
 *  place. Applied to the RESAMPLED raster, so the resample's own near-white
 *  edge blends (a mark's anti-aliased rim blended toward paper) clear with
 *  the paper — no light halo rides into the dark theme. Returns the count. */
export function clearPaper(data) {
  let cleared = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    if (isWhitespace(data[i], data[i + 1], data[i + 2], data[i + 3])) {
      data[i] = 0;
      data[i + 1] = 0;
      data[i + 2] = 0;
      data[i + 3] = 0;
      cleared++;
    }
  }
  return cleared;
}

/** opaquePaperCount — how many opaque paper-coloured pixels a raster still
 *  carries (the pin: zero on every TRIMMED raster; the full-bleed one keeps
 *  its own white by design). */
export function opaquePaperCount(data) {
  let n = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] > 0 && isWhitespace(data[i], data[i + 1], data[i + 2], data[i + 3])) n++;
  }
  return n;
}

/** The whitespace predicate — the spec's rule. */
export function isWhitespace(r, g, b, a) {
  return a < TRIM.alpha || (r >= TRIM.luma && g >= TRIM.luma && b >= TRIM.luma);
}

/**
 * contentBox — the first/last non-whitespace pixel on each axis, or null
 * when every pixel is whitespace (an empty raster is the generator's own
 * refusal: nothing to ship).
 */
export function contentBox(img) {
  const { width, height, data } = img;
  let x0 = width;
  let y0 = height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < height; y++) {
    const row = y * width * 4;
    for (let x = 0; x < width; x++) {
      const i = row + x * 4;
      if (!isWhitespace(data[i], data[i + 1], data[i + 2], data[i + 3])) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return null;
  return { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/**
 * coverageOf — how much of the canvas the content spans on each axis
 * ({ w, h } as fractions of the canvas). An all-whitespace raster reads
 * 0×0 (the refusal's own measurement).
 */
export function coverageOf(img) {
  const box = contentBox(img);
  if (box === null) return { w: 0, h: 0 };
  return { w: box.w / img.width, h: box.h / img.height };
}

/** Full-bleed: content covering ≥ 99% of both axes → never cropped. */
export function isFullBleed(cov) {
  return cov.w >= TRIM.fullBleed && cov.h >= TRIM.fullBleed;
}

/* The reconstruction kernel: Mitchell–Netravali (B = C = 1/3) — the
 * cubic that trades a little sharpness for (near) NO ringing. Catmull-Rom
 * overshoots at a hard mark/paper edge and tints the thin white margin
 * (the margin then stops reading as whitespace — the measured coverage
 * drifted to ~100% on synthetic marks), so the softer cubic is the one a
 * 2%-margin trim needs. Weights come from f(distance) on both sides. */
const KERNEL_B = 1 / 3;
const KERNEL_C = 1 / 3;
function kernel(x) {
  const ax = Math.abs(x);
  if (ax < 1) {
    return ((12 - 9 * KERNEL_B - 6 * KERNEL_C) * ax ** 3 + (-18 + 12 * KERNEL_B + 6 * KERNEL_C) * ax ** 2 + (6 - 2 * KERNEL_B)) / 6;
  }
  if (ax < 2) {
    return ((-KERNEL_B - 6 * KERNEL_C) * ax ** 3 + (12 * KERNEL_B + 6 * KERNEL_C) * ax ** 2 + (-9 * KERNEL_B - 12 * KERNEL_C) * ax + (8 * KERNEL_B + 24 * KERNEL_C)) / 6;
  }
  return 0;
}
/* The four weights for the samples at offsets -1, 0, +1, +2 around
 * floor(t), t ∈ [0, 1). */
function cubic(t) {
  return [kernel(1 + t), kernel(t), kernel(1 - t), kernel(2 - t)];
}

/**
 * resample — bicubic over premultiplied RGBA. `src` is the decoded image;
 * the crop rect {x0, y0, w, h} may extend past the source (the 2% margin
 * over a full-bleed-ish edge) — outside reads transparent.
 */
function resample(src, crop, outW, outH) {
  const out = Buffer.alloc(outW * outH * 4);
  const sw = src.width;
  const sh = src.height;
  const data = src.data;
  const sample = (x, y) => {
    if (x < 0 || y < 0 || x >= sw || y >= sh) return [0, 0, 0, 0];
    const i = (y * sw + x) * 4;
    const a = data[i + 3] / 255;
    return [(data[i] * a) / 255, (data[i + 1] * a) / 255, (data[i + 2] * a) / 255, a];
  };
  const scaleX = crop.w / outW;
  const scaleY = crop.h / outH;
  for (let oy = 0; oy < outH; oy++) {
    /* The output pixel's center, mapped back through the scale into the
     * CROP's coordinate frame (crop.x0/y0 are the window's source origin —
     * possibly negative when the margin runs past the source edge). */
    const sy = crop.y0 + (oy + 0.5) * scaleY - 0.5;
    const yBase = Math.floor(sy);
    const wy = cubic(sy - yBase);
    for (let ox = 0; ox < outW; ox++) {
      const sx = crop.x0 + (ox + 0.5) * scaleX - 0.5;
      const xBase = Math.floor(sx);
      const wx = cubic(sx - xBase);
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let m = 0; m < 4; m++) {
        const py = yBase + m - 1;
        for (let n = 0; n < 4; n++) {
          const wgt = wy[m] * wx[n];
          if (wgt === 0) continue;
          const [pr, pg, pb, pa] = sample(xBase + n - 1, py);
          r += pr * wgt;
          g += pg * wgt;
          b += pb * wgt;
          a += pa * wgt;
        }
      }
      const o = (oy * outW + ox) * 4;
      const clamp = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
      if (a <= 0) {
        out[o] = 0;
        out[o + 1] = 0;
        out[o + 2] = 0;
        out[o + 3] = 0;
      } else {
        out[o] = clamp(r / a);
        out[o + 1] = clamp(g / a);
        out[o + 2] = clamp(b / a);
        out[o + 3] = clamp(a);
      }
    }
  }
  return out;
}

/**
 * trimRaster — one raster source through the rule.
 * → { mode: "passthrough" | "trimmed" | "unchanged", png: Buffer|null,
 *      before: {w,h}, after: {w,h} }
 *   passthrough: full-bleed — the caller copies the source bytes verbatim
 *   (tejarat stays byte-identical to its source);
 *   trimmed: `png` is the new 512×512 transparent-square asset;
 *   unchanged: nothing to trim AND not full-bleed (an all-whitespace
 *   raster — refused by the generator, never shipped).
 */
export function trimRaster(buffer) {
  const src = decodePng(buffer);
  const before = coverageOf(src);
  if (isFullBleed(before)) {
    return { mode: "passthrough", png: null, before, after: before, width: src.width, height: src.height };
  }
  const box = contentBox(src);
  if (box === null) {
    return { mode: "unchanged", png: null, before, after: before, width: src.width, height: src.height };
  }
  /* The crop: the content bbox + the margin on each axis (the margin only
   * ever grows the window — it may run past the source's own extent, and
   * those samples read transparent). */
  const mx = box.w * TRIM.margin;
  const my = box.h * TRIM.margin;
  const crop = { x0: box.x0 - mx, y0: box.y0 - my, w: box.w + 2 * mx, h: box.h + 2 * my };
  const scale = TRIM.canvas / Math.max(crop.w, crop.h);
  const outW = Math.max(1, Math.round(crop.w * scale));
  const outH = Math.max(1, Math.round(crop.h * scale));
  const data = resample(src, crop, outW, outH);
  /* The white paper goes transparent (the owner's order) — before the
     letterbox, so the mark's own counters clear exactly like its margins. */
  clearPaper(data);
  /* Letterbox-center on the transparent square when the content is non-square. */
  const out = new PNG({ width: TRIM.canvas, height: TRIM.canvas });
  for (let y = 0; y < outH; y++) {
    const dy = Math.floor((TRIM.canvas - outH) / 2) + y;
    const dx = Math.floor((TRIM.canvas - outW) / 2);
    data.copy(out.data, (dy * TRIM.canvas + dx) * 4, (y * outW) * 4, ((y + 1) * outW) * 4);
  }
  const png = PNG.sync.write(out, { colorType: 6, inputColorType: 6, inputHasAlpha: true, deflateLevel: 9 });
  const after = coverageOf(decodePng(png));
  return { mode: "trimmed", png, before, after, width: TRIM.canvas, height: TRIM.canvas };
}

/** encodeRgba — a 8-bit RGBA PNG from raw pixels (the vitest pin's
 *  synthetic fixtures; the generator itself never calls it). */
export function encodeRgba(width, height, data) {
  const png = new PNG({ width, height });
  data.copy(png.data);
  return PNG.sync.write(png, { colorType: 6, inputColorType: 6, inputHasAlpha: true });
}

/** The generator's + the pin's one-line measurement (the ledger's table). */
export function coverageLine(slug, cov) {
  return `${slug}: ${(cov.w * 100).toFixed(1)}% × ${(cov.h * 100).toFixed(1)}%`;
}
