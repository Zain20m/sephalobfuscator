-- Example script for SEPHAL obfuscator
local Players = game:GetService("Players")
local lp = Players.LocalPlayer

local function greet(name)
  print("Hello, " .. tostring(name) .. "!")
  return true
end

local secret = "hidden-value-123"
if lp then
  greet(lp.Name)
else
  greet("world")
end

print("secret len =", #secret)
