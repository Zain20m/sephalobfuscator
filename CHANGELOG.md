## 5.1.0 — multi-codec stack
- Custom codecs: nibble-swap+XOR, delta-XOR, bit-rotate, half-interleave
- Random stack of 3–5 codecs on bytecode blob AND outer pack blob
- Lua reverse decoders emitted per build
- if/while VM jumps retained from 5.0

## 5.0.0 — control-flow bytecode + denser VM
- if/then/else/end and while/do/end compile to JMP/JZ
- function/for still EXEC chunks
- Absolute-PC jumps in VM
- Scrambled handler map _H at runtime

## 4.4.x — Luraph-surface profile
- SPH_* constants, Path2D / Vector3 / EncodingService probes
- Anti-dump after payload

## 4.3.0 — syntax reliability
- Removed fragile multi-state while/_go bootstrap

## 4.2.0 — Luau 200-register fix
- String-pack blobs instead of hundreds of local chunk tables

See local workspace for full history.
