extends RefCounted

static func run(op: String, d: Dictionary) -> Variant:
	match op:
		"journey.clear":
			var first: bool = d.win and d.stage==d.cleared+1
			return {"first":first,"tickets":d.tickets if first else int(d.win and d.boss)}
		"journey.promote": return promote(d)
		"journey.event":
			var first: bool = d.win and d.first
			var amount: int = {"harbor":45,"crown":40,"draft":30,"spar":20}[d.kind]
			return {"win":d.win,"first":first,"xp":amount if first else (12 if d.win else 0),
				"tickets":(2 if d.kind in ["harbor","crown"] else 1) if first else 0,"bond":int(first)}
		"journey.patrol":
			var bonus := 2 if d.fresh>0 and d.lamps+d.fresh==d.total else 0
			return {"tickets":maxi(0,d.wins-1)+bonus,"bonus":bonus,"xp":d.wins*12,"bond":int(d.wins>=2)}
		"journey.award":
			if d.claimed or not d.complete: return {"tickets":0,"xp":0}
			return {"tickets":1,"xp":50 if d.kind=="practice" else 0}
		"journey.journal":
			var goals := []
			var ready := 0
			for item in d.goals:
				var complete: bool = item.value>=item.target
				if complete and not item.claimed: ready += 1
				goals.append({"complete":complete,"value":mini(item.value,item.target),"claimed":item.claimed})
			return {"goals":goals,"ready":ready}
		"journey.checkpoint":
			if d.preview: return "preview"
			if not d.readable or not d.baseline: return "blocked"
			return "write"
	return null

static func promote(d: Dictionary) -> Dictionary:
	var amount: int = (70 if d.boss else 45) if d.first else (20 if d.boss else 12)
	var bond := 2 if d.first else 1
	var recruit: bool = d.first and d.stage==3
	var bonus := []
	if recruit: bonus.append("绯雪已结契 · 另赠契约信 × 1" if d.owned else "结契 SSR · 绯雪")
	if d.first and d.stage==5: bonus.append("解锁伙伴援护")
	var growth := []
	for member in d.team:
		var skill := 2 if member.learned else 0
		var start := int(member.xp + 30*member.copies)
		growth.append({"id":member.id,"from":start,"to":start+amount,"bonus":skill,
			"learned":member.learned,"bond":member.bond+bond+skill})
	return {"xp":amount,"bond":bond,"growth":growth,"bonus":bonus,"dispatch":d.first and d.boss,
		"join":recruit and not d.owned,"tickets":d.tickets+int(recruit and d.owned)}
