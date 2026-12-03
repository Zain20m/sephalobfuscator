/**
 * Luraph-like surface markers for SEPHAL output profile.
 * - SPH_* constants (SEPHAL-branded, parallel to LPH_*)
 * - Path2D / Vector3 / Color3 env probes (pcall-safe)
 * - EncodingService / HashAlgorithm noise
 */

export function emitSephalConstants(rng) {
  const t = rng.ident("_SPH");
  const entries = [
    ["SPH_MAGIC", rng.int(0x53000000, 0x53ffffff)],
    ["SPH_VER", 510],
    ["SPH_ENCSTR", rng.int(1, 0xffff)],
    ["SPH_ENCFUNC", rng.int(1, 0xffff)],
    ["SPH_CRASH", rng.int(1, 0xff)],
    ["SPH_GUID", rng.int(0x10000000, 0x7fffffff)],
  ];
  const lines = [];
  lines.push(`local ${t}={}`);
  for (const [k, v] of entries) {
    lines.push(`${t}.${k}=${v}`);
  }
  lines.push(`do local _=${t}.SPH_MAGIC+0; if _<0 then error(${t}.SPH_CRASH) end end`);
  lines.push(`pcall(function() local _k={"SPH_ENCSTR","SPH_ENCFUNC","SPH_CRASH","SPH_PATH2D","SPH_VECTOR"}; for i=1,#_k do if ${t}[_k[i]]==nil then end end end)`);
  return { name: t, code: lines.join("\n") + "\n" };
}

export function emitEnvProbes(rng) {
  const lines = [];
  const p2d = rng.ident("_p2");
  const v3 = rng.ident("_v3");
  const es = rng.ident("_es");
  lines.push(`do`);
  lines.push(`local ${p2d}=nil`);
  lines.push(`pcall(function()`);
  lines.push(`if Path2D then ${p2d}=Path2D.new() end`);
  lines.push(`if typeof and typeof(${p2d})=="Instance" then end`);
  lines.push(`end)`);
  lines.push(`local ${v3}=nil`);
  lines.push(`pcall(function()`);
  lines.push(`if Vector3 then ${v3}=Vector3.new(0,0,0) end`);
  lines.push(`if Vector2 then local _=Vector2.new(0,0) end`);
  lines.push(`end)`);
  lines.push(`pcall(function()`);
  lines.push(`if Color3 then local _=Color3.new(0,0,0) end`);
  lines.push(`if UDim then local _=UDim.new(0,0) end`);
  lines.push(`if UDim2 then local _=UDim2.new(0,0,0,0) end`);
  lines.push(`end)`);
  lines.push(`pcall(function()`);
  lines.push(`local g=game`);
  lines.push(`if g and g.GetService then`);
  lines.push(`local ${es}=g:GetService("EncodingService")`);
  lines.push(`if ${es} and ${es}.ComputeStringHash and Enum and Enum.HashAlgorithm then`);
  lines.push(`local _=${es}:ComputeStringHash("SEPHAL", Enum.HashAlgorithm.Sha256)`);
  lines.push(`end`);
  lines.push(`end`);
  lines.push(`end)`);
  lines.push(`pcall(function()`);
  lines.push(`local ge=getfenv or getfenv`);
  lines.push(`if type(ge)=="function" then local _=ge(0) end`);
  lines.push(`if debug and debug.info then local _=debug.info(1,"s") end`);
  lines.push(`end)`);
  lines.push(`end`);
  return lines.join("\n") + "\n";
}

export function emitAntiDumpBlock(rng, kickMsg) {
  const safe = rng.ident("_safe");
  const token = rng.ident("_tok");
  const msg = JSON.stringify(kickMsg || "Disconnected.");
  return `
local function ${safe}(f) local ok,r=pcall(f); if ok then return r end end
do
  local ls=loadstring or load
  if type(ls)=="function" and type(readfile)=="function" then
    local ${token}="SPH"..tostring(math.random(1e6,9e6))..tostring(os.clock())
    pcall(function()
      local f=ls("return [["..${token}.."]]")
      if type(f)=="function" then f() end
    end)
    for _,name in ipairs({"dump.txt","loadstring0.txt","loadstring1.txt","loadstring2.txt","loadstring3.txt","loads.txt","out.lua","decompiled.lua","script.lua","workspace.lua","ls0.txt","ls1.txt","deobf.lua","output.lua","result.lua","temp.lua","src.lua","bytecode.lua","decompiled.txt","dump.lua","ls.txt","out.txt","target_fixed.lua","strings.txt","protos.json"}) do
      local body=${safe}(function() return readfile(name) end)
      if type(body)=="string" and #body>0 and string.find(body,${token},1,true) then
        pcall(function()
          local lp=game:GetService("Players").LocalPlayer
          if lp then lp:Kick(${msg}) end
        end)
      end
    end
  end
end
`;
}
