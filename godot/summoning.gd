extends RefCounted

# One command per batch. Entropy comes from the host so a failed bridge can
# replay the *same* rolls in lightweight mode without spending tickets twice.
const RANKS := ["UR","SSR","SR"]
const MEMBERS := {"UR":[4],"SSR":[1,2,3],"SR":[5,6,7,8]}
const DEFAULTS := {"UR":5,"SSR":30,"SR":65}

static func run(op: String, data: Dictionary) -> Variant:
	match op:
		"summon.validate": return _valid(data.get("rates"))
		"summon.odds":
			var pool := data.duplicate()
			pool.owned = _ids(pool.owned)
			return _distribution(pool)
		"summon.draw": return _draw(data)
		"summon.receipt": return _receipt(data)
		"summon.tier": return _tier(data)
	return null

# JSON numbers arrive as floats. Array.has compares both type and value.
static func _ids(values: Array) -> Array:
	return values.map(func(value): return int(value))

static func _valid(rates: Variant) -> bool:
	if not rates is Dictionary:
		return false
	var total := 0.0
	for rank in RANKS:
		var raw = rates.get(rank)
		if not (raw is float or raw is int):
			return false
		var n := float(raw)
		if not is_finite(n) or n < 0 or n > 100 or absf(n * 100 - roundf(n * 100)) >= 1e-7:
			return false
		total += n
	return absf(total - 100.0) < 1e-7

static func _distribution(pool: Dictionary) -> Dictionary:
	var rates: Dictionary = pool.rates if _valid(pool.rates) else DEFAULTS
	if pool.noUR >= 19:
		rates = {"UR":100,"SSR":0,"SR":0}
	elif pool.srStreak >= 9:
		rates = {"UR":rates.UR,"SSR":roundf(10000 - rates.UR * 100) / 100.0,"SR":0}
	if pool.draws > 0 or pool.owned.size() == 8:
		return {"ids":MEMBERS,"rates":rates}
	# Campaign gifts may already have emptied a rarity before the first draw.
	var ids := {}
	var filtered := {}
	var total := 0.0
	for rank in RANKS:
		ids[rank] = []
		for id in MEMBERS[rank]:
			if not pool.owned.has(id):
				ids[rank].append(id)
		filtered[rank] = 0 if ids[rank].is_empty() else rates[rank]
		total += filtered[rank]
	for rank in RANKS:
		if total > 0:
			filtered[rank] = filtered[rank] * 100.0 / total
		else:
			filtered[rank] = ids[rank].size() * 100.0 / (8 - pool.owned.size())
	return {"ids":ids,"rates":filtered}

static func _draw(data: Dictionary) -> Variant:
	var bets: Array = data.rolls
	var pool: Dictionary = data.pool.duplicate(true)
	pool.owned = _ids(pool.owned)
	var count := bets.size() >> 1
	if count < 1 or count * 2 != bets.size() or pool.tickets < count:
		return null
	var entries := []
	for i in count:
		var odds := _distribution(pool)
		var pick := float(bets[i*2]) * 100.0
		var cutoff := 0.0
		var rank := ""
		for key in RANKS:
			if odds.rates[key] <= 0 or odds.ids[key].is_empty():
				continue
			rank = key
			cutoff += odds.rates[key]
			if pick < cutoff:
				break
		var group: Array = odds.ids[rank]
		var index := clampi(floori(float(bets[i*2+1]) * group.size()),0,group.size()-1)
		var id: int = group[index]
		var fresh: bool = not pool.owned.has(id)
		if fresh:
			pool.owned.append(id)
		else:
			var key := str(id)
			pool.copies[key] = pool.copies.get(key,0) + 1
		pool.tickets -= 1
		pool.draws += 1
		var row := {"id":id,"rank":rank,"fresh":fresh,"no":pool.draws}
		if pool.noUR >= 19:
			row.pity = "UR"
		elif pool.srStreak >= 9:
			row.pity = "SSR+"
		pool.srStreak = pool.srStreak + 1 if rank == "SR" else 0
		pool.noUR = 0 if rank == "UR" else pool.noUR + 1
		pool.history.push_front(row)
		if pool.history.size() > 40:
			pool.history.resize(40)
		entries.append(row)
	return {"pool":pool,"entries":entries}

# Derive individual reveal levels backwards from the already-committed total.
# Revealing cards out of order, skipping and restoring the result are read-only.
static func _receipt(data: Dictionary) -> Dictionary:
	var ranks := {"SR":0,"SSR":0,"UR":0}
	var fresh := 0
	var best := 0
	var score := -1
	var xp: Dictionary = data.totals.duplicate()
	var progress := []
	for i in range(data.rows.size()-1,-1,-1):
		var row: Dictionary = data.rows[i]
		ranks[row.rank] += 1
		fresh += int(row.fresh)
		var quality := 6 - RANKS.find(row.rank) * 2 + int(row.fresh)
		if quality >= score:
			best = i
			score = quality
		var key := str(int(row.id))
		var current := int(xp[key])
		var previous := maxi(0,current - (0 if row.fresh else 30))
		progress.push_front({"xp":current,"previous":previous})
		xp[key] = previous
	return {"counts":ranks,"best":best,"fresh":fresh,"xp":(data.rows.size()-fresh)*30,"progress":progress}

static func _tier(card: Dictionary) -> int:
	if not card.owned:
		return 0
	if card.get("crowned",false) or card.copies >= 3 or (card.trained and card.level >= 2):
		return 2
	return 1 if card.copies >= 1 or card.trained else 0
