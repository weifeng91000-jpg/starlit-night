extends SceneTree

const Wardrobe = preload("res://wardrobe.gd")

func _init() -> void:
	var samples: Array = JSON.parse_string(FileAccess.get_file_as_string(OS.get_cmdline_user_args()[0]))
	for sample in samples:
		var result = Wardrobe.run(sample.op, sample.data)
		if JSON.parse_string(JSON.stringify(result, "", false, true)) != sample.expected:
			printerr(sample, " yielded ", result)
			quit(1)
			return
	print("wardrobe: ", samples.size())
	quit()
