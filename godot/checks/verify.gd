extends SceneTree

const Game = preload("res://game_rules.gd")
const Rules = preload("res://turns.gd")
var failed := 0
var passed := 0

func _init() -> void:
	_run.call_deferred()

func check(ok: bool, label: String) -> void:
	if ok:
		passed += 1
	else:
		if failed<4:
			push_error("FAIL "+label)
		failed += 1

func _run() -> void:
	var game = load("res://starport.tscn").instantiate()
	root.add_child(game)
	await process_frame
	var arena = game.get_node("Duel")
	var practice = game.get_child(1)
	var edges := 0
	for path in practice.book:
		for node in path.nodes:
			for action in node.moves:
				var next: Dictionary = path.nodes[int(action.target)]
				var result := Rules.settle(action.frame.duplicate(true))
				check(result.player.hp==next.hp and result.enemy.hp==next.enemy and (result.winner if result.winner else "")==next.winner,"score")
				edges += 1
	check(edges==356,"complete practice tree")
	check(arena.available(),"load native atlas")
	practice._pick(2)
	practice._power()
	practice._play()
	check(practice.locked,"windup")
	for i in 7:
		arena._process(0.21)
	check(not practice.locked and practice.book[0].nodes[practice.node].enemy==14,"windup hit")
	practice._pick(3)
	practice._play()
	for i in 7:
		arena._process(0.21)
	practice._pick(2)
	var plain := Rules.settle(practice._choice().frame.duplicate(true))
	check(plain.winner=="enemy" and plain.player.hp==6 and plain.enemy.hp==7,"plain loss")
	practice._power()
	practice._play()
	for i in 7:
		arena._process(0.21)
	var ending: Dictionary = practice.book[0].nodes[practice.node]
	check(ending.hp==6 and ending.enemy==5 and ending.winner=="player","boost win")
	practice._undo()
	check(practice.book[0].nodes[practice.node].turn==4,"undo")
	practice._start(1)
	practice._next(int(practice.book[1].nodes[0].swap))
	practice._pick(0)
	practice._play()
	for i in 7:
		arena._process(0.21)
	ending = practice.book[1].nodes[practice.node]
	check(ending.hp==1 and ending.enemy==0 and ending.winner=="player","one hp")
	var frame := {"phase":"play","count":2,"energy":2,"canPass":false,"canSwap":false}
	check(not Rules.permits(frame,{"type":"play","index":2}),"overflow")
	check(not Rules.permits(frame,{"type":"pass"}),"patrol")
	check(not Rules.permits(frame,{"type":"swap","index":0}),"repeat swap")
	check(not Rules.permits(frame,{"type":"play","index":-1}),"negative hand")
	check(not Rules.permits(frame,{"type":"play","index":1,"boost":true}),"energy")
	check(Rules.permits(frame,{"type":"play","index":1}),"ok")
	check(Rules.permits({"phase":"round"},{"type":"next"}),"next")
	var test_file := OS.get_cmdline_user_args()
	if not test_file.is_empty():
		var corpus := FileAccess.open(test_file[0],FileAccess.READ)
		while corpus.get_position()<corpus.get_length():
			var sample = JSON.parse_string(corpus.get_line())
			var result := Rules.settle(sample.input)
			# Round-trip exactly as the Web host does. 3 and 3.0 are the same JSON number.
			check(JSON.parse_string(JSON.stringify(result))==sample.expected,str(corpus.get_position()))
			var full = Game.run("combat.resolve",sample.combat)
			if failed==0 and JSON.parse_string(JSON.stringify(full))!=sample.expected:
				print("First divergence ",JSON.stringify(sample.combat), " expected ",JSON.stringify(sample.expected), " got ",JSON.stringify(full))
			check(JSON.parse_string(JSON.stringify(full))==sample.expected,"full attack "+str(corpus.get_position()))
	game.queue_free()
	await process_frame
	print("Starport Godot · ",passed," passed / ",failed," failed")
	quit(1 if failed else 0)
