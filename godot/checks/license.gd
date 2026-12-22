extends SceneTree
func _init() -> void:
	var file := FileAccess.open(ProjectSettings.globalize_path("res://").path_join("../GODOT-LICENSE.txt"), FileAccess.WRITE)
	file.store_line(Engine.get_license_text())
	for entry in Engine.get_copyright_info():
		file.store_line("\n" + entry.name)
		for part in entry.parts:
			file.store_line("Files: " + ", ".join(part.files))
			file.store_line("Copyright: " + ", ".join(part.copyright))
			file.store_line("License: " + part.license)
	var licenses := Engine.get_license_info()
	for id in licenses:
		file.store_line("\n"+id+"\n"+licenses[id])
	file.close()
	quit()
