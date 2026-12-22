extends RefCounted
# Decisions are pure. The host supplies sampled rolls and catalog rows; no storage or audio in rules.
static func run(op: String, p: Dictionary) -> Variant:
	match op:
		"stars.starter":
			return p.options.has(p.id)
		"stars.equip":
			var next: Dictionary = p.equipped.duplicate()
			if p.item == "":
				next.erase(p.hero)
			elif p.owned.has(p.item):
				for key in next.keys():
					if next[key] == p.item: next.erase(key)
				next[p.hero] = p.item
			else:
				return {"ok":false}
			return {"ok":true,"equipped":next}
		"stars.loot":
			return {"outfit":p.outfit != "" and not p.outfits.has(p.outfit),
				"video":p.video != "" and not p.videos.has(p.video),
				"hero":p.first and p.gift>0 and not p.owned.has(p.gift)}
		"stars.odds":
			var ur_rate := 100 if int(p.noUR)>=int(p.rules.urLimit)-1 else int(p.rules.ur)
			var ssr_rate := 0 if ur_rate==100 else (100-ur_rate if int(p.srStreak)>=int(p.rules.highLimit)-1 else int(p.rules.ssr))
			return {"UR":ur_rate,"SSR":ssr_rate,"SR":100-ur_rate-ssr_rate}
		"stars.draw":
			var ur := int(p.noUR) >= int(p.rules.urLimit)-1 or float(p.roll)*100 < int(p.rules.ur)
			var high := int(p.srStreak) >= int(p.rules.highLimit)-1 or float(p.roll)*100 < int(p.rules.ur)+int(p.rules.ssr)
			var rank := "UR" if ur else ("SSR" if high else "SR")
			var ids: Array = p.pools[rank]
			var unseen: Array = ids.filter(func(id): return not p.owned.has(id))
			var pool: Array = unseen if not unseen.is_empty() and float(p.prefer) < float(p.rules.newBias) else ids
			var id := int(pool[clampi(floori(pool.size()*float(p.pick)),0,pool.size()-1)])
			return {"id":id,"isNew":not p.owned.has(float(id)),"noUR":0 if ur else int(p.noUR)+1,"srStreak":int(p.srStreak)+1 if rank=="SR" else 0}
		"stars.squad":
			var team := []
			for id in p.squad+p.owned:
				if p.owned.has(id) and not team.has(int(id)): team.append(int(id))
				if team.size() >= int(p.slots): break
			return team
		"stars.formation":
			return formation(p)
		"stars.stats":
			var hp := roundi(p.hp*(1+(p.level-1)*0.145)*(1+p.hpPct))
			var atk := roundi(p.atk*(1+(p.level-1)*0.135)*(1+p.atkPct))
			var spd := int(p.speed+p.bonus)
			return {"lv":int(p.level),"maxHp":hp,"atk":atk,"spd":spd,"power":roundi(hp*0.34+atk*3.9+spd*2+p.power)}
		"stars.relics":
			var unlocked := []
			for item in p.items:
				if p.owned.has(item.id): continue
				if item.start or (item.stage>0 and p.cleared.has(item.stage)) or (item.bond>0 and p.bond>=item.bond):
					unlocked.append(item.id)
			return unlocked
		"stars.bond":
			var available: bool = p.owned and not p.seen and (p.kind!="gift" or p.gifts>0)
			var xp := 0
			var bond := 0
			if available:
				match p.kind:
					"gift": xp=35; bond=5
					"date": xp=60; bond=4
					"story": xp=50; bond=4
					"touch": xp=0; bond=1
					"bonus": xp=15; bond=2
			return {"xp":xp,"bond":bond,"art":p.bond+bond>=10 or p.kind=="story","video":p.bond+bond>=20,"cost":1 if available and p.kind=="gift" else 0}
		"stars.victory":
			var abyss: bool = p.abyss
			var first: bool = not abyss and not p.cleared.has(p.id)
			var repeat := not abyss and not first
			var base := roundi(float(p.xp)*0.5) if repeat else int(p.xp)
			var extra := 1 if p.hard else 0
			var gifts := 3+int(p.bonusGifts) if abyss else (1 if repeat else (3 if p.boss else 2))
			return {"first":first,"tickets":(1 if repeat else int(p.tickets))+(int(p.bonusTickets) if abyss else 0),
				"gainXp":roundi(base*(1.5 if p.hard else 1.0)*(p.mult if abyss else 1.0)),
				"gainGifts":gifts+extra,"gainBond":(2 if abyss else (3 if first else 1))+extra,
				"earnedStars":1+int(p.alive)+int(p.round<=9)}
	return null

# Select a complete team, not three independent power scores. Retain stable order for ties.
static func formation(p: Dictionary) -> Array:
	var best := []
	var score := -1.0
	var rows: Array = p.rows
	if rows.size() <= 3:
		return rows.map(func(row): return int(row.id))
	for a in range(rows.size()-2):
		for b in range(a+1,rows.size()-1):
			for c in range(b+1,rows.size()):
				var team := [rows[a],rows[b],rows[c]]
				var value := 0.0
				var unique := {}
				var sustain := false
				var breaker := false
				for row in team:
					value += row.power + (p.weight if p.weak.has(row.element) else 0.0)
					unique[row.element] = true
					sustain = sustain or row.sustain
					breaker = breaker or row.breaker
				value += p.weight*(int(sustain)*1.8 + int(breaker)*1.4 + unique.size()*0.4)
				if value > score:
					score = value
					best = team.map(func(row): return int(row.id))
	return best
