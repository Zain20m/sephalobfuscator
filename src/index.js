/**
 * SEPHAL multi-stage Luau obfuscator
 */

import { createRng } from "./random.js";
import {
  stripAndPrep,
  encryptStringsInSource,
  renameLocals,
  opaqueNumbers,
  injectOpaquePredicates,
  controlFlowWrap,
  minifyWhitespace,
} from "./transform.js";
import { buildShieldStage, buildBootstrap } from "./bootstrap.js";
import { buildBytecodePayload } from "./bytecode.js";

export function obfuscate(source, options = {}) {
  const rng = createRng(options.seed ?? (Date.now() ^ (Math.random() * 1e9)) >>> 0);
  const stats = {
    seed: rng.seed(),
    stringLiterals: 0,
    renamedLocals: 0,
    stages: [],
    mode: "unknown",
  };

  let code = stripAndPrep(String(source ?? ""));

  const canary = 1 + rng.int(0, 254);
  const c1 = rng.int(1, 255);
  const c2 = rng.int(1, 255);
  const c3 = (canary ^ c1 ^ c2) & 0xff;
  const canaryParts = { canary, c1, c2, c3 };

  let payload;
  let useBc = options.bytecode !== false;
  if (useBc) {
    const bc = buildBytecodePayload(code, rng, { canary });
    if (bc.ok) {
      payload = bc.code;
      stats.mode = "bytecode-vm";
      stats.stages = ["bytecode", "shield", "bootstrap"];
      stats.stringLiterals = bc.compiled.constants.length;
      stats.execFallback = bc.compiled.execCount || 0;
    } else {
      useBc = false;
    }
  }

  if (!useBc) {
    if (options.rename !== false) {
      const r = renameLocals(code, rng);
      code = r.code;
      stats.renamedLocals = Object.keys(r.map).length;
    }
    if (options.strings !== false) {
      const r = encryptStringsInSource(code, rng, { minLength: options.minStringLength ?? 2 });
      code = r.code;
      stats.stringLiterals = r.count;
    }
    if (options.numbers !== false) {
      code = opaqueNumbers(code, rng, { chance: options.numberChance ?? 0.35 });
    }
    if (options.opaque !== false) {
      code = injectOpaquePredicates(code, rng, { count: options.opaqueCount ?? 4 });
    }
    if (options.controlFlow !== false) {
      code = controlFlowWrap(code, rng);
    }
    if (options.minify !== false) {
      code = minifyWhitespace(code);
    }
    payload = code;
    stats.mode = "legacy-encrypt";
    stats.stages = ["transform", "shield", "bootstrap"];
  }

  const shield = buildShieldStage(payload, rng, {
    antiTamper: options.antiTamper !== false,
    kickMessage: options.kickMessage || "Disconnected.",
    canaryParts,
  });

 fre const out = buildBootstrap(shield, rng, { canaryParts });
  stats.outputBytes = Buffer.byteLength(out, "utf8");
  return { code: out, stats };
}

export default { obfuscate };
