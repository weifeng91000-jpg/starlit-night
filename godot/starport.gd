extends Node

const GameRules = preload("res://game_rules.gd")
const Turns = preload("res://turns.gd")
@onready var duel = $Duel
var port
var receiver
var active := 0
var started := false

func _ready() -> void:
	if not OS.has_feature("web"):
		if ResourceLoader.exists("res://native/practice.gd"):
			var lab = load("res://native/practice.gd").new()
			add_child(lab)
			lab.begin(duel)
		return
	get_viewport().transparent_bg = true
	RenderingServer.set_default_clear_color(Color.TRANSPARENT)
	port = JavaScriptBridge.get_interface("StarportBridge")
	if port == null:
		push_error("Open Starport from its Web host.")
		return
	duel.beat.connect(_beat)
	duel.cached.connect(func(key, added): port.cache(key, added))
	receiver = JavaScriptBridge.create_callback(_command)
	Engine.max_fps = 12
	port.connectStage(receiver, Engine.get_version_info().string)

func _beat(id: int, kind: String) -> void:
	port.beat(active, id, kind)

func _command(args: Array) -> void:
	var packet = JSON.parse_string(args[0])
	if not packet is Dictionary:
		return
	var op: String = packet.op
	if op == "rule":
		var result = GameRules.run(packet.name, packet.data)
		port.outcome(packet.seq, JSON.stringify(result, "", false, true))
		return
	if op == "settle":
		port.outcome(packet.seq, JSON.stringify(Turns.settle(packet.frame)))
		return
	if op == "order":
		port.decision(packet.seq, Turns.permits(packet.frame, packet.order))
		return
	var key := int(packet.scene)
	if op == "show":
		active = key
		started = false
		Engine.max_fps = 60
		duel.open(packet)
		return
	if key != active:
		return
	match op:
		"resize": duel.layout(packet.box)
		"focus": duel.focus(packet.card)
		"pose": duel.pose(packet.name, packet.quiet)
		"texture":
			var buffer = port.take(packet.key)
			if buffer != null and JavaScriptBridge.is_js_buffer(buffer):
				duel.install(packet.key, JavaScriptBridge.js_buffer_to_packed_byte_array(buffer))
		"clash": duel.clash(packet)
		"cancel": duel.cancel(int(packet.serial))
		"hide":
			active = 0
			duel.hide_scene()
			Engine.max_fps = 12

func _process(_dt: float) -> void:
	if active != 0 and not started and duel.available():
		started = true
		port.presented(active)
