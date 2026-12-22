extends RefCounted
# Pure decisions. Browser owns text, pictures, audio and the save transaction.
# Each command receives just the facts needed for this step of one invitation.

static func run(op: String, data: Dictionary) -> Variant:
	match op:
		"story.visit": return _visit(data)
		"story.lines": return _lines(data)
		"story.exit": return _exit(data)
		"story.return":
			match int(data.id):
				1: return 5 if data.get("item") == "灯" else 6
				2: return 32
				3: return 38
		"story.win":
			return {"tickets": 4, "xp": 100, "support": 50, "bond": 5} if not data.won else {}
		"story.dawn":
			return {"tickets": 0 if data.dawn else 5, "xp": 0 if data.known else 50,
				"bond": 0 if data.known else 15, "equip": not data.replay or not data.equipped}
		"story.date":
			return {"allowed": not data.replay or data.known,
				"bond": 3 if data.choice and not data.replay and not data.known else 0}
		"story.special": return data.bond >= 12 or data.cleared >= 2
		"story.trial": return _trial(data)
		"story.night": return 0 if data.known else 6
		"story.echo":
			return data.cleared >= 5 or data.dawn or data.ending or data.album or data.letter
		"story.duet":
			var fresh: bool = not data.lead in data.heard
			return {"fresh": fresh, "bond": 3 if fresh and data.heard.is_empty() else 0}
	return null

static func _visit(d: Dictionary) -> Dictionary:
	var page := int(d.page)
	var last := int(d.last)
	var venue := int(d.venue)
	if d.is_venue or page == 7:
		venue = page if d.is_venue else 0
		last = 0
	if d.is_ending:
		last = page
	if page in [24, 25]:
		last = 22
	var next := {"last": last, "venue": venue}
	if page in [35, 41]:
		next.ending = {33:"舞台", 34:"盐泉", 39:"烟花", 40:"月见"}.get(last)
	if not d.quiet and page in [3, 30, 36, 7, 32, 38] and d.get("note") != d.get("heard"):
		next.echo = d.get("note")
	return next

# The screenplay uses ! for a time or prompt cue, * for narration,
# and speaker|text for dialogue or a conditional memory.
static func _lines(d: Dictionary) -> Dictionary:
	var page := int(d.page)
	var rows: Array = d.lines
	var at: String = d.time
	var lines := []
	var answer = d.get("picked")
	var result := {"lines": lines}
	if d.get("echo"):
		lines.append({"who": d.name, "t": d.echo, "time": at})
	var i := 0
	while i < rows.size():
		var index := i
		var row: String = rows[i]
		i += 1
		if row.begins_with("!"):
			if "翌日" in row or "夜深" in row:
				at = ("翌日 " if "翌日" in row else "") + row.get_slice("/", 1).strip_edges()
			elif d.get("options"):
				if d.quiet and page in [23, 34, 40]:
					if answer == null and d.pos >= lines.size():
						result.picked = 1
					answer = 1
				if answer == null:
					lines.append({"who":d.name, "t":lines.back().t, "time":at,
						"prompt":true, "choices":d.options})
				else:
					lines.append({"who":"", "t":rows[i+int(answer)].get_slice("|",1), "time":at})
				i += 2
			continue
		if index == 0 and page == 38:
			lines.append({"who":"", "t":d.masks[0 if d.get("first") == "右" else 1], "time":at})
		if d.quiet and d.has("soft") and d.soft.has(str(index)):
			row = d.soft[str(index)]
			if row.is_empty():
				continue
		if row.begins_with("*"):
			lines.append({"who":"", "t":row.substr(1), "time":at})
			continue
		var speaker := row.get_slice("|",0)
		if speaker in d.conditions:
			if not speaker in d.flags:
				continue
			speaker = ""
		var line := row.get_slice("|",1)
		if not line.is_empty():
			lines.append({"who":speaker, "t":line, "time":at})
	return result

static func _exit(d: Dictionary) -> Dictionary:
	var page := int(d.page)
	if page in [3,30,36]:
		return {"action":"prep"}
	if page in [35,41,11,12,16,17,21,24,25]:
		return {"action":"assist"}
	if page in [33,34,39,40]:
		return {"action":"tomorrow", "page":35 if page < 36 else 41}
	var links := []
	for link in d.links:
		if not d.quiet or link[0] != 23:
			links.append(link)
	return {"action":"links", "links":links}

static func _trial(d: Dictionary) -> Dictionary:
	var p: Dictionary = d.play.duplicate()
	var result := {"play":p, "done":false}
	if d.value is String and d.value == "help":
		p.help = true
		result.done = true
		return result
	var n := int(d.value)
	match int(d.id):
		1:
			p.turns = p.get("turns",0) + 1
			p.step = posmod(int(p.step)+n, 8)
			result.done = p.step == d.target
		2:
			var notes: Array = d.target
			if d.value is String and d.value == "listen":
				result.chime = notes
				return result
			result.chime = [n]
			p.error = n != notes[int(p.step)]
			if p.error:
				p.step = 0
				p.wrong += 1
			else:
				p.step += 1
			result.done = p.step == notes.size()
		3:
			result.done = n == d.target
			if not result.done:
				p.wrong = int(p.wrong) | (1 << n)
	return result
