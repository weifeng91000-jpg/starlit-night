extends SceneTree

const Summon = preload("res://summoning.gd")

func _init() -> void:
	var args := OS.get_cmdline_user_args()
	var input := FileAccess.open(args[0],FileAccess.READ)
	var output := FileAccess.open(args[1],FileAccess.WRITE)
	while input.get_position() < input.get_length():
		var cmd: Dictionary = JSON.parse_string(input.get_line())
		var result = Summon.run(cmd.op,cmd.data)
		output.store_line(JSON.stringify(result,"",false,true))
	output.close()
	quit()
