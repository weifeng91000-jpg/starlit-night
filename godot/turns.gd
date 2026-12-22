extends RefCounted

# Only public turn information. Hidden hands, save data and RNG never cross the boundary.
static func permits(frame: Dictionary, command: Dictionary) -> bool:
	var kind: String = command.get("type", "")
	if kind == "next":
		return frame.phase == "round"
	if frame.phase != "play":
		return false
	if kind == "pass":
		return frame.get("canPass", true)
	if kind != "play" and kind != "swap":
		return false
	var index = command.get("index", -1)
	if not (index is int or index is float) or int(index) != index or index < 0 or index >= frame.count:
		return false
	if kind == "swap":
		return frame.canSwap and not command.has("boost")
	return not command.get("boost", false) or frame.energy == 3

static func duration(card: Dictionary, fast: bool) -> float:
	var long_cast: bool = card.get("kind", "") == "绝技" or bool(card.get("pair", 0))
	return (1.16 if long_cast else 1.01) * (0.5 if fast else 1.0)

# Abilities already resolved their element bonuses, sustain and board effects.
# Strike both sides simultaneously, then compare life, remaining shield and
# (for advanced tables) overkill. The active scene cannot inspect future draws.
static func settle(frame: Dictionary) -> Dictionary:
	var a: Dictionary = frame.player
	var b: Dictionary = frame.enemy
	a.blocked = 0 if b.pierce else mini(a.shield,b.attack)
	b.blocked = 0 if a.pierce else mini(b.shield,a.attack)
	for side in [a,b]:
		side.shield -= side.blocked
		side.reflected = mini(side.blocked,side.reflect)
		if side.reflected > 0:
			side.tags.append("反伤 %d" % side.reflected)
	a.damage = a.attack-b.blocked+a.reflected
	b.damage = b.attack-a.blocked+b.reflected
	if frame.twin:
		a.damage += 5
		a.tags.append("双星 直伤+5")
	if frame.margin:
		a.overkill = maxi(0,a.damage-b.hp)
		b.overkill = maxi(0,b.damage-a.hp)
	a.hp = maxi(0,a.hp-b.damage)
	b.hp = maxi(0,b.hp-a.damage)
	var winner = null
	if a.hp == 0 or b.hp == 0 or frame.finalBeat:
		var lead := int(a.hp-b.hp)
		if lead == 0:
			lead = int(a.shield-b.shield)
		if lead == 0 and frame.margin:
			lead = int(a.overkill-b.overkill)
		winner = "player" if lead >= 0 else "enemy"
	return {"player": a,"enemy": b,"winner": winner}
