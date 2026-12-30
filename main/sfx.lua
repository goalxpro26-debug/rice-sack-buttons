-- Rice Sack Buttons: sound wrapper over the vendored defold-audio
-- addon (audio/, MIT). All sounds synthesized by tools/synth_audio.py.
local audio = require("audio.audio")

local M = {}
local muted = false

local SOUNDS = {
  sfx_click  = { url = "/sounds#sfx_click" },
  sfx_select = { url = "/sounds#sfx_select", random_pitch = 0.06 },
  sfx_step  = { url = "/sounds#sfx_step", random_pitch = 0.06 },
  sfx_noise   = { url = "/sounds#sfx_noise", random_pitch = 0.06 },
  sfx_plug   = { url = "/sounds#sfx_plug" },
  sfx_refuse = { url = "/sounds#sfx_refuse" },
  sfx_undo   = { url = "/sounds#sfx_undo" },
  sfx_lamp  = { url = "/sounds#sfx_lamp" },
  sfx_star   = { url = "/sounds#sfx_star" },
  sfx_win    = { url = "/sounds#sfx_win" },
  sfx_lose   = { url = "/sounds#sfx_lose" },
  sfx_pause  = { url = "/sounds#sfx_pause" },
  bgm_menu   = { url = "/sounds#bgm_menu", play_cooldown = 0 },
  bgm_game   = { url = "/sounds#bgm_game", play_cooldown = 0 },
}

function M.init(is_muted)
  audio.add_sounds(SOUNDS)
  M.set_muted(is_muted or false)
end

function M.play(name) pcall(audio.play, name) end
function M.stop(name) pcall(audio.stop, name) end

function M.music(name)
  if name ~= "bgm_menu" then pcall(audio.stop, "bgm_menu") end
  if name ~= "bgm_game" then pcall(audio.stop, "bgm_game") end
  pcall(audio.play, name, 0)
  pcall(audio.fade, name, 1, 0.8)
end

function M.stop_music()
  pcall(audio.stop, "bgm_menu")
  pcall(audio.stop, "bgm_game")
end

function M.set_muted(m)
  muted = m and true or false
  pcall(audio.set_gain, "music", muted and 0 or 1)
  pcall(audio.set_gain, "sfx", muted and 0 or 1)
end

function M.is_muted() return muted end

return M
