extends RefCounted

# Decisions are per event. Rendering and animation sampling never cross the
# WebAssembly boundary on an animation frame or during pointer hover.
const HAIR = ["", "luna", "sea", "snow"]
const FIELD = ["", "hunt", "ocean", "spirit"]
const VEIL = ["", "chiffon", "mist", "crimson"]
const CLIPS = ["nod", "lean", "turn", "wave", "bow", "sway"]
const TEMPO = [1.56, 1.08, 1.0, 1.12, 1.0, 1.0]
const ACTIONS = ["head", "cheek", "shoulder", "offer", "heart", "waist"]
const MOODS = ["surprise", "wink", "smile", "smile", "shy", "laugh"]
const PHOTO = {"familiar":[1.365,1.4], "dance":[1.19,1.5], "bow":[1.24,1.18], "weapon":[1.22,1.65]}

static func available(id: int, look: String, won: bool) -> bool:
	return id >= 1 and id <= 3 and (look in ["field", "night"] or (id == 1 and look == "gala" and won))

static func parts(id: int, look: String) -> Array:
	# Bind the frame before its accessories. Each subsequent skin can reuse
	# joints from the previous packets, including the fox's ears.
	if not available(id, look, true):
		return []
	var packets := ["frame", "face" + str(id), HAIR[id]]
	if id == 2:
		packets.append("lily")
	if id == 3:
		packets.append("fox")
	packets.append(FIELD[id] if look == "field" else look)
	if look == "night":
		packets.append(VEIL[id])
	return packets

static func hit(data: Dictionary) -> int:
	var anchors: Array = data.zones.duplicate()
	var tags := range(anchors.size())
	for ear in data.get("ears", []):
		anchors.append(ear)
		tags.append(0)
	if data.has("extra"):
		anchors.append([data.extra[0], data.extra[1], 56, 61])
		tags.append(0 if data.extra[1] < data.headY else 3)
	var best := 1.52
	var zone := -1
	for i in anchors.size():
		var ellipse: Array = anchors[i]
		var dx: float = (float(data.x) - ellipse[0]) / float(ellipse[2])
		var dy: float = (float(data.y) - ellipse[1]) / float(ellipse[3])
		var score := dx * dx + dy * dy
		if score < best:
			best = score
			zone = tags[i]
	return zone

static func mesh_hit(mesh: String, x: float, y: float) -> int:
	var label := mesh.to_lower()
	if "ear" in label or "flower" in label or "lily" in label or y > 1.707 or (mesh in HAIR and y > 1.44):
		return 0
	if mesh == "face" or y > 1.49:
		return 1
	if absf(x) > 0.525:
		return 3
	if absf(x) > 0.116 and y > 1.305:
		return 2
	return 4 if y > 1.166 else 5

static func reaction(look: String, zone: int, turn: int) -> Dictionary:
	if zone < 0 or zone >= CLIPS.size():
		return {}
	var armed := zone == 3 and look == "field"
	return {
		"line": posmod(turn, 2) + 1,
		"clip": CLIPS[zone], "speed": TEMPO[zone],
		"sound": "magic" if zone in [0,5] else "page",
		"act": "weapon" if armed else ACTIONS[zone],
		"mood": "focus" if armed else MOODS[zone]
	}

static func camera(id: int, lens: String, act: String) -> Array:
	if lens == "face":
		return [1.573,0.72] if id == 3 else [1.56,0.586]
	if lens == "full":
		return [1.128,2.67] if act == "weapon" else [0.896,2.11]
	return PHOTO.get(act, [1.344,1.25] if id == 3 else [1.329,1.12])

static func run(op: String, data: Dictionary) -> Variant:
	var id := int(data.get("id", 0))
	var look := str(data.get("look", ""))
	match op:
		"wardrobe.available":
			return available(id, look, data.get("won", false))
		"wardrobe.parts":
			return parts(id, look)
		"wardrobe.hit":
			return hit(data)
		"wardrobe.mesh":
			return mesh_hit(data.mesh, data.x, data.y)
		"wardrobe.react":
			return reaction(look, int(data.zone), int(data.turn))
		"wardrobe.camera":
			return camera(id, data.lens, data.get("act", ""))
		"wardrobe.visitor":
			var tease: bool = data.act == "familiar" and data.age < 4.8
			var index := int(data.turn) % 2
			if tease:
				return {"tease":true, "line":index, "mood":"wink" if index else "laugh"}
			return {"tease":false, "line":2 if look == "gala" else 1 if look == "night" else 0, "mood":"smile"}
	return null
