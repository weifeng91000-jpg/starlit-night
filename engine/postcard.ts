// A printable version of an earned moment. The same local view, portrait,
// reply and seal IDs are used by the collection. No network or raw save data.
import type { ChapterCard } from './keepsake'
import type { Letter } from './fieldnotes'
export const photoWidth=1800
export const photoHeight=1200
export interface Print{
  hero:string
  site:ChapterCard
  letter:Letter
  choice:number
}
type ImageSource=(asset:string)=>Promise<HTMLImageElement>
export function caption(p:Print){
  return p.letter.turns[p.choice-1]?.caption||''
}
async function load(url:string){
  const im=new Image()
  im.src=url
  await im.decode()
  return im
}
function star(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,fill:boolean){
  ctx.beginPath()
  for(let i=0;i<10;i++){
    const radius=i%2?r*.45:r
    const a=Math.PI*.2*i
    ctx.lineTo(x+Math.sin(a)*radius,y-Math.cos(a)*radius)
  }
  ctx.closePath()
  if(fill)ctx.fill()
  else ctx.stroke()
}
function write(ctx:CanvasRenderingContext2D,text:string,x:number,y:number,w:number,size:number,font:string){
  ctx.font='500 '+size+'px '+font
  const lines:string[]=[]
  let line=''
  for(const ch of text){
    if(line&&ctx.measureText(line+ch).width>w&&!/[，。！？、：”」…]/.test(ch)){
      lines.push(line);line=''
    }
    line+=ch
  }
  if(line)lines.push(line)
  for(const [i,l] of lines.entries())ctx.fillText(l,x,y+i*size*1.36,w+6)
  return y+lines.length*size*1.36
}
export function drawPostcard(ctx:CanvasRenderingContext2D,p:Print,scenery:HTMLImageElement,portrait:HTMLImageElement){
  const {site:s,hero,letter}=p
  const w=photoWidth,h=photoHeight
  const serif='"Songti SC","Noto Serif CJK SC",serif',ink='"Kaiti SC",STKaiti,KaiTi,'+serif
  ctx.fillStyle='#f6e8cd'
  ctx.fillRect(0,0,w,h)
  ctx.strokeStyle='#b29261';ctx.lineWidth=2
  ctx.strokeRect(17,17,w-34,h-34)
  const seascape=864,scale=Math.max((w-76)/scenery.naturalWidth,seascape/scenery.naturalHeight)
  const sw=(w-76)/scale,sh=seascape/scale
  ctx.drawImage(scenery,(scenery.naturalWidth-sw)*.5,(scenery.naturalHeight-sh)*.59,sw,sh,38,38,w-76,seascape)
  const haze=ctx.createLinearGradient(0,545,0,902)
  haze.addColorStop(0,'#0b092700')
  haze.addColorStop(1,'#130b23ca')
  ctx.fillStyle=haze;ctx.fillRect(38,545,w-76,357)
  ctx.textAlign='left';ctx.textBaseline='alphabetic'
  ctx.font='600 82px '+serif
  ctx.fillStyle='#ffedc3'
  ctx.fillText(s.title,89,791)
  ctx.font='500 31px '+serif
  ctx.fillText(letter.place+'　·　'+letter.time,92,853)
  ctx.save()
  ctx.translate(1587,217);ctx.rotate(.098)
  ctx.shadowColor='#1d0b2080';ctx.shadowBlur=18;ctx.shadowOffsetY=7
  ctx.fillStyle='#f9efdb';ctx.fillRect(-109,-126,218,252)
  ctx.shadowColor='transparent'
  for(let i=-4;i<=4;i++)for(const sign of [-1,1]){
    ctx.beginPath()
    ctx.arc(i*23,sign*125,8,0,Math.PI*2)
    ctx.fill()
  }
  for(let i=-5;i<=5;i++)for(const sign of [-1,1]){
    ctx.beginPath()
    ctx.arc(sign*108,i*22,8,0,Math.PI*2);ctx.fill()
  }
  const side=portrait.naturalWidth*.53
  const x=[0,.48,.483,.514][s.hero]!*portrait.naturalWidth
  ctx.drawImage(portrait,x-side*.5,0,side,side, -95,-112,190,190)
  ctx.font='600 24px '+serif;ctx.textAlign='center';ctx.fillStyle='#5f3442'
  ctx.fillText('星 港　·　'+hero,0,105)
  ctx.restore()
  ctx.save()
  ctx.translate(1464,327);ctx.rotate(-.31)
  ctx.strokeStyle='#f4d1a5df';ctx.fillStyle='#f4d1a5';ctx.lineWidth=3.5
  for(const r of [66,78]){
    ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke()
  }
  ctx.beginPath()
  for(const sign of [-1,1]){
    ctx.moveTo(-62,sign*25);ctx.lineTo(62,sign*25)
  }
  ctx.stroke();ctx.textAlign='center';ctx.font='600 31px Georgia'
  ctx.fillText('0'+s.chapter+' / 06',0,10)
  for(const sign of [-1,1])star(ctx,0,sign*46,13,true)
  ctx.restore()
  ctx.strokeStyle='#b99465';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(1280,940);ctx.lineTo(1280,1146);ctx.stroke()
  ctx.fillStyle='#503742'
  const end=write(ctx,caption(p),91,989,1110,42,ink)
  if(s.complete){
    ctx.fillStyle='#865040'
    write(ctx,letter.ps,92,Math.max(end+10,1104),1110,31,ink)
  }
  ctx.fillStyle=ctx.strokeStyle='#a46241';ctx.lineWidth=2.3
  s.ids.forEach((n,i)=>star(ctx,1384+68*i,973,21,s.seals.includes(n)))
  ctx.font='500 30px '+serif;ctx.textAlign='center'
  ctx.fillText('寄给同行的你',1520,1050)
  ctx.font='600 54px '+ink
  ctx.fillText(hero,1518,1126)
}
export async function printPostcard(p:Print,asset:(name:string)=>string,fetchImage:ImageSource=load){
  if(!p.site.open||!p.site.replies.includes(p.choice)||!caption(p))throw Error('未收录的明信片')
  const [view,portrait]=await Promise.all([
    fetchImage(asset('view'+p.site.garden+'.webp')),fetchImage(asset('asset'+p.site.hero+'.webp'))
  ])
  const canvas=document.createElement('canvas')
  canvas.width=photoWidth;canvas.height=photoHeight
  const ctx=canvas.getContext('2d')
  if(!ctx)throw Error('无法创建画布')
  drawPostcard(ctx,p,view,portrait)
  return new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('无法生成明信片')),'image/png'))
}
