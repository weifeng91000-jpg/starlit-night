// The camera's frame and the exported PNG share this one crop. All measurements
// are in CSS or output pixels, never the screen backing-store resolution.
export const formats=[
 {ratio:'3∶4', width:1536,height:2048},
 {ratio:'1∶1', width:1800,height:1800},
 {ratio:'16∶9',width:1920,height:1080}
]

export function fitFrame(availableW,availableH,{width,height}){
  const scale=Math.min(availableW/width,availableH/height)
  return [width*scale,height*scale]
}

export function focusPoint({width,height},garden){
  const a=width/height
  return [a<.515?([.5,.485,.506,.5][garden]??.5):.5,a>=2?.66:a>1.5?.712:.5]
}
export function cover(width,height,sourceW,sourceH,focus){
  const scale=Math.max(width/sourceW,height/sourceH)
  const cropW=width/scale,cropH=height/scale
  return [(sourceW-cropW)*focus[0],(sourceH-cropH)*focus[1],cropW,cropH]
}

function shadow(ctx,width,height,{y,span,alpha}){
  if(!alpha||y>1.1)return
  const size=.68*height/span
  ctx.save()
  ctx.globalAlpha=alpha
  ctx.translate(width*.5,y*height+.06*size/4.8)
  ctx.scale(size/2,size/9.6)
  const radial=ctx.createRadialGradient(0,0,0,0,0,1)
  radial.addColorStop(0,'#12071dad')
  radial.addColorStop(.65,'#27183950')
  radial.addColorStop(1,'#27183900')
  ctx.fillStyle=radial
  ctx.fillRect(-1,-1,2,2)
  ctx.restore()
}

// WebGL discards the drawing buffer after compositing. Draw the actual skinned
// scene again at print resolution and copy synchronously. Always return the only
// renderer to its exact previous size, even if a device rejects the larger draw.
export function expose({renderer,camera,scene},{width,height},background,focus,contact,canvas){
  const ctx=canvas.getContext('2d',{alpha:false})
  if(!ctx||!background.naturalWidth)throw Error('布景尚未载入')
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(background,...cover(width,height,background.naturalWidth,background.naturalHeight,focus),0,0,width,height)
  shadow(ctx,width,height,contact)
  const {x,y}=renderer.getSize({set(x,y){return {x,y}}})
  const scale=renderer.getPixelRatio(),initial=camera.aspect
  try{
    renderer.setDrawingBufferSize(width,height,1)
    camera.aspect=width/height
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
    const gl=renderer.getContext()
    if(gl.isContextLost()||gl.drawingBufferWidth!==width||gl.drawingBufferHeight!==height)
      throw Error('当前设备无法导出此分辨率')
    ctx.drawImage(renderer.domElement,0,0,width,height)
  }finally{
    renderer.setDrawingBufferSize(x,y,scale)
    camera.aspect=initial
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
  }
}

export async function printPhoto(room,format,background,focus,contact){
  const canvas=Object.assign(document.createElement('canvas'),{width:format.width,height:format.height})
  try{
    expose(room,format,background,focus,contact,canvas)
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
    if(!blob)throw Error('未能压制照片')
    return blob
  }finally{
    canvas.width=canvas.height=1
  }
}
