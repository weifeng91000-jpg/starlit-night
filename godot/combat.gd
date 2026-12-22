extends RefCounted
const Turns = preload("res://turns.gd")
const STRONG = {"水":"火光","火":"光风","光":"风月","风":"月水","月":"水火"}
const CHAIN = {"水":"回潮 · 治疗+3","火":"燎原 · 攻+3","光":"辉铠 · 盾+3","风":"掠阵 · 攻+2，蓄势+1","月":"映月 · 攻+2并穿盾"}

static func run(op: String, d: Dictionary) -> Variant:
	match op:
		"combat.resolve": return resolve(d)
		"combat.think": return decide(d)
		"combat.flow": return flow(d)
		"combat.draw": return mini(int(d.remaining),mini(6-int(d.hand),6 if d.open else 3))
		"combat.round":
			var wins := int(d.wins)+1
			return {"wins":wins,"done":d.single or wins>=2}
		"combat.draft": return draft(d)
		"combat.harbor": return harbor(d)
	return null

static func flow(d: Dictionary) -> String:
	match d.event:
		"route": return {"play":"choose","round":"interval","done":"finished"}.get(d.phase,"detached")
		"issue": return "committing" if d.state in ["choose","interval"] else d.state
		"commit": return "windup" if d.clash else "resume"
		"strike": return "recovery" if d.state == "windup" else d.state
		"end": return "resume" if d.state in ["windup","recovery"] else d.state
	return d.state

# Candidates contain aggregate scores against public replies. No hidden draws.
static func decide(d: Dictionary) -> Dictionary:
	var ranked: Array = d.rated
	var top: Dictionary = ranked[0]
	var low: Dictionary = ranked[-1]
	var lost := ranked.all(func(c): return c.best < -35)
	var behind: bool = not d.wins and d.turn >= 3 and d.deficit > 0
	if d.advanced:
		if d.swap and d.master and d.turn == 4 and ranked.size()==1 and top.best < -35:
			return {"type":"swap","index":0}
		if d.swap and ranked.size()>1 and (top.score < -5 or (top.score-low.score >= 5 and d.cost < 10)):
			return {"type":"swap","index":low.index}
		if not d.single and behind and (lost or top.score < -32):
			return {"type":"pass"}
	elif d.stage > 2:
		if behind and (lost or (d.deficit > 10 and top.score < -9)):
			return {"type":"pass"}
		if d.swap and ranked.size()>=2 and ((d.turn>=3 and top.score < -4) or (d.turn<=2 and top.score-low.score >= 4 and d.cost<9)):
			return {"type":"swap","index":low.index}
	return {"type":"play","index":top.index}

static func add_stats(a: Dictionary, buff: Dictionary) -> void:
	for stat in ["attack","shield","charge","reflect","heal"]:
		a[stat] += buff.get(stat,0)
	if buff.get("pierce",false): a.pierce = true

static func prepare(me: Dictionary, other: Dictionary, turn: int, boss: int, field: int) -> Dictionary:
	var m: Dictionary = me.card
	var foe: Dictionary = other.card
	var tags := []
	var chain: bool = me.last != "" and me.last != m.element
	var a := {"attack":m.attack+me.charge,"damage":0,"shield":me.shield+m.shield,"heal":m.heal,
		"charge":m.get("charge",0),"reflect":m.get("reflect",0),"pierce":bool(m.get("pierce",false)),
		"blocked":0,"reflected":0,"tags":tags}
	if me.charge: tags.append("蓄势 +%d"%me.charge)
	if STRONG[m.element].contains(foe.element):
		a.attack += 3
		tags.append("克制 +3")
	if chain:
		tags.append(CHAIN[m.element])
		match m.element:
			"水": a.heal += 3
			"火": a.attack += 3
			"光": a.shield += 3
			"风":
				a.attack += 2
				a.charge += 1
			"月":
				a.attack += 2
				a.pierce = true
	if me.has("harmony"):
		add_stats(a,me.harmony)
		tags.push_front(me.caption)
	for bonus in [["hunt",other.hp < other.maxHp,"追击"],["burst",me.charge,"爆发"],["finish",turn==4,"终击"],["riposte",foe.shield,"破阵"]]:
		if bonus[1] and m.get(bonus[0],0):
			a.attack += m[bonus[0]]
			tags.append("%s +%d"%[bonus[2],m[bonus[0]]])
	match boss:
		5 when turn==3:
			a.attack += 3
			tags.append("焚灯 +3")
		10 when turn>=3:
			a.heal += 2
			tags.append("溺歌 恢复2")
		15 when other.hp<=13:
			a.attack += 3
			tags.append("猎杀 +3")
		20: a.reflect += 2
		25 when turn%2==1:
			a.shield += 2
			tags.append("圣铠 盾+2")
		30 when chain:
			a.attack += 2
			tags.append("噬星 +2")
	if m.get("pierce",false) and not (chain and m.element=="月"): tags.append("穿盾")
	var reduced: bool = me.spend and STRONG[foe.element].contains(m.element)
	var surplus: bool = m.get("venue",0)==32 or field==10
	if me.spend:
		var buff: Dictionary = me.boost[int(reduced)]
		tags.append(("强化受克 · " if reduced else "星能 · ")+buff.label)
		if buff.has("heal") and not surplus:
			var extra := maxi(0,buff.heal-maxi(0,me.maxHp-me.hp-a.heal))
			a.shield += extra
			if extra: tags.append("转盾 +%d"%extra)
		add_stats(a,buff)
	if surplus:
		var extra := maxi(0,me.hp+a.heal-me.maxHp)
		a.shield += extra
		if extra: tags.append(("满潮 盾+" if field==10 else "和声 盾+")+str(extra))
	a.heal = mini(me.maxHp-me.hp,a.heal)
	a.hp = me.hp+a.heal
	if me.has("energy"):
		a.energy = mini(3,(0 if me.spend else me.energy)+(2 if chain else 1))
		a.spent = me.spend
		a.power = (1 if reduced else 2) if me.spend else 0
	match field:
		5 when me.charge and not a.pierce:
			a.pierce = true
			tags.append("引火 穿盾")
		15 when a.charge and chain:
			a.shield += a.charge
			tags.append("借风 盾+%d"%a.charge)
		25 when foe.shield and a.pierce and foe.get("venue",0)!=38:
			a.pierce = false
			tags.append("守誓 阻止穿盾")
		30 when other.last==m.element:
			a.energy = 3
			tags.append("回环 星能回满")
	return a

static func illuminate(lights: Array, me: Dictionary, other: Dictionary, a: Dictionary) -> void:
	var m: Dictionary = me.card
	var lit := {"bow":m.get("charge",0),"tide":a.heal>0,"edge":not m.shield and other.card.shield>0,
		"guard":m.shield>=3,"ember":me.last==m.element,"echo":other.last==m.element,"moon":a.pierce,"star":me.spend}
	a.lit = []
	for lamp in lights:
		if lit[lamp.id]:
			a[lamp.stat] += lamp.amount
			a.tags.append(lamp.tag)
			a.lit.append(lamp.id)

static func resolve(d: Dictionary) -> Dictionary:
	var field := int(d.stage) if d.master else 0
	var p := prepare(d.player,d.enemy,d.turn,0,field)
	var e := prepare(d.enemy,d.player,d.turn,d.stage,field)
	var m: Dictionary = d.player.card
	var foe: Dictionary = d.enemy.card
	if field==20 and m.element==foe.element:
		var temp = e.shield
		e.shield = p.shield
		p.shield = temp
		p.tags.append("易位 得盾%d"%p.shield)
		e.tags.append("易位 得盾%d"%e.shield)
	if d.has("lights"):
		illuminate(d.lights,d.player,d.enemy,p)
		illuminate(d.lights,d.enemy,d.player,e)
	var venue := int(m.get("venue",0))
	match venue:
		8 when e.attack>=10:
			e.attack -= 5
			p.tags.append("同舟 敌攻−5")
		13 when d.turn==3:
			var cut := mini(5,e.attack)
			e.attack -= cut
			p.tags.append("错拍 敌攻−%d"%cut)
			if e.charge: p.tags.append("打断蓄势")
			e.charge = 0
		38 when e.pierce:
			e.pierce = false
			p.attack += 5
			p.tags.append("识破 攻+5")
			e.tags.append("穿盾失效")
	return Turns.settle({"player":p,"enemy":e,"finalBeat":d.turn==4,"margin":d.margin,
		"twin":venue==18 and STRONG[m.element].contains(foe.element)})

# Compare each available pick with the best remaining pick for the opponent.
static func grade(card: Dictionary, opposition: Array) -> float:
	var edge := 0
	for element in opposition:
		if STRONG[card.element].contains(element): edge += 1
		elif STRONG[element].contains(card.element): edge -= 1
	return card.power + 3.0*edge/opposition.size()

static func draft(d: Dictionary) -> int:
	var best := -INF
	var choice := -1
	var cards: Array = d.offer
	for i in cards.size():
		var cost := 0.0
		if cards.size()==3:
			cost = maxf(grade(cards[(i+1)%3],d.mine),grade(cards[(i+2)%3],d.mine))
		var score := grade(cards[i],d.theirs) - 0.7*cost
		if score>best:
			best=score
			choice=i
	return choice

static func harbor(d: Dictionary) -> Dictionary:
	var a: Array = d.player.towers
	var b: Array = d.enemy.towers
	var hp_a := int(a[0].hp+a[1].hp)
	var hp_b := int(b[0].hp+b[1].hp)
	if d.beat<=8 and hp_a>0 and hp_b>0: return {"winner":null}
	var lead := int(a[0].hp>0)+int(a[1].hp>0)-int(b[0].hp>0)-int(b[1].hp>0)
	if lead==0: lead = hp_a-hp_b
	if lead==0: lead = int(a[0].shield+a[1].shield-b[0].shield-b[1].shield)
	if lead==0 and d.has("tiebreak"): lead = int(d.tiebreak.player-d.tiebreak.enemy)
	return {"winner":"player" if lead>0 else "enemy" if lead<0 else "draw"}
