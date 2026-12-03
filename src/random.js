/** Deterministic-ish RNG for reproducible builds when seed is set */

export function createRng(seed = Date.now() >>> 0) {
  let s = seed >>> 0;
  const next = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 0xffffffff;
  };
  return {
    seed: () => s,
    next,
    int(min, max) {
      return Math.floor(next() * (max - min + 1)) + min;
    },
    pick(arr) {
      return arr[Math.floor(next() * arr.length)];
    },
    bytes(n) {
      const out = new Uint8Array(n);
      for (let i = 0; i < n; i++) out[i] = Math.floor(next() * 256);
      return out;
    },
    ident(prefix = "_") {
      const alphabet = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
      const alnum = alphabet + "0123456789";
      let name = prefix + alphabet[Math.floor(next() * alphabet.length)];
      const len = 4 + Math.floor(next() * 5);
      for (let i = 0; i < len; i++) name += alnum[Math.floor(next() * alnum.length)];
      return name;
    },
  };
}
