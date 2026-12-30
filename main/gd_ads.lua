-- Rice Sack Buttons: GameDistribution SDK wrapper.
-- The gd-defold extension registers `gdsdk` only on HTML5;
-- every call is pcall-guarded so the game runs unchanged
-- without it. Ads fire only on user input: pre-roll on the
-- first Play tap, interstitial on Next after a win.
local M = {}
local ok, gdsdk = pcall(require, "gdsdk")
if not ok then gdsdk = nil end
local on_pause_cb, on_resume_cb = nil, nil
local paused = false

function M.available() return gdsdk ~= nil end
function M.is_paused() return paused end

function M.init(pause_cb, resume_cb)
  on_pause_cb, on_resume_cb = pause_cb, resume_cb
  if not gdsdk then return end
  pcall(gdsdk.set_listener, function(_self, event, _message)
    if event == gdsdk.SDK_GAME_PAUSE then
      paused = true
      if on_pause_cb then pcall(on_pause_cb) end
    elseif event == gdsdk.SDK_GAME_START
        or event == gdsdk.CONTENT_RESUME_REQUESTED then
      paused = false
      if on_resume_cb then pcall(on_resume_cb) end
    elseif event == gdsdk.SDK_ERROR
        or event == gdsdk.AD_ERROR
        or event == gdsdk.AD_SDK_CANCELED then
      if paused then
        paused = false
        if on_resume_cb then pcall(on_resume_cb) end
      end
    end
  end)
end

function M.show_preroll()
  if gdsdk then pcall(gdsdk.show_interstitial_ad) end
end

function M.show_interstitial()
  if gdsdk then pcall(gdsdk.show_interstitial_ad) end
end

return M
