// A short, cancelable local animation. Only the pool controller can award a draw.
;(() => {
  'use strict'
  const hues = { UR: '#ff8067', SSR: '#ffd16d', SR: '#cb9bff' }
  const paths = [
    '',
    'M-30 -23Q-25 -9 -11 -16 Q0 -21 8 -7 Q22 -1 15 10 Q10 24 27 30 M-30 -23L27 30 M-20 21L25 -24 M19 -14L25 -24 15 -19 M-17 14L-22 14 -23 23 -14 22 -14 17',
    'M0 35V2 Q-25 -5 -22 -24Q-11 -2 0 -16Q11 -2 22 -24 Q25 -5 0 2 M0 -34Q-15 -16 0 -16Q15 -16 0 -34 M-8 8L0 15 8 8 M-4 27L0 34 4 27',
    'M-27 28 L9 -8 M6 -1 Q4 -17 29 -31Q19 -5 6 -1 M-5 -10 L10 5 M-7 -7Q-12 -3 -3 1 L-8 8 M7 2Q18 21 -3 25 Q6 15 1 11 M-20 16L-16 20',
    'M0 35V4 M-7 13L0 20 7 13 M-7 3Q-34 -16 -13 -33L-11 -23 Q-26 -15 -7 3 M7 3Q34 -16 13 -33L11 -23 Q26 -15 7 3 M0 -26 A10 10 0 1 1 -1 -26 M-9 -15L0 -22 9 -15 0 -6Z M-6 -3L0 6 6 -3',
    'M0 23 Q-22 8 0 -29 Q22 8 0 23 M0 23 Q-26 16 -25 -14 Q-9 -9 -9 -3 M0 23 Q26 16 25 -14 Q9 -9 9 -3 M-17 19Q-32 17 -33 3 L-20 8 M17 19Q32 17 33 3L20 8 M-7 28L0 32 7 28 M0 3L0 18',
    'M0 35V6 M-6 13L0 19 6 13 M14 -2A17 17 0 1 1 -2 -31Q-23 -9 14 -2Z M8 -26L11 -16 20 -14 11 -11 8 -3 5 -11 -4 -14 5 -16Z M-4 26L0 32 4 26',
    'M-25 28L-13 12 M-18 8L-8 16 M-14 10 Q-1 -26 -29 -31 Q-7 -13 -10 10Z M25 28L13 12 M18 8L8 16 M14 10Q1 -26 29 -31 Q7 -13 10 10Z M0 -10L4 -2 0 7 -4 -2Z',
    'M0 -36L7 -25 5 9 0 15 -5 9 -7 -25Z M0 -27V7 M-20 6L-20 13 -5 17 0 22 5 17 20 13 20 6 7 10 M0 22V31 M-4 31L0 35 4 31Z',
  ]
  function crest(id) {
    return `<svg class="hr-crest" viewBox="-41 -41 82 82" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[id]}"/></svg>`
  }
  const tau = Math.PI * 2
  const clamp = n => Math.max(0, Math.min(1, n))
  const ease = n => 1 - Math.pow(1 - clamp(n), 3)
  const frac = n => (n * 0.618033989) % 1
  // Stars are deterministic, independent of the draw RNG.
  function run(view, draws, { asset, sfx, onReady }) {
    const rank = draws.some(d=>d.rank === 'UR') ? 'UR' : draws.some(d=>d.rank === 'SSR') ? 'SSR' : 'SR'
    const rgb = hues[rank]
    const wrap = document.createElement('div')
    const multi = draws.length > 1
    wrap.className = 'hr-stage'
    wrap.style.setProperty('--hr-glow', rgb)
    wrap.innerHTML = `<img class="hr-night" alt="" src="${asset('moonrise.png')}">
      <div class="hr-tint"></div>
      <canvas aria-hidden="true"></canvas>
      <img class="hr-post" alt="" src="${asset('post.webp')}">
      <img class="hr-atlas" alt="" src="${asset('post-open.webp')}" hidden>
      <button type="button" class="hr-open" data-hs="unseal" aria-label="拆开契约信"><span>契 约 之 信</span><small>轻触揭晓</small></button>
      <button type="button" class="hr-skip" data-hs="skip">${multi ? '全部揭晓' : '跳过演出'} <svg width="16" height="14" viewBox="0 0 16 14" fill="currentColor" aria-hidden="true"><path d="M1 1L9 7 1 13ZM10 1L16 7 10 13Z"/></svg></button>`
    view.replaceChildren(wrap)
    view.scrollTop = 0
    const canvas = wrap.querySelector('canvas')
    const ctx = canvas.getContext('2d', { alpha: true })
    let frame=0, clock, stopped=false, chime=false, shower=false, width, height
    const timer = setTimeout(finish, 2650)
    function finish() {
      if (stopped) return
      dispose()
      onReady()
    }
    function dispose() {
      stopped=true
      cancelAnimationFrame(frame)
      clearTimeout(timer)
    }
    sfx('letter')
    if (!ctx) return dispose
    const cover = wrap.querySelector('.hr-post')
    const plate = wrap.querySelector('.hr-atlas')
    const paperSize = () => Math.min(height*.548,width*.78,620)
    function unseal(t, r) {
      // 8 × 6 frames. Use the painted cover until the animation is decoded.
      const ready = plate.complete && plate.naturalWidth === 3584 && plate.naturalHeight === 2688
      const image = ready ? plate : cover
      cover.hidden = true
      if(t >= 1.9 || !image.complete || !image.naturalWidth) return
      const frame = ready ? Math.max(0,Math.min(47,Math.round((t-.4)*40))) : 0
      const cell = ready ? 448 : image.naturalWidth
      const rise = ease(t / .42), lift = ease((t-1.48)/.42)
      const size = paperSize() * (.8+.2*rise-.17*lift)
      const x = frame%8 * cell, y = Math.floor(frame/8)*cell
      const opacity = rise * (1 - ease((t-1.63)/.27))
      ctx.save()
      ctx.translate(0,(1-rise)*r*.37-r*.097*lift)
      ctx.rotate((1-rise)*.22)
      ctx.globalCompositeOperation='source-over'
      ctx.globalAlpha=opacity
      ctx.drawImage(image,x,y,cell,cell,-size/2,-size/2,size,size)
      if(ready && t>1.17){
        const glint=clamp((t-1.17)/.35)*opacity
        const iconX=-size*.015,iconY=-size*.222
        ctx.globalCompositeOperation='lighter'
        bloom(iconX,iconY,size*.118,rgb,glint*.61)
        star(iconX,iconY,size*.055,'#fffde0',glint)
      }
      ctx.restore()
    }
    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt(2500000 / (canvas.clientWidth * canvas.clientHeight || 1)))
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.max(1,Math.floor(width * ratio))
      canvas.height = Math.max(1,Math.floor(height * ratio))
      ctx.setTransform(ratio,0,0,ratio,0,0)
    }
    function star(x,y,r,color,alpha) {
      ctx.globalAlpha=clamp(alpha)
      ctx.fillStyle=color
      ctx.beginPath()
      ctx.moveTo(x,y-r)
      ctx.quadraticCurveTo(x+.09*r,y-.12*r,x+.73*r,y)
      ctx.quadraticCurveTo(x+.09*r,y+.12*r,x,y+r)
      ctx.quadraticCurveTo(x-.09*r,y+.12*r,x-.73*r,y)
      ctx.quadraticCurveTo(x-.09*r,y-.12*r,x,y-r)
      ctx.fill()
    }
    function bloom(x,y,r,c,a) {
      ctx.globalAlpha=clamp(a)
      const gradient = ctx.createRadialGradient(x,y,0,x,y,r)
      gradient.addColorStop(0,'#fff9d8')
      gradient.addColorStop(.21,c)
      gradient.addColorStop(1,c+'00')
      ctx.fillStyle = gradient
      ctx.fillRect(x-r,y-r,2*r,2*r)
    }
    function chart(r, angle, a) {
      ctx.save()
      ctx.globalAlpha = clamp(a)
      ctx.strokeStyle = '#ffdb90'
      ctx.lineWidth = 1.1
      ctx.rotate(angle)
      for(const scale of [1,.97,.8]) {
        ctx.beginPath()
        ctx.arc(0,0,r*scale,0,tau)
        ctx.stroke()
      }
      ctx.beginPath()
      for(let i=0;i<96;i++){
        const t=tau*i/96,x=Math.cos(t)*r,y=Math.sin(t)*r
        const d=i%8===0?.84:i%2===0?.93:.952
        ctx.moveTo(x*.97,y*.97)
        ctx.lineTo(x*d,y*d)
      }
      ctx.stroke()
      for(let i=0;i<12;i++) {
        const t=tau*i/12
        star(r*Math.cos(t),r*Math.sin(t),i%3?6:13,'#ffe8a8',a*1.4)
      }
      ctx.restore()
    }
    function paint(timestamp) {
      if(stopped) return
      if(!clock) clock=timestamp
      const t=(timestamp-clock)/1000
      if(t>=2.28) return finish()
      if(width!==canvas.clientWidth||height!==canvas.clientHeight)resize()
      const r=Math.min(height*.34,width*.385)
      const open=ease((t-.58)/.55)
      const fade=clamp((2.28-t)/.25)
      const collapse=clamp((t-1.24)/.73)**2
      if(!chime && t>.53) { chime=true; sfx('seal') }
      if(!shower && t>1.56) { shower=true; sfx(rank==='UR'?'corona':'shimmer') }
      ctx.clearRect(0,0,width,height)
      ctx.save()
      ctx.translate(width/2,height*.465)
      ctx.globalCompositeOperation='lighter'
      for(let i=0;i<96;i++) {
        const angle=t*.17+frac(i)*tau
        const z=(frac(i*17)+t*.15+open*.38)%1
        const distance=(.15+z*z*2.1)*r
        star(distance*Math.cos(angle),distance*Math.sin(angle),1+Math.pow(frac(i*13),3)*8,i%3?'#ffe6b0':rgb,(1-z)*fade)
      }
      chart(r*(.65+.35*ease(t/.62)+open*.28),t*.17+open*.46,(.65-open*.48)*fade)
      if(t>.45) {
        const headX=0, headY=-r*.15*(1-collapse)
        bloom(headX,headY,r*(.5+.9*open),rgb,(.28+open*.23)*fade)
        const radiusMax=Math.max(r*(multi?.88:.71),paperSize()*.493)
        draws.forEach((d,i)=>{
          const offset=multi?i*tau/draws.length:-.6
          const color=hues[d.rank]
          const pos=(moment)=>{
            const f=clamp((moment-.62-.02*i)/.72)
            const orbit=ease(f)
            const close=clamp((moment-1.37)/.56)**2
            const a=offset+moment*1.04+orbit*1.93+close*.77
            const radius=radiusMax*orbit*(1-close)
            return [Math.cos(a)*radius,Math.sin(a)*radius-r*.18*(1-close)]
          }
          for(let j=20;j>0;j--){
            const [u,v]=pos(t-j*.013)
            const [x,y]=pos(t-(j-1)*.013)
            ctx.globalAlpha=clamp(1-j/21)*open*fade*.82
            ctx.strokeStyle=j<5?'#ffffd2':color
            ctx.lineWidth=(21-j)*.2+(multi?.6:1.6)
            ctx.beginPath()
            ctx.moveTo(u,v)
            ctx.lineTo(x,y)
            ctx.stroke()
          }
          const [x,y]=pos(t)
          bloom(x,y,(multi?.13:.28)*r,color,.9*fade*open)
          star(x,y,(multi?.066:.13)*r,'#fff8db',open*fade)
        })
      }
      unseal(t, r)
      if(t>1.84){
        const f=ease((t-1.84)/.62)
        bloom(0,0,r*(.22+f*2.1),rgb,fade*.84)
        for(let i=0;i<66;i++){
          const a=tau*i/66
          const scale=r*(1+frac(i*23)*2.9)*f
          ctx.globalAlpha=.45*fade
          ctx.strokeStyle=i%4?rgb:'#fff7dc'
          ctx.lineWidth=i%5?1:2.8
          ctx.beginPath()
          ctx.moveTo(scale*.32*Math.cos(a),scale*.32*Math.sin(a))
          ctx.lineTo(scale*Math.cos(a),scale*Math.sin(a))
          ctx.stroke()
        }
      }
      ctx.restore()
      frame=requestAnimationFrame(paint)
    }
    frame=requestAnimationFrame(paint)
    return dispose
  }
  window.Ritual = { run, crest }
})()
