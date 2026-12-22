import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { bundle, game } from './tests/engine/support.mjs'
const compiled=bundle('stage/negative.js',{format:'esm'})
const {fitFrame,formats,cover,focusPoint,expose}=await import('data:text/javascript;base64,'+Buffer.from(compiled).toString('base64'))
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-6, a+' != '+b)
test('摄影棚的横、竖、方取景和导出坐标一致',()=>{
  for(const garden of [1,2,3]){
    const webp=readFileSync(game+'assets/view'+garden+'.webp')
    assert.equal(webp.toString('ascii',8,12),'WEBP')
    assert.ok(webp.length>=150000 && webp.length<850000)
    for(const format of formats){
      const {width,height}=format
      const focus=focusPoint(format,garden)
      const [x,y,w,h]=cover(width,height,1920,1280,focus)
      eq(w/h,width/height)
      assert.ok(x>=0&&y>=0&&x+w<=1920.0001&&y+h<=1280.0001)
      for(const [W,H]of [[320,250],[844,390],[740,685],[1440,880],[248,680],[720,300]]){
        const [cw,ch]=fitFrame(W,H,format)
        eq(cw/ch,width/height)
        assert.ok(cw<=W+1e-6&&ch<=H+1e-6)
        eq(Math.max(cw/W,ch/H),1)
        cover(cw,ch,1920,1280,focus).forEach((v,i)=>eq(v,[x,y,w,h][i]))
      }
    }
  }
})
test('高分辨率重绘完成、尺寸不符和导出中断后，都应恢复共用的渲染器与相机',()=>{
  for(const f of formats)for(const failure of ['','buffer','paint','copy']){
    const log=[]
    let backing=[335,485,1.68]
    const scene={}
    const canvas={getContext:()=>({
      drawImage:(img,...args)=>{
        log.push([img.id,...args])
        if(failure==='copy'&&img.id==='model')throw Error('copy')
      },
      save:()=>log.push('begin'),restore:()=>log.push('end'),scale(){},translate(){},
      createRadialGradient:()=>({addColorStop(){}}),fillRect:()=>log.push('shadow')
    })}
    const camera={aspect:335/485,updateProjectionMatrix:()=>log.push(camera.aspect)}
    const renderer={
      getSize:target=>target.set(335,485),getPixelRatio:()=>1.68,
      setDrawingBufferSize:(...args)=>{backing=args;log.push(args)},
      domElement:{id:'model'},
      render:(s,c)=>{
        assert.equal(s,scene);assert.equal(c,camera)
        if(failure==='paint'&&backing[2]===1)throw Error('paint')
        log.push('paint')
      },
      getContext:()=>({drawingBufferWidth:failure==='buffer'?0:backing[0],drawingBufferHeight:backing[1],isContextLost:()=>false})
    }
    const draw=()=>expose({renderer,camera,scene},f,{naturalWidth:1920,naturalHeight:1280,id:'garden'},focusPoint(f,3),
      {span:2.11,y:.924,alpha:1},canvas)
    if(failure)assert.throws(draw,/paint|copy|当前设备/)
    else {
      draw()
      assert.equal(log[0][0],'garden')
      assert.deepEqual(log.slice(1,5),['begin','shadow','end',[f.width,f.height,1]])
      assert.deepEqual(log[7],['model',0,0,f.width,f.height])
    }
    eq(camera.aspect,335/485)
    assert.deepEqual(backing,[335,485,1.68])
    assert.equal(log.at(-1),'paint')
  }
})

test('试衣间专属环境光与留影四档打光氛围预设可无损切换并回退',async()=>{
  const shootJs=bundle('stage/shoot.js',{format:'esm'})
  const {studioScenes,roomLight,toneLight,pickGarden}=await import('data:text/javascript;base64,'+Buffer.from(shootJs).toString('base64'))
  for(const id of [1,2,3,4]){
    const rl=roomLight(id)
    assert.equal(rl.light.length,3)
    assert.equal(rl.edge.length,3)
    assert.ok(rl.edge.some(v=>v>0.07))
  }
  assert.equal(roomLight(99),null)
  const scenes=studioScenes([])
  assert.equal(pickGarden(4,scenes).id,1,'无远征场景时焰姬回退至星塔薄暮而非越界')
  const locked=studioScenes([
    {garden:4,title:'初章',open:false,chapter:1,count:1,reason:'未解锁'},
    {garden:9,title:'终章天台',open:false,chapter:6,count:3,reason:'未解锁'}
  ])
  assert.equal(pickGarden(4,locked).id,1,'远征场景未解锁时焰姬不误选锁定场景')
  assert.equal(pickGarden(2,locked,4).id,2,'指定锁定场景时回退至角色默认星港场景')
  const opened=studioScenes([
    {garden:4,title:'初章',open:true,chapter:1,count:1,reason:''},
    {garden:9,title:'终章天台',open:true,chapter:6,count:3,reason:''}
  ])
  assert.equal(pickGarden(4,opened).id,9,'终章天台解锁后焰姬优先使用星夜天台')
  assert.equal(pickGarden(4,opened,4).id,4,'显式指定已解锁场景时优先响应')
  const tide=scenes.find(s=>s.id===2)
  assert.deepEqual(toneLight(tide,'natural'),{light:tide.light,edge:tide.edge})
  const soft=toneLight(tide,'soft'),moon=toneLight(tide,'moon'),warm=toneLight(tide,'warm')
  assert.ok(soft.edge[2]<tide.edge[2],'柔光降低硬边缘反差')
  assert.ok(moon.light[2]>moon.light[0],'清辉偏冷银蓝调')
  assert.ok(warm.light[0]>warm.light[2]&&warm.edge[0]>tide.edge[0],'暖宵增强暖金轮廓')
})

