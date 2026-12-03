// Generates the lock tick: one soft click, CLAD's algorithmic SFX engine
// (ls-clad build-sfx, sfx_presets.uiClick 'soft'; no samples, Apache-2.0
// engine, output licence-clean). Fixed seed so the asset can be rebuilt
// byte-identical. Run: node tests/gen_tick.cjs
const path = require("path");
const fs = require("fs");
// CLAD's build-sfx tools (from the ls-clad plugin). Set CLAD_SFX_TOOLS, or keep the ls-extensions checkout next to round2/.
const ENGINE = process.env.CLAD_SFX_TOOLS || require("node:path").join(__dirname, "../../../ls-extensions/plugins/ls-clad/skills/build-sfx/tools");
const audio = require(ENGINE);
const OUT_DIR = path.resolve(__dirname, "..", "Assets", "GeneratedSFX");
fs.mkdirSync(OUT_DIR, { recursive: true });
const buf = audio.sfx_presets.uiClick({ character: "soft", pitch: -3, seed: 1117 });
const soft = audio.mix_bus.applyFx(buf, { hpf: 120, lpf: 3500, gain: 0.6 });
audio.fadeOut(soft.left ? soft.left : soft, 0.005);
if (soft.right) audio.fadeOut(soft.right, 0.005);
audio.mix_bus.masterChain(soft, { normalize: "peak" });
const out = path.join(OUT_DIR, "lock_tick.wav");
audio.WavBuilder.write(soft, out);
console.log("wrote", out, fs.statSync(out).size, "bytes");
