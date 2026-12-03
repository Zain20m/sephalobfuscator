/**
 * SEPHAL multi-codec stack — custom encodings applied in series.
 * Each codec: encode(bytes, rng) -> { data, meta } / decode-lua emission helpers.
 */

/** Nibble-swap + rolling XOR */
export function codecNibbleXor(bytes, rng) {
  const key = rng.int(1, 255);
  const add = rng.int(1, 255);
  const out = new Uint8Array(bytes.length);
  let s = key;
  for (let i = 0; i < bytes.length; i++) {
    let b = bytes[i];
    b = ((b & 0x0f) << 4) | ((b & 0xf0) >> 4);
    b = (b ^ s) & 0xff;
    b = (b + add) & 0xff;
    out[i] = b;
    s = (s * 33 + key + i) & 0xff;
  }
  return { data: out, meta: { id: "nx", key, add } };
}

/** Custom base-94 pack (printable) — for embedding */
export function codecBase94(bytes, rng) {
  const bias = 33 + rng.int(0, 10);
  const out = [];
  const pad = (4 - (bytes.length % 4)) % 4;
  const buf = new Uint8Array(bytes.length + pad);
  buf.set(bytes);
  for (let i = 0; i < buf.length; i += 4) {
    let v = ((buf[i] << 24) >>> 0) + (buf[i + 1] << 16) + (buf[i + 2] << 8) + buf[i + 3];
    const chars = [];
    for (let k = 0; k < 5; k++) {
      chars.push(String.fromCharCode(bias + (v % 85)));
      v = Math.floor(v / 85);
    }
    out.push(chars.reverse().join(""));
  }
  return { data: out.join(""), meta: { id: "b94", bias, pad, rawLen: bytes.length } };
}

/** Delta + XOR chain */
export function codecDeltaXor(bytes, rng) {
  const seed = rng.int(1, 255);
  const out = new Uint8Array(bytes.length);
  let prev = seed;
  for (let i = 0; i < bytes.length; i++) {
    out[i] = (bytes[i] - prev + 256) & 0xff;
    prev = bytes[i];
    out[i] = (out[i] ^ ((seed + i * 13) & 0xff)) & 0xff;
  }
  return { data: out, meta: { id: "dx", seed } };
}

/** Bit-rotate per position */
export function codecRot(bytes, rng) {
  const rot = 1 + rng.int(0, 6);
  const out = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) {
    const r = (rot + (i % 3)) & 7;
    const b = bytes[i];
    out[i] = ((b << r) | (b >> (8 - r))) & 0xff;
  }
  return { data: out, meta: { id: "rot", rot } };
}

/** Interleave split halves */
export function codecInterleave(bytes, rng) {
  const out = new Uint8Array(bytes.length);
  const mid = Math.ceil(bytes.length / 2);
  let a = 0, b = mid, i = 0;
  while (i < bytes.length) {
    if (a < mid) out[i++] = bytes[a++];
    if (i < bytes.length && b < bytes.length) out[i++] = bytes[b++];
  }
  return { data: out, meta: { id: "ilv", mid } };
}

/** Apply a random stack of 3–5 codecs */
export function encodeStack(bytes, rng) {
  const all = [codecNibbleXor, codecDeltaXor, codecRot, codecInterleave];
  const n = 3 + rng.int(0, 2);
  const stack = [];
  let cur = bytes instanceof Uint8Array ? bytes : Uint8Array.from(bytes);
  for (let i = 0; i < n; i++) {
    const fn = all[rng.int(0, all.length - 1)];
    const r = fn(cur, rng);
    stack.push(r.meta);
    cur = r.data instanceof Uint8Array ? r.data : new TextEncoder().encode(String(r.data));
  }
  return { data: cur, stack };
}

/**
 * Emit Lua decoder that reverses stack (meta list, last applied first).
 * Input: byte table `tabName`, output writes into same table in-place.
 */
export function emitStackDecoderLua(stack, tabName, rng) {
  const lines = [];
  lines.push(`do local _t=${tabName}`);
  for (let i = stack.length - 1; i >= 0; i--) {
    const m = stack[i];
    if (m.id === "nx") {
      lines.push(`do local _s=${m.key}; local _add=${m.add}; for i=1,#_t do local _b=_t[i]; _b=bit32.band(_b-_add+256,255); _b=bit32.bxor(_b,_s); _b=bit32.bor(bit32.lshift(bit32.band(_b,15),4),bit32.rshift(bit32.band(_b,240),4)); _t[i]=_b; _s=bit32.band(_s*33+${m.key}+(i-1),255) end end`);
    } else if (m.id === "dx") {
      lines.push(`do local _seed=${m.seed}; local _prev=_seed; for i=1,#_t do local _b=bit32.bxor(_t[i],bit32.band(_seed+(i-1)*13,255)); local _v=bit32.band(_b+_prev,255); _t[i]=_v; _prev=_v end end`);
    } else if (m.id === "rot") {
      lines.push(`do local _rot=${m.rot}; for i=1,#_t do local _r=bit32.band(_rot+((i-1)%3),7); local _b=_t[i]; local _rr=bit32.band(8-_r,7); _t[i]=bit32.band(bit32.bor(bit32.rshift(_b,_r),bit32.lshift(_b,_rr)),255) end end`);
    } else if (m.id === "ilv") {
      lines.push(`do local _mid=${m.mid}; local _n=#_t; local _o={}; local _a=1; local _b=_mid+1; local _i=1; while _i<=_n do if _a<=_mid then _o[_a]=_t[_i]; _a=_a+1; _i=_i+1 end; if _i<=_n and _b<=_n then _o[_b]=_t[_i]; _b=_b+1; _i=_i+1 end end; for i=1,_n do _t[i]=_o[i] end end`);
    }
  }
  lines.push(`end`);
  return lines.join("\n") + "\n";
}
