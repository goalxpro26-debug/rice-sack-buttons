-- Rice Sack Buttons: pure rules. Mirrors tools/gen_levels.py
-- exactly (rules, colour-order solver, scoring, endless).
-- Sew buttons from one shared jar onto family outfits; each
-- garment follows a pattern rule. A pick that cannot lead to
-- a full solution clinks; the clink limit wakes grandmother.
local levels = require("main.levels")

local M = {}
M.NAMES = { "Adaeze", "Chidi", "Ngozi", "Emeka", "Funke",
            "Tunde" }
M.COLORS = { "red", "gold", "teal", "plum" }
M.RULE_TEXT = {
  alt = "alternate colours, never two alike",
  same = "every button the same colour",
  pairs = "buttons in matching pairs, pairs differ",
  steps = "colours step red, gold, teal, plum, red...",
  cycle = "a three-colour cycle, repeated",
  mirror = "mirror pattern, reads the same both ways",
}

local function local_ok(rule, slots, seq, c)
  local p = #seq
  if rule == "alt" then
    return p == 0 or c ~= seq[p]
  elseif rule == "same" then
    return p == 0 or c == seq[1]
  elseif rule == "pairs" then
    if p % 2 == 1 then return c == seq[p] end
    return p == 0 or c ~= seq[p - 1]
  elseif rule == "steps" then
    return p == 0 or c == (seq[p] + 1) % 4
  elseif rule == "cycle" then
    if p < 3 then
      for i = 1, p do if seq[i] == c then return false end end
      return true
    end
    return c == seq[p - 2]
  elseif rule == "mirror" then
    if p < math.floor((slots + 1) / 2) then
      return p == 0 or c ~= seq[p]
    end
    return c == seq[slots - p]
  end
  return false
end
M.local_ok = local_ok

-- First full solution from (gi, seq, jar), colours 0..3.
-- Returns flat list of colours or nil. Memoised.
local function solve_from(lv, gi, seq, jar, memo)
  if gi > #lv.garments then return {} end
  local g = lv.garments[gi]
  if #seq == g.slots then
    return solve_from(lv, gi + 1, {}, jar, memo)
  end
  local key = gi .. ":" .. table.concat(seq, ",") .. ":"
    .. table.concat(jar, ",")
  if memo[key] ~= nil then
    return memo[key] or nil
  end
  local out = nil
  for c = 0, 3 do
    if jar[c + 1] > 0 and local_ok(g.rule, g.slots, seq, c) then
      local nj = { jar[1], jar[2], jar[3], jar[4] }
      nj[c + 1] = nj[c + 1] - 1
      local ns = {}
      for i = 1, #seq do ns[i] = seq[i] end
      ns[#ns + 1] = c
      local rest = solve_from(lv, gi, ns, nj, memo)
      if rest then
        out = { c }
        for i = 1, #rest do out[#out + 1] = rest[i] end
        break
      end
    end
  end
  memo[key] = out or false
  return out
end

function M.solve(lv)
  return solve_from(lv, 1, {},
    { lv.jar[1], lv.jar[2], lv.jar[3], lv.jar[4] }, {})
end

function M.total_slots(lv)
  local t = 0
  for _, g in ipairs(lv.garments) do t = t + g.slots end
  return t
end

function M.new_state(lv)
  local seqs = {}
  for i = 1, #lv.garments do seqs[i] = {} end
  return {
    gi = 1, seqs = seqs,
    jar = { lv.jar[1], lv.jar[2], lv.jar[3], lv.jar[4] },
    clinks = 0, undos = 0, placed = 0, sel = 0,
    done = false, won = false, lose_reason = nil,
  }
end

function M.copy_state(lv, st)
  local seqs = {}
  for i = 1, #lv.garments do
    seqs[i] = {}
    for j = 1, #st.seqs[i] do seqs[i][j] = st.seqs[i][j] end
  end
  return {
    gi = st.gi, seqs = seqs,
    jar = { st.jar[1], st.jar[2], st.jar[3], st.jar[4] },
    clinks = st.clinks, undos = st.undos,
    placed = st.placed, sel = st.sel,
    done = st.done, won = st.won,
    lose_reason = st.lose_reason,
  }
end

-- Try to sew colour c (0..3). Returns ok, kind:
-- "sew", "garment" (finished one), "win",
-- or false + "empty" / "clink" / "done".
function M.place(lv, st, c)
  if st.done then return false, "done" end
  if st.jar[c + 1] <= 0 then return false, "empty" end
  local g = lv.garments[st.gi]
  local seq = st.seqs[st.gi]
  local nj = { st.jar[1], st.jar[2], st.jar[3], st.jar[4] }
  nj[c + 1] = nj[c + 1] - 1
  local ns = {}
  for i = 1, #seq do ns[i] = seq[i] end
  ns[#ns + 1] = c
  local ok = local_ok(g.rule, g.slots, seq, c)
    and solve_from(lv, st.gi, ns, nj, {}) ~= nil
  if not ok then
    st.clinks = st.clinks + 1
    if st.clinks >= lv.limit then
      st.done = true
      st.won = false
      st.lose_reason = "clinks"
    end
    return false, "clink"
  end
  st.jar = nj
  st.seqs[st.gi] = ns
  st.placed = st.placed + 1
  if #ns == g.slots then
    if st.gi == #lv.garments then
      st.done = true
      st.won = true
      return true, "win"
    end
    st.gi = st.gi + 1
    return true, "garment"
  end
  return true, "sew"
end

function M.stats(lv, st)
  local counts = { 0, 0, 0, 0 }
  local pairs = 0
  for i = 1, #lv.garments do
    local seq = st.seqs[i]
    for j = 1, #seq do
      counts[seq[j] + 1] = counts[seq[j] + 1] + 1
      if j > 1 and seq[j] == seq[j - 1] then
        pairs = pairs + 1
      end
    end
  end
  local distinct = 0
  for c = 1, 4 do
    if counts[c] > 0 then distinct = distinct + 1 end
  end
  local left = st.jar[1] + st.jar[2] + st.jar[3] + st.jar[4]
  return counts, pairs, distinct, left
end

function M.mission_ok(lv, st)
  local counts, pairs, distinct, left = M.stats(lv, st)
  local m = lv.mission
  if m == "quiet" then return st.clinks <= lv.param end
  if m == "gentle" then
    return st.clinks + st.undos <= lv.param
  end
  if m == "rainbow" then return distinct >= lv.param end
  if m == "thrifty" then return left >= lv.param end
  if m == "pairs" then return pairs >= lv.param end
  if m == "bold" then
    return counts[lv.param2 + 1] >= lv.param
  end
  return false
end

function M.mission_text(lv)
  local m = lv.mission
  if m == "quiet" then
    return "Mission: at most " .. lv.param .. " clink"
  elseif m == "gentle" then
    return "Mission: clinks + undos at most " .. lv.param
  elseif m == "rainbow" then
    return "Mission: sew all 4 colours"
  elseif m == "thrifty" then
    return "Mission: leave " .. lv.param .. " in the jar"
  elseif m == "pairs" then
    return "Mission: " .. lv.param .. " matching neighbours"
  elseif m == "bold" then
    return "Mission: sew " .. lv.param .. " "
      .. M.COLORS[lv.param2 + 1] .. " buttons"
  end
  return "Mission"
end

function M.score(lv, st)
  if not st.won then return 0 end
  local s = 150 + 10 * M.total_slots(lv)
    - 15 * st.clinks - 5 * st.undos
  if M.mission_ok(lv, st) then s = s + 150 end
  return math.max(10, s)
end

function M.stars(lv, st)
  if not st.won then return 0 end
  if st.clinks == 0 and M.mission_ok(lv, st) then
    return 3
  end
  if st.clinks <= 1 or M.mission_ok(lv, st) then
    return 2
  end
  return 1
end

-- Endless: cycle the 12 templates, rotate colours by wave,
-- clink limit shrinks each cycle. Bot sequence rotates too
-- (steps wraps mod 4, so rotation keeps every rule true).
function M.endless_wave(wave)
  local base = levels.LEVELS[(wave - 1) % 12 + 1]
  local cycle = math.floor((wave - 1) / 12)
  local rot = wave % 4
  local jar = { 0, 0, 0, 0 }
  for c = 0, 3 do
    jar[(c + rot) % 4 + 1] = base.jar[c + 1]
  end
  local seq = {}
  for i = 1, #base.bot_seq do
    seq[i] = string.char(string.byte("0")
      + (tonumber(base.bot_seq:sub(i, i)) + rot) % 4)
  end
  local garments = {}
  for i, g in ipairs(base.garments) do
    garments[i] = { rule = g.rule, slots = g.slots,
                    who = g.who, cloth = g.cloth }
  end
  return {
    n = base.n, limit = math.max(2, base.limit - cycle),
    mission = base.mission, param = base.param,
    param2 = (base.param2 + rot) % 4,
    bot_score = base.bot_score, bad_first = -1,
    jar = jar, bot_seq = table.concat(seq),
    garments = garments,
  }
end

return M
