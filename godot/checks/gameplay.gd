extends SceneTree

const Rules = preload("res://game_rules.gd")

func _init() -> void:
	var args = OS.get_cmdline_user_args()
	var commands = JSON.parse_string(FileAccess.get_file_as_string(args[0]))
	var responses := []
	for packet in commands:
		var result = Rules.run(packet[0], packet[1])
		if result == null:
			print("missing command ",packet[0])
			quit(1)
			return
		responses.append(result)
	var output := FileAccess.open(args[1], FileAccess.WRITE)
	output.store_string(JSON.stringify(responses,"",false,true))
	output.close()
	quit(0)
