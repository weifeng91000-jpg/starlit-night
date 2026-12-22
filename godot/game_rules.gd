extends RefCounted

# Stateless boundary. A command returns a result, never writes a save or starts a second action.
const Constellation = preload("res://constellation.gd")
const CrusadeCombat = preload("res://crusade_combat.gd")
const Summoning = preload("res://summoning.gd")
const Romance = preload("res://romance.gd")
const Wardrobe = preload("res://wardrobe.gd")
const Journey = preload("res://journey.gd")
const Trials = preload("res://trials.gd")
const Combat = preload("res://combat.gd")

static func run(op: String, data: Dictionary) -> Variant:
	match op.get_slice(".", 0):
		"stars": return Constellation.run(op, data)
		"raid": return CrusadeCombat.run(op, data)
		"summon": return Summoning.run(op, data)
		"story": return Romance.run(op, data)
		"wardrobe": return Wardrobe.run(op, data)
		"journey": return Journey.run(op, data)
		"trial": return Trials.run(op, data)
		"combat": return Combat.run(op, data)
	return null
