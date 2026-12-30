# Rice Sack Buttons - GameDistribution notes

GD SDK vendored in `gamedistribution/` (gd-defold
extension, `[library] include_dirs` in game.project; bob
cannot fetch URL deps through the proxy). game_id =
PLACEHOLDER until the portal entry exists; portal session
expired since Nov 27, owner sign-in pending. Weekly
submission limit is 2.

Ads: pre-roll on first Play tap only, interstitial on Next
after a level/wave complete, pause + mute on
SDK_GAME_PAUSE, resume on SDK_GAME_START /
CONTENT_RESUME_REQUESTED, resume on SDK_ERROR / AD_ERROR /
AD_SDK_CANCELED if ad-paused. All pcall-guarded in
`main/gd_ads.lua`.

Upload = zip of the HTML5 folder with index.html at root
(`dist/gd-upload/RiceSackButtons-gd-upload.zip`).
Description limit 500 characters, tags predefined only,
Sub Type = Javascript required, SAVE before navigating to
Assets, check HTTPS Ready before iframe preview.
Activation needs Language English, all five Age Groups,
Male + Female; re-read those fields from the saved edit
page before Request Activation.
