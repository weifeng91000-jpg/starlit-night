extends RefCounted

static func run(op: String, d: Dictionary) -> Variant:
	match op:
		"trial.hit":
			if d.damage is String and d.damage=="finish": return d.hp
			return mini(d.hp - 1, roundi(d.damage*(1.0+d.bonus/100.0)) + (88 if d.ignite else 0))
		"trial.guard":
			var defend: bool = d.assisted and not d.caught and int(d.aid) in [2,3,6,8]
			return {"defend":defend, "life":d.life if defend else maxi(1,d.life-1)}
		"trial.weapon": return weapon(d)
		"trial.result":
			var clear: bool = d.left==0
			return {"won":clear and (d.id!=2 or d.healing>=5),
				"end":clear or d.moves>=d.limit or (int(d.id) in [5,6] and d.left<2)}
	return null

# The renderer consumes this list in order so a previous burn may hit before
# a new strike. Each tuple is [target, damage].
static func weapon(d: Dictionary) -> Dictionary:
	var i := int(d.index)
	var hp: Array = d.hp
	var hits := []
	var result := {"hits":hits,"healing":d.healing,"burn":d.burn,"chain":d.chain}
	match int(d.id):
		1:
			if i==d.enemy: hits.append([i,1])
			else: result.miss = true
		2:
			for j in hp.size():
				if absi(j-i)<=1 and hp[j]:
					result.healing = mini(5,result.healing+1)
					hits.append([j,2 if j==i else 1])
		3:
			for j in range(i,i-i%3+3): hits.append([j,1])
		4:
			result.burn = []
			for n in d.burn:
				hits.append([n,2])
				hp[int(n)] -= 2
			hits.append([i,3])
			for j in [i-1,i+1]:
				if j>=0 and j<hp.size() and hp[j]>0: result.burn.append(j)
		5:
			for j in hp.size():
				var amount := 0
				for n in d.marked:
					if j==n:
						amount = 2
						break
					if absi(j-int(n))==1: amount += 1
				hits.append([j,amount])
		6:
			hits.append([d.reflecting,1])
			hits.append([i,1])
		7:
			hits.append([i,d.chain])
			if hp[i]<=d.chain: result.chain += 1
		8:
			if d.wave<0.5: hits.append([i,1])
			else:
				for j in hp.size(): hits.append([j,3 if d.wave==1 else 2])
	return result
