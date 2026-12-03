# SEPHAL Obfuscator

Multi-stage Luau/Roblox obfuscator (v5.1).

## Features

- **Bytecode VM path** — payload as scrambled opcodes (`if`/`while` → jumps; functions as EXEC chunks)
- **Multi-codec stack** — nibble-XOR, delta-XOR, bit-rotate, interleave (3–5 random per build)
- **Shield + bootstrap** — LCG-interleaved blobs, session canary (`_sphA/B/C`)
- **Luraph-like surface** — `SPH_*` constants, Path2D / Vector3 / EncodingService probes
- **Anti-dump** — loadstring token + dump-file scan (runs after payload)

## Install

```bash
node bin/sephal-obf.js examples/hello.lua -o out.obf.lua
```

## API

```js
import { obfuscate } from "./src/index.js";

const { code, stats } = obfuscate(source, {
  seed: 42,
  antiTamper: true,
  bytecode: true,
});
```

## Status

Research / WIP. Not a drop-in replacement for commercial Luraph v15.x.
