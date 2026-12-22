extends "res://effects.gd"

signal cached(key: String, added: bool)
signal beat(id: int, phase: String)
const Turns = preload("res://turns.gd")
var board := {}
var chosen := {}
var strike := {}
var pos := Vector2.ZERO
var origin := Vector2.ZERO
var seconds_cast := 0.0
var at_hit := false
var elapsed := 0.0
var serial := 0
var pose_name := "idle"
var still := false
var keep: Array = []

func _ready() -> void:
	set_process(false)
	texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS

func open(packet: Dictionary) -> void:
	board = packet
	chosen = {}
	cancel(serial)
	pose("idle",false)
	layout(packet.box)
	show()
	set_process(true)
	queue_redraw()

func layout(box: Dictionary) -> void:
	pos = Vector2(box.x,box.y)
	origin = Vector2(box.left,box.base)
	radius = box.r
	unit = box.k
	queue_redraw()

func hide_scene() -> void:
	cancel(serial)
	board.clear()
	chosen = {}
	hide()
	set_process(false)

func pose(key: String, quiet: bool) -> void:
	pose_name = key
	still = quiet
	elapsed = 0.0
	queue_redraw()

func focus(card: Dictionary) -> void:
	chosen = card
	queue_redraw()

func clash(packet: Dictionary) -> void:
	strike = packet
	serial = int(packet.serial)
	chosen = strike.card
	at_hit = false
	seconds_cast = 0.0

func cancel(id: int) -> void:
	if serial == id:
		strike = {}
		serial = 0
		queue_redraw()

func install(key: String, bytes: PackedByteArray) -> void:
	if textures.has(key):
		return
	var img := Image.new()
	var atlas := key.begins_with("foe")
	var err := img.load_png_from_buffer(bytes) if key.begins_with("medal") else img.load_webp_from_buffer(bytes)
	if err != OK or (atlas and img.get_size() != Vector2i(1792,1920)):
		return
	if not atlas:
		img.generate_mipmaps()
	textures[key] = ImageTexture.create_from_image(img)
	keep.append(key)
	cached.emit(key,true)
	var old: Array = keep.filter(func(k): return k.begins_with("foe") == atlas)
	var cap := 2 if atlas else 24
	while old.size()>cap:
		var drop: String = old.pop_front()
		if drop in [board.get("front"),board.get("back"),chosen.get("symbol"),board.get("attack",{}).get("symbol")] or drop in ARMS:
			continue
		textures.erase(drop)
		keep.erase(drop)
		cached.emit(drop,false)
	queue_redraw()

func available() -> bool:
	return not board.is_empty() and textures.has(board.front) and (board.get("back","")=="" or textures.has(board.back))

func _process(delta: float) -> void:
	seconds += delta
	elapsed += delta
	if not strike.is_empty():
		var id := serial
		seconds_cast = minf(1.0,seconds_cast+delta/Turns.duration(chosen,strike.fast))
		if not at_hit and seconds_cast>=0.35:
			at_hit = true
			beat.emit(id,"strike")
		if serial == id and seconds_cast >= 1.0:
			cancel(id)
			beat.emit(id,"end")
	queue_redraw()

func _frame() -> int:
	if board.get("viewer",false):
		if pose_name=="attack" and (still or elapsed < 7.0/11):
			return 17 if still else 12+int(elapsed*11)
		if pose_name=="hurt" and (still or elapsed < 0.5):
			return 20 if still else 19+int(elapsed*10)
		return 1 if still else int(elapsed*10)%12
	if not strike.is_empty():
		if seconds_cast<=0.35:
			return 12+mini(6,int(seconds_cast*20))
		if seconds_cast<0.815:
			return 19+mini(4,int((seconds_cast-0.35)*10.8))
	return int(seconds*10.6)%12

func _draw() -> void:
	if not available():
		return
	var t := 0.0 if strike.is_empty() else seconds_cast
	var enemy: Color = HUES.get(board.get("hue",""),GOLD)
	var pulse := sin(PI*clampf((t-0.35)*4.4,0.0,1.0))
	var target := pos+Vector2.RIGHT*radius*0.066*pulse
	var viewer: bool = board.get("viewer",false)
	if not viewer:
		for j in (21 if board.boss else 13):
			var axis := Vector2.from_angle(j*7.254+seconds*(0.13+0.03*(j%4)))*Vector2(1.58,0.84)
			glint(pos+axis*(0.7+0.35*cos(j))*radius,unit*(1.85+sin(seconds+j*1.5)),Color(enemy if j%2 else IVORY,0.67))
		if board.boss:
			ring(pos,radius*0.91,Color(GOLD,0.56),-0.28*seconds)
		if board.shield>0:
			draw_set_transform(pos,0,Vector2(1.18,0.88))
			draw_circle(Vector2.ZERO,radius,Color("5ccaff12"))
			draw_arc(Vector2.ZERO,radius,0,TAU,80,Color("8edfff77"),unit*2,true)
			draw_set_transform(Vector2.ZERO)
		for j in mini(int(board.charge),9):
			var a := PI*0.5+(j-(minf(board.charge,9)-1)*0.5)*0.15
			glint(pos+Vector2.from_angle(a)*Vector2(1,0.86)*radius,unit*(3+sin(seconds*4+j)*0.47),GOLD)
	if board.get("back","")!="":
		picture(board.back,target+Vector2(0.73,-0.26)*radius,1.25*radius,0,0.93)
		picture(board.front,target+Vector2(-0.22,0.04+0.036*sin(seconds*2))*radius,1.91*radius,0,1-0.21*pulse)
	else:
		var frame := _frame()
		var half := Vector2(1.4,1)*radius
		var source := Rect2((frame%4)*448,floori(frame/4.0)*320,448,320)
		draw_texture_rect_region(textures[board.front],Rect2(target-half,half*2),source,Color(1,1,1,1-0.21*pulse))
	if viewer:
		return
	cast(chosen,origin,pos,t)
	if board.get("back","")!="":
		cast(board.attack,pos-Vector2(0.72,-0.33)*radius,origin,t,true)
	elif t>0.1 and t<0.52:
		var v := smoothstep(0.10,0.39,t)
		var tip := pos.lerp(origin,v)+Vector2.UP*radius*0.32*sin(v*PI)
		ray(tip+tip.direction_to(pos+Vector2.UP)*unit*27,tip,Color(enemy,1-smoothstep(0.39,0.52,t)),2*unit)
		glint(tip,unit*7,enemy)
	if t>0.35:
		var hero: Color = HUES.get(chosen.get("element",""),GOLD)
		impact(pos,hero,(t-0.35)/0.61,1.39 if strike.ultimate else 1.04)
		impact(origin,enemy,(t-0.36)/0.50,0.64)
