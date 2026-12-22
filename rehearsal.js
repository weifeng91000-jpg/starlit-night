/* Optional demo entry. Opening a menu touches no account data. Every scene
   receives its own fresh in-memory profile. It cannot reference a live save. */
;(() => {
  'use strict'
  const tabs=['战斗入门','进阶牌局','三人邀约']
  const groups=[
    [
      ['recruit','post','一战十连','紫弦与璃歌迎战 1-3。赢下这场，结契绯雪、升级，凑齐十封信。','首推'],
      ['climax','light-bow','三拍翻盘','2-5 已战成一比一。生命 12 对 26，何时打出「弦月穿心」？'],
      ['lesson','twin-star','双灯残局','每道只剩最后一拍。四张手牌，两条路，你能救下几座塔？'],
      ['rewrite','art-orbit','同局再试','这场 0 比 2 输给了蚌母。从第一拍改出珍珠水幕，看看她会怎么接。'],
    ],
    [
      ['draft','initiative','与艾琳争牌','四轮交替先手。赤曜能克制她的十张牌，但你愿意把折羽留给她吗？'],
      ['rescue','sigil-h35','一血换牌','5-5 最后一拍，手里只剩一张。上局换下的「踏枝」还在牌底，能救下绯雪吗？'],
      ['patrol','light-moon','三更巡夜','连战三场，带着沿途选到的灯火加成挑战守夜人。'],
      ['harbor','twin-sun','双灯守港','守住东西两塔，八拍内分出胜负。六条航线都可直接挑战。'],
      ['atlas','isle6','自由编队','八位伙伴、七套战术，任选两人尝试 30 关和传奇首领。'],
    ],
    [
      ['return','light-bow','归航邀约','回顾她取胜的那一拍，赴约后换一招。'],
      ['note','pin1','今夜的私笺','赴约时换个回答，再去主线听听她还记得什么。'],
      ['night','light-echo','夜游邀约','跟着她去散步，试试此刻会走向哪种结局。'],
      ['room','arm8','3D 试衣间','自由换装、做动作、调整表情和镜头，定格留影。'],
      ['film','post','战后短片','抢先看主线初胜后解锁的短片。'],
    ],
  ]
  const byAction=new Map(groups.flatMap((group,i)=>group.map(([key,titleArt,label])=>[key,{label,titleArt,i}])))
  function playPrefix(line,issue) {
    for(const x of line){
      const act=x==='+'?{type:'next'}:x==='-'?{type:'pass'}:/[a-f]/.test(x)?
        {type:'swap',index:'abcdef'.indexOf(x)}:
        {type:'play',index:'123456ABCDEF'.indexOf(x)%6,boost:/[A-F]/.test(x)}
      if(!issue(act))return false
    }
    return true
  }
  function prepare(C,s,key,id){
    if(!byAction.has(key)||![1,2,3].includes(id))return false
    const p=s.campaign=C.initial()
    s.featured=id
    if(key==='recruit'){
      p.cleared=2
      p.seals=[1,2]
      p.sequence=2
      s.pool.tickets=9
      s.xp={1:90,2:90}
      s.bonds={1:4,2:4}
      return !!C.challenge(s,3,()=>1,250)
    }
    p.cleared=30
    s.pool.owned=Object.keys(C.heroes).map(Number)
    s.pool.tickets=20
    for(const h of s.pool.owned){s.xp[h]=200;s.bonds[h]=12}
    if(key==='climax'){
      p.cleared=9
      p.deck='tide'
      const b=C.challenge(s,10,()=>3,48)
      return !!b&&playPrefix('53Ca-+6B4+6',act=>C.act(b,act).length)&&b.round===3&&b.turn===2&&b.phase==='play'
    }
    if(key==='rescue'){
      // An ordinary match, including the public second-round swap. Neither
      // the engine nor the preview UI needs access to the next draw.
      p.cleared=24
      p.team=[3,2]
      p.deck='oath'
      const b=C.challenge(s,25,()=>3,146)
      return !!b&&playPrefix('543C+b2D32+4A2',act=>C.act(b,act).length)&&
        b.round===3&&b.turn===4&&b.phase==='play'&&b.player.hand.length===1
    }
    if(key==='rewrite'){
      // The loss belongs solely to this disposable rehearsal profile.
      p.cleared=9
      s.xp={1:20,2:20}
      const b=C.challenge(s,10,()=>1,11)
      return !!b&&playPrefix('11Dc-+4C23',act=>C.backplay.play(b,act).length)&&
        b.winner==='enemy'&&b.player.wins===0&&b.enemy.wins===2
    }
    if(key==='return'){
      // Resolve two real wins to fill six authentic, unanswered memories.
      for(const [team,n,seed,line] of [[[1,2],10,1,'41A2+D2Cb-+24C1'],[[2,3],15,3,'51A1+2D31']]){
        p.team=team
        const b=C.challenge(s,n,()=>3,seed)
        if(!b||!playPrefix(line,act=>C.act(b,act).length))return false
        const frames=C.review(b),result=C.finish(p)
        if(!result?.win)return false
        C.homeward.collect(s,result,frames)
      }
      p.team=id===3?[3,2]:[1,2]
      return s.homeward?.length===6
    }
    if(key==='draft'){
      // Earn a real spar ticket on a private table, then go to the four
      // alternating picks. The campaign deck never inherits the draft.
      const captain=8,run=C.league.begin(s,captain,'spar',800)
      return !!run&&playPrefix('13C3+C41',act=>{
        if(!C.rival.act(run,act).length)return false
        C.league.record(s,run)
        return true
      })&&!!C.league.seat(s,captain,p.team,15,9)
    }
    if(key==='room')s.battles[1]=true
    if(key==='note')s.outfits[id]='night'
    return true
  }
  function open({dialog,panel,asset,initial,active,hero,actor,launch,exit}){
    let page=byAction.get(initial)?.i??0,chosen=hero||1
    dialog('星港试演','<div class="rv-root"></div>','rv-dialog')
    const root=panel.querySelector('.rv-root')
    const tab=(action,text,on,isTab=false)=>`<button type="button" data-rv="${action}" ${isTab?`role="tab" aria-selected="${on}" tabindex="${on?0:-1}"`:`aria-pressed="${on}"`}>${text}</button>`
    const hub=()=>`<div class="rv-poster" style="--rv-sea:url('${asset('port0.jpg')}')">
      <div class="rv-orbit" style="--rv-orbit:url('${asset('art-orbit.webp')}');--rv-dance:url('${asset('art-orbit-dance.webp')}')"></div>
      <div><small>立项核心闭环 · 抽卡 / 回合讨伐升级 / 换装CG / 动态视频</small>
      <h3>${page===0?'回合实战与十连抽卡':page===1?'策略进阶与多模扩展':'私密换装与动态剧情视频'}</h3>
      <p>${page===0?'体验属性克制、技能连携、战后经验升级与凑齐契约信十连召唤。':page===1?'验证同一套底层战斗框架在争牌、双灯与三十关传奇首领中的扩展性。':'直接体验私密约会分支、3D 实时换装留影与实机 MP4 剧情视频触发节点。'}</p></div></div>`
    function draw(focus) {
      const chips=page===2?`<div class="rv-cast" role="group" aria-label="试演角色">${[1,2,3].map(h=>tab('lead'+h,actor(h),h===chosen)).join('')}</div>`:''
      root.innerHTML=`<div class="rv-body">${hub()}<section>
        <div class="rv-tabs" role="tablist" aria-label="试演分类">${tabs.map((t,i)=>tab('tab'+i,t,i===page,true)).join('')}</div>
        ${chips}<div class="rv-routes${groups[page].length>4?' rv-intimate':''}">${groups[page].map(([key,art,name,copy,badge])=>
          `<button type="button" class="rv-scenario" data-rv="${key}"><img src="${asset((key==='note'?'pin'+chosen:key==='return'?'sigil-s'+chosen+'a':art)+'.webp')}" alt="">
            <span><b>${name}${badge?'<em>'+badge+'</em>':''}</b><small>${copy}</small></span>${icon('next',17)}</button>`).join('')}</div>
        </section></div>
        <div class="rv-foot"><p>${active?'试演中 · '+byAction.get(initial).label+'。切换场景会重新开局。':'使用独立的临时进度，退出试演即清空。原有存档会保留。'}</p>
          ${active?'<button class="ctl gold" data-rv="exit">退出试演</button>':'<small>设置中可再次进入</small>'}</div>
        <div class="rv-warning" role="status"></div>`
      if(focus)root.querySelector('[data-rv="'+focus+'"]')?.focus?.({preventScroll:true})
    }
    root.onclick=e=>{
      const value=e.target.closest('button')?.dataset.rv
      if(!value)return
      if(/^tab[0-2]$/.test(value)){page=Number(value.at(-1));draw(value);return}
      if(/^lead[123]$/.test(value)){chosen=Number(value.at(-1));draw(value);return}
      if(active&&value==='exit')return exit()
      if(byAction.has(value)&&!launch(value,chosen)){
        const warning=root.querySelector('.rv-warning')
        if(warning)warning.textContent='这段试演未能载入，你的进度已保留。'
      }
    }
    root.onkeydown=e=>{
      if(!e.target.closest?.('.rv-tabs')||!['ArrowLeft','ArrowRight'].includes(e.key))return
      e.preventDefault()
      page=(page+(e.key==='ArrowRight'?1:tabs.length-1))%tabs.length
      draw('tab'+page)
    }
    draw()
  }
  window.StarPreview=Object.freeze({open,prepare})
})()

