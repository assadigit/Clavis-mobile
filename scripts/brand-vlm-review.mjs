/**
 * The round's VLM family review driver (the desktop §173 lesson: generated
 * tables get verified by RENDERING). Sends the AFTER captures to the VLM
 * with the family question. Usage: node scripts/brand-vlm-review.mjs
 */
import { readFileSync } from "node:fs";
import ZAI from "z-ai-web-dev-sdk";

const ASSETS = "/home/z/my-project/repos/Clavis-mobile/docs/assets";
const shots = [
  ["picker-brands-light", "2026-12-24-brand-after-phone-picker-brands-light.png"],
  ["picker-brands-dark", "2026-12-24-brand-after-phone-picker-brands-dark.png"],
  ["recent-light", "2026-12-24-brand-after-phone-recent-light.png"],
  ["recent-dark", "2026-12-24-brand-after-phone-recent-dark.png"],
  ["editor-light", "2026-12-24-brand-after-phone-editor-light.png"],
  ["group-dark", "2026-12-24-brand-after-phone-group-dark.png"],
];

const PROMPT = `You are reviewing Clavis-mobile's brand icon pack AFTER captures (a phone password-manager app). Answer these questions about the rendered icons:
1. Do the brand marks in the grid look like ONE consistent family — same tile, same sizing, official brand colors?
2. Is the Gmail mark (the envelope with red/blue/green/yellow) rendered correctly in the rows and the editor trigger?
3. In the DARK theme, do near-black marks (X, Steam, GitHub) appear as light/white marks instead of invisible black-on-dark?
4. Any rendering defects: dots instead of marks, cut-off marks, wordmark fragments, missing note bodies?
Reply in 4 short numbered lines.`;

async function main() {
  const zai = await ZAI.create();
  const content = [{ type: "text", text: PROMPT }];
  for (const [name, file] of shots) {
    const b64 = readFileSync(`${ASSETS}/${file}`).toString("base64");
    content.push({
      type: "image_url",
      image_url: { url: `data:image/png;base64,${b64}` },
    });
    void name;
  }
  const res = await zai.chat.completions.create({
    messages: [{ role: "user", content }],
  });
  console.log(res.choices[0]?.message?.content ?? "(no answer)");
}
main().catch((e) => {
  console.error("VLM review failed:", String(e));
  process.exit(1);
});
