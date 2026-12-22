extends Control

const Rules = preload("res://turns.gd")
const GOLD := Color("fddba3")
const TEXT := Color("ecf2ff")
const MINT := Color("73e0d3")
const HEROES := ["战术","紫弦","璃歌","绯雪"]
const ORB := {"水":Color("6edfff"),"月":Color("ceb0ff"),"风":Color("88f5c4")}
var font: Font
var arena
var book: Array
var route := 0
var node := 0
var index := -1
var boosted := false
var locked := false
var destination := -1
var counter := 0
var backdrop: Texture2D
var controls := Control.new()
var previous: Array[int] = []
var source := ProjectSettings.globalize_path("res://").path_join("../assets/")

func begin(stage) -> void:
	arena = stage
	arena.beat.connect(_hit)
	if DisplayServer.get_name() == "headless":
		font = ThemeDB.fallback_font
	else:
		var system := SystemFont.new()
		system.font_names = PackedStringArray(["PingFang SC","Microsoft YaHei","Noto Sans CJK SC","Heiti SC","Arial Unicode MS"])
		font = system
	get_window().content_scale_size = Vector2i(1100,670)
	get_window().content_scale_mode = Window.CONTENT_SCALE_MODE_CANVAS_ITEMS
	get_window().content_scale_aspect = Window.CONTENT_SCALE_ASPECT_KEEP
	size = Vector2(1100,670)
	mouse_filter = MOUSE_FILTER_IGNORE
	controls.size = size
	controls.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(controls)
	var image := Image.load_from_file(source+"port0.jpg")
	if image:
		backdrop = ImageTexture.create_from_image(image)
	book = JSON.parse_string(FileAccess.get_file_as_string("res://native/hands.json"))
	move_to_front()
	arena.z_index = 1
	controls.z_index = 2
	_start(0)

func _draw() -> void:
	draw_rect(Rect2(0,0,1100,670),Color("101629"))
	if backdrop:
		draw_texture_rect(backdrop,Rect2(0,-80,1100,630),false,Color(0.57,0.63,0.85,0.66))
	draw_rect(Rect2(0,0,1100,97),Color("0e132cd9"))
	draw_rect(Rect2(0,368,1100,302),Color("14192ef5"))
	for y in [97,368,590]:
		draw_line(Vector2(40,y),Vector2(1060,y),Color("d9b89166"))
	for x in [44,1056]:
		draw_circle(Vector2(x,368),3,GOLD)

func _start(id: int) -> void:
	if locked:
		return
	route = id
	previous.clear()
	node = 0
	_show_hand()

func _image(key: String) -> void:
	if not arena.textures.has(key):
		arena.install(key, FileAccess.get_file_as_bytes(source+key+".webp"))

func _show_hand() -> void:
	var path: Dictionary = book[route]
	var frame: Dictionary = path.nodes[node]
	index = -1
	boosted = false
	var opponent := "foe%d" % path.stage
	arena.open({"front":opponent,"box":{"x":576,"y":230,"left":291,"base":234,"r":128,"k":1.2},
		"boss":true,"hue":frame.hue,"charge":frame.charge,"shield":frame.shield})
	_image(opponent)
	for n in path.team:
		_image(arena.ARMS[int(n)])
	for key in frame.cards:
		_image(key.symbol)
	_refresh()

func _label(content: String,x:int,y:int,w:int,h:int,pt:int,tint:=TEXT,center:=true) -> void:
	var label := Label.new()
	label.position = Vector2(x,y)
	label.size = Vector2(w,h)
	label.text = content
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER if center else HORIZONTAL_ALIGNMENT_LEFT
	label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	label.add_theme_font_override("font",font)
	label.add_theme_font_size_override("font_size",pt)
	label.add_theme_color_override("font_color",tint)
	label.add_theme_color_override("font_shadow_color",Color("071024"))
	controls.add_child(label)

func _button(title: String,x:int,y:int,w:int,h:int,act: Callable,active:=false,blocked:=false,tint:=GOLD) -> Button:
	var btn := Button.new()
	btn.size = Vector2(w,h)
	btn.position = Vector2(x,y)
	btn.text = title
	btn.disabled = blocked or locked
	btn.add_theme_font_override("font",font)
	btn.add_theme_font_size_override("font_size",17)
	for state in ["normal","hover","focus","pressed","disabled"]:
		var style := StyleBoxFlat.new()
		style.set_corner_radius_all(9)
		style.set_border_width_all(2 if active else 1)
		style.border_color = Color(tint,0.3 if blocked else (0.99 if active or state!="normal" else 0.46))
		style.bg_color = Color("37305a" if active else ("293a56" if state=="hover" else "1e2741"))
		btn.add_theme_stylebox_override(state,style)
		btn.add_theme_color_override("font_"+("" if state=="normal" else state+"_")+"color",Color(tint,0.43 if blocked else 1.0))
	btn.pressed.connect(act)
	controls.add_child(btn)
	return btn

func _pick(which: int) -> void:
	if locked:
		return
	index = which
	arena.focus(book[route].nodes[node].cards[index])
	_refresh()

func _choice() -> Dictionary:
	for opt in book[route].nodes[node].moves:
		if opt.index == index and opt.boost == boosted:
			return opt
	return {}

func _power() -> void:
	boosted = not boosted
	_refresh()

func _play() -> void:
	var opt := _choice()
	if locked or opt.is_empty():
		return
	var hand: Dictionary = book[route].nodes[node]
	if not Rules.permits({"phase":"play","count":hand.cards.size(),"energy":hand.energy},
		{"type":"play","index":index,"boost":boosted}):
		return
	locked = true
	destination = int(opt.target)
	counter += 1
	var card: Dictionary = hand.cards[index]
	arena.clash({"serial":counter,"card":card,"fast":false,"ultimate":boosted or card.kind=="绝技"})
	_refresh()

func _hit(id: int, step: String) -> void:
	if not locked or counter != id or step!="end":
		return
	locked = false
	_next(destination)

func _next(target: int) -> void:
	if target<0 or locked:
		return
	previous.append(node)
	node = target
	_show_hand()

func _undo() -> void:
	if previous.is_empty() or locked:
		return
	node = previous.pop_back()
	_show_hand()

func _refresh() -> void:
	for child in controls.get_children():
		controls.remove_child(child)
		child.queue_free()
	var path: Dictionary = book[route]
	var f: Dictionary = path.nodes[node]
	var finished: bool = f.winner!=""
	_label("星港长夜    /    决胜局",42,15,480,36,25,GOLD,false)
	_label("第 3 局    ·    第 %d 拍    /    4     ·     %s" % [f.turn,path.boss],44,53,550,30,16,TEXT,false)
	for k in 2:
		_button(book[k].name,748+159*k,26,148,45,_start.bind(k),route==k)
	_label("我方生命",47,134,144,32,18,MINT)
	_label("%d" % f.hp,47,168,144,63,46)
	_label("星能   %d / 3" % f.energy,47,235,144,40,18,GOLD)
	_label(path.boss,815,133,220,34,21,GOLD)
	_label("%d" % f.enemy,815,168,220,63,46)
	_label("敌方意图   ·   "+f.foe if not finished else "战斗结束",792,234,266,40,18)
	if finished:
		_label("远征胜利" if f.winner=="player" else "惜败",42,389,1016,84,35,GOLD)
		_label("生命   %d    比    %d      ·      可撤回上一拍，尝试另一种选择。" % [f.hp,f.enemy],45,462,1010,53,20)
		_button("再战一局",454,520,192,47,_start.bind(route),true)
	else:
		var msg := "选择一张牌，预览本拍的攻防结果。"
		if route==1 and f.swap>=0:
			msg = "牌堆还剩两张。上一局换下的「踏枝」在牌底。"
		if index>=0:
			var predicted := Rules.settle(_choice().frame.duplicate(true))
			msg = "%s    ·    %s       我方生命 %d → %d    敌方生命 %d → %d" % [f.cards[index].name,f.cards[index].desc,f.hp,predicted.player.hp,f.enemy,predicted.enemy.hp]
		_label(msg,35,374,1030,52,18,GOLD)
		for i in f.cards.size():
			var card: Dictionary = f.cards[i]
			var x: int = 550-99*f.cards.size()+198*i
			var text := "%s · %s\n%s\n攻 %d   盾 %d   疗 %d" % [HEROES[int(card.hero)],card.element,card.name,card.attack,card.shield,card.heal]
			var b := _button(text,x,428,188,145,_pick.bind(i),index==i,false,ORB[card.element])
			b.icon = arena.textures.get(card.symbol)
			b.icon_alignment = HORIZONTAL_ALIGNMENT_CENTER
			b.vertical_icon_alignment = VERTICAL_ALIGNMENT_TOP
			b.expand_icon = true
			b.add_theme_constant_override("icon_max_width",57)
		_button("换牌",548,606,115,45,_next.bind(int(f.swap)),false,f.swap<0)
		_button("已强化" if boosted else "强化",675,606,132,45,_power,boosted,f.energy<3)
		_button("强化出牌" if boosted else "出牌",821,606,233,45,_play,true,index<0)
	_button("重新开始",43,606,145,45,_start.bind(route))
	_button("撤回",200,606,105,45,_undo,false,previous.is_empty())
