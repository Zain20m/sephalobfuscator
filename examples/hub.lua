-- Sample hub-style script for SEPHAL stress test
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local HttpService = game:GetService("HttpService")
local lp = Players.LocalPlayer

local config = {
  name = "SEPHAL-Test-Hub",
  version = "1.0.0",
  endpoint = "https://example.com/api/v1/status",
}

local function notify(msg)
  pcall(function()
    game:GetService("StarterGui"):SetCore("SendNotification", {
      Title = config.name,
      Text = tostring(msg),
      Duration = 3,
    })
  end)
end

local function getChar()
  local ch = lp.Character or lp.CharacterAdded:Wait()
  return ch
end

local function speed(n)
  local ch = getChar()
  local hum = ch:FindFirstChildOfClass("Humanoid")
  if hum then
    hum.WalkSpeed = tonumber(n) or 16
    notify("WalkSpeed set to " .. tostring(hum.WalkSpeed))
  end
end

local cmds = {
  speed = speed,
  jump = function(n)
    local ch = getChar()
    local hum = ch:FindFirstChildOfClass("Humanoid")
    if hum then hum.JumpPower = tonumber(n) or 50 end
  end,
}

lp.Chatted:Connect(function(msg)
  local cmd, arg = msg:match("^/(%w+)%s*(.*)$")
  if cmd and cmds[cmd] then
    cmds[cmd](arg)
  end
end)

notify("Hub loaded: " .. config.version)
print("[hub] ready", config.name, config.endpoint)
