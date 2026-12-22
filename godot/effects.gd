extends Node2D

const HUES := {"月": Color("c694ff"), "风": Color("5dffd2"), "光": Color("ffce61"), "火": Color("ff6541"), "水": Color("51ebff")}
const GOLD := Color("ffdb8d")
const IVORY := Color("fff9e8")
const ARMS := ["", "arch","arm2","arm3","arm4","arm5","arm6","arm7","arm8"]
var textures: Dictionary = {}
var seconds := 0.0
var unit := 1.0
var radius := 96.0

func picture(key: String, at: Vector2, size: float, angle := 0.0, alpha := 1.0, mirror := false) -> void:
	if not textures.has(key) or alpha <= 0.0:
		return
	var tex: Texture2D = textures[key]
	var wh := tex.get_size()
	wh *= size / maxf(wh.x, wh.y)
	draw_set_transform(at,angle,Vector2(-1 if mirror else 1,1))
	draw_texture_rect(tex,Rect2(-wh/2,wh),false,Color(Color.WHITE,alpha))
	draw_set_transform(Vector2.ZERO)

func glint(at: Vector2, r: float, c: Color) -> void:
	draw_circle(at,2.1*r,Color(c,c.a*0.09))
	draw_colored_polygon(PackedVector2Array([at+Vector2.UP*r*1.42,at+Vector2(0.25,-0.18)*r,at+Vector2.RIGHT*r,at+Vector2(0.25,0.18)*r,at+Vector2.DOWN*r*1.42,at+Vector2(-0.25,0.18)*r,at+Vector2.LEFT*r,at+Vector2(-0.25,-0.18)*r]),c)

func ring(at: Vector2, size: float, hue: Color, angle: float) -> void:
	if size < 1.0:
		return
	draw_arc(at,size,0,TAU,70,hue,1.12*unit,true)
	for i in 4:
		var a := angle+i*PI*0.5
		draw_arc(at,size*0.91,a,a+1.22,24,hue,1.8*unit,true)
		glint(at+Vector2.from_angle(a)*size,2.8*unit,Color(IVORY,hue.a))

func ray(a: Vector2, b: Vector2, color: Color, w: float) -> void:
	if w <= 0.0 or color.a <= 0.01 or a.is_equal_approx(b):
		return
	draw_line(a,b,Color(color,color.a*0.13),7.0*w,true)
	draw_line(a,b,color,2.6*w,true)
	draw_line(a,b,Color(IVORY,color.a),w,true)

func impact(at: Vector2, color: Color, t: float, power: float) -> void:
	if t <= 0.0 or t >= 1.0:
		return
	var fade := 1.0-t
	var grow := 1.0-pow(fade,3)
	var r := radius*power
	draw_circle(at,r*grow*0.66,Color(color,0.25*fade*fade))
	draw_circle(at,r*0.30,Color(IVORY,0.6*pow(fade,6)))
	ring(at,r*(0.11+grow*0.65),Color(color,fade*fade),t)
	for i in 24:
		var axis := Vector2.from_angle(i*2.39996+power)*Vector2(1,0.79)
		var pos := at+axis*r*(0.76+0.37*cos(i*47.01))*grow+Vector2.DOWN*22.0*unit*t*t
		if i%2:
			glint(pos,unit*(1+3*fade),Color(GOLD,fade))
		else:
			ray(pos,pos+axis*r*0.26*fade,Color(color,fade*fade),unit*1.42)

func cast(card: Dictionary, origin: Vector2, target: Vector2, t: float, reverse := false) -> void:
	if card.is_empty() or t>0.69:
		return
	var id := int(card.get("hero",0))
	var hue: Color = HUES.get(card.get("element",""),GOLD)
	var side := -1.0 if reverse else 1.0
	var src := origin + Vector2.DOWN * sin(seconds*2.8)*3.5*unit
	var dir := src.direction_to(target)
	var normal := Vector2(-dir.y,dir.x)
	var size := minf(radius*1.39,src.distance_to(target)*0.79)
	if reverse:
		size *= 0.73
	var wind := smoothstep(0.0,0.15,t)
	var travel := smoothstep(0.15,0.365,t)
	var strength := 1.0-smoothstep(0.39,0.68,t)
	var color := Color(hue,strength)
	var span := size*(1.0+0.14*wind-0.15*travel)
	var at := src
	var angle := -0.14+sin(seconds*2.8)*0.07
	ring(src,span*0.31,Color(hue,strength*0.66),-seconds*0.63)
	for j in 7:
		glint(src+Vector2.from_angle(j*0.891+seconds)*size*(0.35+0.07*cos(j*2.51+seconds)),unit*(1.8 if j%2 else 2.9),color)
	match id:
		1: # Bowstring, nock, single or fan shot
			angle = dir.angle() if not reverse else dir.angle()-PI
			var pull := src-dir*span*0.172
			var nock := pull-dir*span*0.15*wind*(1.0-travel)
			for s in [-1,1]:
				draw_line(nock,pull+normal*span*0.4*float(s),Color(IVORY,strength),unit,true)
			var multi := "连珠" in str(card.name) or "连射" in str(card.name)
			for offset in ([-1,0,1] if multi else [0]):
				var tip := (src+dir*size*0.28).lerp(target+normal*size*0.15*float(offset),travel)
				ray(nock.lerp(tip-dir*span*0.43,travel),tip,color,unit*1.64)
				draw_colored_polygon(PackedVector2Array([tip+dir*7*unit,tip+(-dir+normal*0.6)*6*unit,tip+(-dir-normal*0.6)*6*unit]),Color(IVORY,strength))
		2: # Three converging tidal streams
			angle = -0.31-0.33*wind+1.33*travel
			for strand in 3:
				for j in 15:
					var v := (t-0.14)/0.23-j*0.035-strand*0.053
					if v<0 or v>1:
						continue
					var a := 1-j/15.0
					var point := (src-Vector2.DOWN*size*0.29).lerp(target,v)+normal*(sin(v*9+strand*2.1)*22-21)*unit*sin(v*PI)
					draw_circle(point,unit*(3+a*8),Color(hue,0.33*a))
					draw_circle(point,unit*(1+a*2.4),Color(IVORY,0.84*a))
		3: # Polearm lunge
			angle = 0.77+0.64*wind*(1-travel)-0.15*travel
			at = (src-dir*0.19*span*wind).lerp(target-dir*size*0.28+normal*size*0.095,travel)
			span *= 1.12
			if t>0.16:
				for s in [-1,0,1]:
					ray(src+normal*float(s)*8*unit,at+dir*size*0.42+normal*float(s)*16*unit,color,unit*(2.0 if not s else 0.8))
		4:
			angle = 0.13-0.44*wind+0.67*travel
			for i in 3:
				if t < 0.08+i*0.034:
					continue
				var v := smoothstep(0.08+i*0.034,0.36+i*0.034,t)
				var point := target+Vector2((i-1)*0.27,0)*radius+Vector2(0.55,-1.14)*(1-v)*radius
				ray(point+Vector2(0.34,-0.61)*radius,point,color,unit*4)
				glint(point,unit*(4+v*7),Color(GOLD,strength))
		5:
			angle = seconds*0.64+t*4
			at = src.lerp(target,travel)
			span *= 0.73+0.26*travel
			ring(at,radius*travel*0.65,color,seconds*1.7)
		6:
			angle = 0.17-0.24*wind+0.35*travel
			if t>0.13:
				var lens := (src-Vector2.DOWN*size*0.28).lerp(target,travel)
				ring(lens,0.28*radius,color,t*16)
				draw_arc(lens,0.21*radius,-1+t*11,2.3+t*11,32,Color(IVORY,strength),unit*4,true)
		7,8:
			angle = -0.12-0.81*wind+3.04*travel
			at = src.lerp(target-dir*size*0.15,travel)-Vector2.DOWN*(0.38 if id==8 else 0.17)*size*sin(travel*PI)
			if t>0.21:
				var a := 3.8+travel*0.7
				draw_arc(target,radius*(0.95 if id==8 else 0.65),a,a+2.5,35,color,unit*6,true)
				if id==7 and t>0.32:
					draw_arc(target,radius*0.76,travel,travel+2.5,35,color,unit*4,true)
		_:
			at = src.lerp(target,travel)
			angle = 0.0
			span *= 0.58
			if t>0.12:
				for s in [-1,1]:
					var axis := at+normal*float(s)*radius*0.33*sin(PI*travel)
					ray(axis-dir*radius*0.27,axis,color,unit*2)
					glint(axis,6*unit,color)
	if id>0 and id<ARMS.size():
		picture(ARMS[id],at,span,angle*side,strength,reverse)
	var badge: String = card.get("symbol","")
	if not badge.is_empty():
		var center := src+normal*span*0.35+dir*span*0.24 if id else at
		picture(badge,center,span*(0.31 if id else 1.0),0,strength)
