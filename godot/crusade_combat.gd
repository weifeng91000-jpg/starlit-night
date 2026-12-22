extends RefCounted

# Raid commands are pure. The web host renders the returned state deltas and
# supplies the next public snapshot. No timers, model data or RNG cross here.
static func run(op: String, d: Dictionary) -> Variant:
	match op:
		"raid.reaction":
			var pair := [d.mark,d.hit]
			pair.sort()
			match "+".join(pair):
				"火+风": return "firestorm"
				"水+火": return "vaporize"
				"光+火": return "radiance"
				"光+风","光+水": return "aurora"
				"光+月": return "eclipse"
			return "corrosion"
		"raid.turn": return next_actor(d)
		"raid.intent": return next_intent(d)
		"raid.scale": return enemy_stats(d)
		"raid.damage": return health_delta(d)
		"raid.break": return guard_delta(d)
		"raid.hit": return attack(d)
		"raid.target": return select_target(d)
		"raid.counter": return retaliation(d)
		"raid.action": return resources(d)
		"raid.auto": return choose_skill(d)
		"raid.round": return refresh_round(d)
		"raid.support": return support_power(d)
		"raid.commander": return commander(d)
		"raid.focus": return focus_target(d)
	return null

static func next_actor(d: Dictionary) -> int:
	var best := -1
	for i in range(d.speeds.size()):
		if not d.speeds[i]: continue
		if d.first and i > d.active: return i
		if best < 0 or (not d.first and d.speeds[i] > d.speeds[best]):
			best = i
	return best

static func next_intent(d: Dictionary) -> Dictionary:
	var seq := [0, 1, 2]
	if d.trait in ["aphro", "queen"]:
		seq = [1, 3, 2, 3] if d.affix == "lust_mark" else ([2, 1, 3, 2] if d.enraged else [1, 3, 0, 2])
	elif d.trait == "fury" or d.enraged:
		seq = [2, 0, 2, 1]
	var next := (int(d.pos) + 1) % seq.size()
	return {"next": next, "index": seq[next]}

static func enemy_stats(d: Dictionary) -> Dictionary:
	var lv := int(d.recLv)
	if d.abyss:
		lv = maxi(lv, int(d.avgLv) + mini(12, int(d.clears)*2) + (3 if d.hard else 0))
	elif d.hard:
		lv = maxi(lv+2, int(d.avgLv)+2)
	elif d.avgLv > d.recLv+1:
		lv += roundi((d.avgLv-d.recLv)*0.94)
	var sync := 1.0
	if not d.abyss and d.avgLv > d.recLv+2:
		sync += d.relics * 0.06
	var hp: float = (1.0 + (lv-1)*0.145)/(1.0 + (d.recLv-1)*0.145)*sync
	var atk: float = (1.0 + (lv-1)*0.135)/(1.0 + (d.recLv-1)*0.135)*sync
	var depth := clampi(int(d.chapter)-1, 0, 3)
	return {
		"effLv": lv,
		"scaledStageHp": roundi(d.hp*hp*(1.24 if d.hard else 1.0)*(1.0+depth*0.09)),
		"scaledStageAtk": roundi(d.atk*atk*(1.16 if d.hard else 1.0)*(1.0+depth*0.15)),
		"toughBonus": 1 if d.hard or lv >= d.recLv + 8 else 0,
	}

static func health_delta(d: Dictionary) -> Dictionary:
	var absorbed := mini(d.shield, d.raw)
	var gate := maxi(1, roundi(d.maxHp * 0.42)) if d.gate else 0
	var remaining: int = d.hp - (d.raw-absorbed)
	var hp := maxi(gate, remaining)
	return {
		"hp": hp, "shield": d.shield-absorbed, "awaken": d.gate and remaining <= gate,
		"dealt": maxi(1, d.hp-hp+absorbed)
	}

# Starting in chapter 2 intact armor suppresses non-elemental direct hits.
# A matching weakness, an elemental detonation or the breaking hit bypasses it.
static func guard_delta(d: Dictionary) -> Dictionary:
	var shred := 0 if d.broken else mini(d.tough, d.extra + int(d.weak))
	var broke: bool = shred > 0 and d.tough == shred
	var defended: bool = not d.broken and d.tough > 0 and not broke and not d.reaction and not d.weak
	return {"actualShred": shred, "brokeNow": broke, "resistance": 15 * clampi(int(d.chapter)-1, 0, 3) if defended else 0}

static func attack(d: Dictionary) -> int:
	var armored: bool = not d.broken and d.tough > 0
	var wall := 1.0
	if armored:
		wall = (0.54 if d.armor else 0.68) * (0.86 if d.affix == "elem_spring" else 1.0)
	var collapse := 1.0
	if d.broken:
		collapse = 1.82 if d.armor else (1.65 if d.exposed else 1.55)
	var role := 1.0
	if d.role == "强袭" and (d.broken or d.finish):
		role = 1.22
	elif d.role == "破盾" and armored:
		role = 1.18
	var reaction: float = d.reaction * (1.55 if d.affix == "elem_spring" else 1.0) if d.reaction else 1.0
	var combo: float = 1.0 + minf(0.4, (d.combo-1)*0.05) if d.combo >= 2 else 1.0
	var total: float = d.atk * (1.22 if d.buff else 1.0) * d.mult * (1.35+d.bonus if d.weak else 1.0)
	total = total * wall * collapse * role * reaction
	if d.covered: total *= 0.85 if d.aoe else 0.64
	if d.vuln: total *= 1.25
	total *= combo
	if d.weak or d.vuln: total *= 1.0 + d.relic
	if d.ultimate: total *= 1.0 + d.ultBonus
	total *= 1.2 if d.speed >= 134 else (1.12 if d.speed >= 122 else 1.0)
	if d.awaken: total *= 1.18 if d.ultimate else 1.15
	total *= 1.0 - d.resistance/100.0
	var extra := roundi(d.atk * (1.25 if d.core else 0.98) * (1.25 if d.affix == "bare_vow" else 1.0)) if d.brokeNow else 0
	return maxi(1, roundi(total)) + extra

static func select_target(d: Dictionary) -> int:
	var best := 0
	for i in range(1, d.units.size()):
		var a: Dictionary = d.units[i]
		var other: Dictionary = d.units[best]
		if a.guard != other.guard:
			if a.guard: best = i
		elif d.hunt and not a.guard:
			if a.effective < other.effective: best = i
		elif a.hp > other.hp:
			best = i
	return best

static func retaliation(d: Dictionary) -> Dictionary:
	var detonate: bool = not d.parry and d.entangled and d.intent == "seduce"
	var status := 1.0
	if d.entangled and not d.parry:
		status = (1.42 if detonate else 1.15) + (0.15 if d.mark else 0.0)
	var total: float = d.atk * d.mult * (0.55 if d.splash else 1.0)
	if d.weakened: total *= 0.6 if d.aoe else 0.7
	if d.aegis: total *= 0.82
	total *= status
	if d.damaged and not d.parry: total *= 1.12
	var amount := maxi(12, roundi(total*d.scale))
	return {"detonate": detonate, "incoming": maxi(0, amount-d.shield), "shield": maxi(0, d.shield-amount)}

static func resources(d: Dictionary) -> Dictionary:
	if d.type in ["ult", "dualUlt"]:
		return {"sp": d.sp, "lust": d.refund, "overdrive": false}
	var basic: bool = d.type == "basic"
	var boosted: bool = d.boost and d.sp >= (1 if basic else 2)
	var change := (-1 if boosted else 1) if basic else (-2 if boosted else -1)
	var base := (40 if boosted else 28) if basic else (46 if boosted else 34)
	var gain := roundi((base + d.bonus) * ((1.6 if d.mark else 1.0) * (1.22 if d.damaged else 1.0)))
	return {"sp": mini(d.limit, d.sp+change), "lust": mini(100, d.lust+gain), "overdrive": boosted}

static func choose_skill(d: Dictionary) -> String:
	if d.dual: return "dualUlt"
	if d.skill == "heal" and d.sp and (d.cleanse or d.urgent): return "skill"
	if d.ready: return "ult"
	if not d.sp: return "basic"
	if d.skill == "heal": return "skill" if d.hurt or d.cleanse else "basic"
	if d.skill == "shield": return "skill" if d.shield else "basic"
	if d.skill == "aoe" and d.multi: return "skill"
	return "skill" if d.react or d.sp >= 2 or d.weak or d.skill == "break" else "basic"

static func refresh_round(d: Dictionary) -> Dictionary:
	var units := []
	var cooldown := {}
	for key in d.cooldown:
		cooldown[key] = maxi(0, d.cooldown[key]-1)
	for a in d.units:
		var barrier: bool = a.shield > 0 and a.shieldTurns > 0
		var status: bool = a.alive and a.entangled > 0
		var hp := int(a.hp)
		if a.alive and d.regen > 0:
			hp = mini(a.maxHp, hp + maxi(1, roundi(a.maxHp*d.regen)))
		units.push_back({
			"acted": not a.alive, "atkBuff": maxi(0, a.atkBuff-1), "spdBuff": maxi(0, a.spdBuff-1),
			"shieldTurns": a.shieldTurns-1 if barrier else 0,
			"shield": 0 if barrier and a.shieldTurns == 1 else a.shield, "hp": hp,
			"lust": mini(100, a.lust+25) if status else a.lust, "damaged": status or a.damaged,
			"entangled": a.entangled-1 if status else a.entangled,
		})
	return {"round": d.round+1, "cooldown": cooldown, "units": units}

static func support_power(d: Dictionary) -> int:
	match d.type:
		"heal": return roundi((d.atk*d.mult*0.72 + d.hp*0.11)*d.scale*d.boost)
		"shield": return roundi((d.atk*d.mult + d.hp*0.14)*d.scale*d.boost)
		"healAttack": return roundi((d.atk*1.45 + d.hp*0.22)*d.scale)
	return roundi((d.atk*1.6 + d.hp*0.18)*d.scale)

static func commander(d: Dictionary) -> String:
	if (d.hurt or d.needCleanse) and not d.cooldown.nectar: return "nectar"
	if d.dualSetupIdx >= 0 and not d.cooldown.caress: return "caress"
	if d.heavyCharging and not d.cooldown.incense: return "incense"
	if d.ready and not d.cooldown.caress: return "caress"
	return "incense" if not d.cooldown.incense else "hold"

static func focus_target(d: Dictionary) -> int:
	for e in d.enemies:
		if e.exposed or not e.heavy: continue
		if e.weak or d.skill == "break" or d.ready: return e.idx
		break
	if d.skill != "aoe":
		for e in d.enemies:
			if not e.exposed and e.front: return e.idx
	for e in d.enemies:
		if e.front and e.hp <= d.atk*2.6: return e.idx
	for e in d.enemies:
		if not e.exposed and e.weak: return e.idx
	return d.target
