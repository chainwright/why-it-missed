// Generates the reveal's off-view chime: one soft two-note notify, CLAD's
// algorithmic SFX engine (ls-clad build-sfx, sfx_presets.uiNotify; no samples,
// Apache-2.0 engine, output licence-clean). Fixed seed so the asset can be
// rebuilt byte-identical. Run: node tests/gen_chime.cjs
const path = require("path");
const fs = require("fs");
// CLAD's build-sfx tools (from the ls-clad plugin). Set CLAD_SFX_TOOLS, or keep the ls-extensions checkout next to round2/.
const ENGINE = process.env.CLAD_SFX_TOOLS || require("node:path").join(__dirname, "../../../ls-extensions/plugins/ls-clad/skills/build-sfx/tools");
const audio = require(ENGINE);
const OUT_DIR = path.resolve(__dirname, "..", "Assets", "GeneratedSFX");
fs.mkdirSync(OUT_DIR, { recursive: true });
const buf = audio.sfx_presets.uiNotify({ pitch: -2, seed: 1125 });
const soft = audio.mix_bus.applyFx(buf, { hpf: 150, lpf: 4200, gain: 0.55 });
audio.fadeOut(soft.left ? soft.left : soft, 0.02);
if (soft.right) audio.fadeOut(soft.right, 0.02);
audio.mix_bus.masterChain(soft, { normalize: "peak" });
const out = path.join(OUT_DIR, "reveal_chime.wav");
audio.WavBuilder.write(soft, out);
const n = (soft.left ? soft.left : soft).length;
console.log("wrote", out, fs.statSync(out).size, "bytes,", (n / audio.SAMPLE_RATE).toFixed(3), "s");
