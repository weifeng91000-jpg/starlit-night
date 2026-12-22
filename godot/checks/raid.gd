extends SceneTree

const Raid = preload("res://crusade_combat.gd")

func _init() -> void:
	var path := OS.get_cmdline_user_args()[0]
	var samples: Array = JSON.parse_string(FileAccess.get_file_as_string(path))
	for i in range(samples.size()):
		var sample: Dictionary = samples[i]
		var actual: Variant = Raid.run(sample.op, sample.data)
		if JSON.parse_string(JSON.stringify(actual, "", false, true)) != sample.expected:
			printerr("raid sample ", i, " ", sample, " yielded ", actual)
			quit(1)
			return
	print("raid: ", samples.size(), " matched")
	quit()
