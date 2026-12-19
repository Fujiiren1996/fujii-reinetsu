(()=>{
  // ゆっくり動く明かり（紙の上を、光がゆっくり渡る）。フォームのページには入れない。
  if(!document.querySelector('.p-fmain,form')){
    const amb=document.createElement('div');amb.className='ambient-light';amb.setAttribute('aria-hidden','true');amb.innerHTML='<i></i><i></i>';
    document.body.append(amb);
    document.addEventListener('visibilitychange',()=>amb.classList.toggle('sleep',document.hidden));
  }
  // 流れる表紙：画面の外では止める
  const strips=document.querySelectorAll('.reel-strip');
  if(strips.length&&window.IntersectionObserver){
    const io=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('paused',!e.isIntersecting)),{rootMargin:'120px'});
    strips.forEach(s=>{s.classList.add('paused');io.observe(s);});
  }
  document.addEventListener('visibilitychange',()=>strips.forEach(s=>{if(document.hidden)s.classList.add('paused');}));
  // ためし読み：いま何枚目かを数える
  document.querySelectorAll('[data-reader]').forEach(r=>{
    const t=r.querySelector('.reader-track'),n=r.querySelector('.reader-count i');if(!t||!n)return;
    let raf=0;t.addEventListener('scroll',()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{
      const c=[...t.children],x=t.getBoundingClientRect().left;let k=0,best=1e9;
      c.forEach((el,i)=>{const d=Math.abs(el.getBoundingClientRect().left-x-16);if(d<best){best=d;k=i;}});
      if(t.scrollLeft+t.clientWidth>=t.scrollWidth-4)k=c.length-1;
      n.textContent=k+1;});},{passive:true});
  });
})();

// ── 組み上がる演出：ブロックを部品として切り分け、スクロールの量に合わせて1つずつ寄せて、はめていく ──
// 指を止めれば途中で止まり、進めると組み上がる。一度はまった物は、戻しても崩さない。
// JSが動かない時・「動きを減らす」設定の時は、何も隠さない。
(()=>{
  const main=document.querySelector('main');
  if(!main||matchMedia('(prefers-reduced-motion: reduce)').matches||/[?&]noasm\b/.test(location.search))return;
  let vh=innerHeight; const vw=innerWidth, dock=document.querySelector('.dock'), dockH=dock?dock.getBoundingClientRect().height:0;
  const GROUP='DIV,OL,UL,DL,SECTION,ARTICLE,NAV', blocks=[];
  function skip(el){
    return el.hidden||!el.offsetParent||el.matches('script,style,template,dialog,canvas,form,br,wbr,.rig-deck,.debug-toggle,.debug-panel')||!!el.querySelector('canvas,.rig-deck');
  }
  function collect(box,depth){
    for(const el of box.children){
      if(skip(el))continue;
      const r=el.getBoundingClientRect(); if(r.height<1)continue;
      const group=GROUP.includes(el.tagName)&&el.children.length>=2&&!el.matches('.reader,.reel-strip,.numbers,.plan-sheet,table,figure,.guide-plate');
      if(depth<3&&(el.matches('.wrap,.spread,.cover-inner')||(group&&r.height>vh*.62)))collect(el,depth+1);
      else blocks.push(el);
    }
  }
  for(const sec of main.children)collect(sec,0);
  // ── 準備は「読む → 書く」をまとめて行う（1つずつ読み書きすると、そのたびに画面全体を測り直して、開いた直後に止まる）──
  const cand=blocks.map(el=>({el,r:el.getBoundingClientRect()}));           // 読む：場所
  let lastTop=null,col=0,side=0; const picked=[];
  for(const c of cand){
    const el=c.el,r=c.r;
    if(r.top<vh*.92){lastTop=null;continue;} // 開いた時にもう見えている物は、さわらない
    const cs=getComputedStyle(el);                                          // 読む：動きの有無
    const busy=cs.transform!=='none'||el.getAnimations().length>0||cs.position==='sticky'||cs.position==='fixed';
    const media=el.matches('figure,picture,img,.photo,table,.reader,.reel-strip,.plan-sheet,.guide-plate,.area-map,.growth')||(!!el.querySelector('img,picture')&&!el.querySelector('h2,h3,p'));
    if(lastTop!==null&&Math.abs(r.top-lastTop)<8)col++;else col=0; lastTop=r.top;
    const small=r.width<vw*.6; let dx=0,dy=0,rot=0,sc=1;
    if(busy){}
    else if(small){dy=54;sc=.86;rot=(col%2?1:-1)*3;dx=(col%2?1:-1)*14;}          // 横に並ぶ小さい部品：下から、少し傾いて
    else if(media){const s=(side++%2)?-1:1;dx=74*s;dy=26;rot=2*s;sc=.93;}         // 絵・写真・表：右、左、と交互に寄ってくる
    else{dy=52;}                                                                  // 文字のかたまり：下から
    picked.push({el,dx,dy,rot,sc,col,h:r.height,p:0,t:0,lp:-1,near:false,tf:false,done:false,go:false});
  }
  if(!picked.length)return;
  // 見出しは、言葉のまとまりごとに順に出す。行の折り返しが変わるなら、やめる。（これも、読む→書く→読む→書く、の4回だけ）
  const heads=[];
  for(const it of picked)for(const h of it.el.matches('h2,h3')?[it.el]:it.el.querySelectorAll(':scope>h2,:scope>h3,:scope>.section-title>h2')){
    if(!h.querySelector('wbr')||[...h.childNodes].some(n=>n.nodeType===1&&!n.matches('wbr,br')))continue;
    heads.push({h,before:h.offsetHeight,keep:h.innerHTML,n:0});
  }
  for(const o of heads)for(const n of [...o.h.childNodes]){
    if(n.nodeType!==3||!n.data.trim())continue;
    const s=document.createElement('span');s.className='rv-w';s.style.setProperty('--i',o.n++);s.textContent=n.data;n.replaceWith(s);
  }
  for(const o of heads)o.ok=o.n>=2&&o.h.offsetHeight===o.before;
  for(const o of heads){if(o.ok){o.h.classList.add('rv-h');o.h._keep=o.keep;}else o.h.innerHTML=o.keep;}
  const items=picked;
  for(const it of items){it.el.classList.remove('waiting','cut-reveal');it.el.classList.add('asm');} // 前の仕組みの「待ち」は外す（こちらで出す）
  if(!items.length)return;
  const ease=p=>1-Math.pow(1-p,3);
  function paint(it){
    if(it.p===it.lp)return; it.lp=it.p;                                    // 変わっていない物には、さわらない
    const e=ease(it.p), k=1-e, s=it.el.style;
    s.opacity=Math.min(1,it.p*1.7).toFixed(3);
    if(it.tf)s.transform=`translate3d(${(it.dx*k).toFixed(1)}px,${(it.dy*k).toFixed(1)}px,0) rotate(${(it.rot*k).toFixed(2)}deg) scale(${(1-(1-it.sc)*k).toFixed(4)})`;
  }
  // 遠くにある物は「透明」にするだけ。近づいた物だけ、動かす用意をする（全部いっぺんに用意すると重い）
  function arm(it){it.near=true;it.el.classList.add('asm-near');if(it.dx||it.dy||it.rot||it.sc!==1){it.tf=true;it.lp=-1;}}
  function finish(it){
    it.done=true; const el=it.el, s=el.style;
    s.removeProperty('opacity');s.removeProperty('transform');el.classList.remove('asm','asm-near');
    setTimeout(()=>{el.classList.remove('asm-go');for(const h of el.matches('.rv-h')?[el]:el.querySelectorAll('.rv-h')){h.classList.remove('rv-h');if(h._keep!=null){h.innerHTML=h._keep;h._keep=null;}}},1700);
  }
  items.forEach(paint);
  let raf=0,last=0;
  function frame(now){
    raf=0; const dt=last?Math.min(64,now-last):16; last=now; const gain=1-Math.exp(-dt/105);
    const atEnd=innerHeight+scrollY>=document.documentElement.scrollHeight-6;
    const line=vh-dockH-6, range=Math.min(vh*.38,330);
    const tops=items.map(it=>{ // 読むのを先にまとめる（書くのは後）
      if(it.done)return 0; const r=it.el.getBoundingClientRect(), k=it.tf?1-ease(it.p):0;
      return [r.top-it.dy*k-(it.sc!==1&&k?it.el.offsetHeight*(1-it.sc)*k/2:0), r.bottom];
    });
    let moving=false;
    items.forEach((it,i)=>{
      if(it.done)return; const [top,bottom]=tops[i];
      if(!it.near&&top<vh*1.6)arm(it);
      if(top>vh+30){it.t=0;it.p=0;}                // 写真の読み込みなどで画面の下へ押し出された物は、組み直す
      let t=(line-top)/range-Math.min(it.col,3)*.12; if(atEnd&&top<vh)t=1; t=Math.max(0,Math.min(1,t));
      if(t>it.t)it.t=t;
      if(bottom<0){it.p=it.t=1;}                    // 飛び越えた物は、すぐ完成
      const d=it.t-it.p;
      if(d<.003)it.p=it.t; else{it.p+=d*gain;moving=true;}
      if(!it.go&&it.p>.22){it.go=true;it.el.classList.add('asm-go');}
      if(it.go&&it.p===0){it.go=false;it.el.classList.remove('asm-go');}
      if(it.p>=.999)finish(it); else paint(it);
    });
    if(moving)raf=requestAnimationFrame(frame); else last=0;
  }
  const kick=()=>{if(!raf)raf=requestAnimationFrame(frame);};
  addEventListener('scroll',kick,{passive:true});
  addEventListener('resize',()=>{vh=innerHeight;kick();});
  addEventListener('load',kick);
  addEventListener('pageshow',e=>{if(e.persisted){items.forEach(it=>{if(!it.done){it.p=it.t=1;finish(it);}});}});
  kick();
})();


// ── 背景：管の断面のような丸が、ゆっくり下から上へ流れる（止まっていても、画面が少しずつ変わる）──
(()=>{
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||document.querySelector('.p-fmain,form'))return;
  const L='rgba(201,230,154,', D='rgba(18,53,58,';
  // [種類, 大きさvmin, 始まりx, 途中x, 終わりx (vw), 秒, 色]
  const set=[['soft',46,8,22,14,64,L+'.11)'],['ring',30,78,66,84,52,D+'.13)'],['soft',34,62,50,70,71,D+'.07)'],
             ['ring',20,24,36,18,45,L+'.24)'],['soft',58,92,80,96,83,L+'.08)'],['ring',13,48,56,44,38,D+'.12)'],['ring',38,4,12,-2,67,L+'.16)']];
  const box=document.createElement('div');box.className='drift';box.setAttribute('aria-hidden','true');
  set.forEach(([k,d,x0,xm,x1,t,c],i)=>{const o=document.createElement('i');o.className=k;
    o.style.cssText=`--d:${d}vmin;--x0:${x0}vw;--xm:${xm}vw;--x1:${x1}vw;--t:${t}s;--w:${-(t*((i*37)%100)/100).toFixed(1)}s;--c:${c}`;box.append(o);});
  document.body.append(box);
  document.addEventListener('visibilitychange',()=>box.classList.toggle('sleep',document.hidden));
})();

// ── 押した時の反応と、画面の移り変わり ──
// 丸いボタン＝水の輪が広がる。四角いボタン＝板金に光が走る。色がいっしゅん反転して、押した所から次の画面の幕が広がる。
(()=>{
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root=document.documentElement;
  const HOT='a[href],button,[role=button],summary,label.chip,.chips button';
  const hostOf=t=>{const h=t&&t.closest&&t.closest(HOT);return h&&!h.disabled&&!h.closest('#rig,.reader-track,[data-notap]')?h:null;};
  const isRound=(h,r)=>{if(h.closest('.dock'))return true;const rad=parseFloat(getComputedStyle(h).borderTopLeftRadius)||0;return rad>=Math.min(r.width,r.height)*.45&&r.width<r.height*1.6;};
  function lum(h){ // その場所の地の色が、明るいか暗いか
    for(let e=h;e&&e!==root;e=e.parentElement){const m=getComputedStyle(e).backgroundColor.match(/[\d.]+/g);
      if(m&&(m.length<4||+m[3]>.5))return (.299*m[0]+.587*m[1]+.114*m[2])/255;}
    return 1;
  }
  let down=null,timer=0,pressed=null;
  function show(h,x,y){
    if(reduce||!h||h._fx)return; h._fx=1; setTimeout(()=>{h._fx=0;},500);
    const r=h.getBoundingClientRect(); if(r.width<8||r.height<8)return;
    const round=isRound(h,r), dock=!!h.closest('.dock'), cs=getComputedStyle(h);
    const fx=document.createElement('div');fx.className='tapfx '+(round?'round':'rect');
    fx.style.cssText=`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${dock?'0':cs.borderRadius};--ink:${lum(h)>.55?'rgba(18,53,58,.3)':'rgba(217,238,168,.5)'}`;
    const i=document.createElement('i'), b=document.createElement('b');
    if(round){const cx=dock?r.width/2:x-r.left, cy=dock?r.height*.42:y-r.top, R=Math.hypot(Math.max(cx,r.width-cx),Math.max(cy,r.height-cy));
      i.style.cssText=`left:${cx-R}px;top:${cy-R}px;width:${R*2}px;height:${R*2}px`;}
    fx.append(i,b);document.body.append(fx);setTimeout(()=>fx.remove(),700);
    // 押している間：少し沈む。ボタンらしい物は色が反転する（写真や絵が入った物・選ぶボタンは反転させない）
    const inv=!h.hasAttribute('aria-pressed')&&!h.querySelector('img,picture,canvas,video')&&(h.matches('button,.button,.insta-cta,[class*="btn"],[class*="cta"]')||dock)&&r.width<innerWidth*.96;
    h.classList.remove('tp-out');h.classList.add('tp');if(inv)h.classList.add('tp-inv');pressed=h;
  }
  function release(delay){const h=pressed;if(!h)return;pressed=null;
    setTimeout(()=>{h.classList.add('tp-out');h.classList.remove('tp','tp-inv');setTimeout(()=>h.classList.remove('tp-out'),420);},delay||0);}
  addEventListener('pointerdown',e=>{if(e.button)return;const h=hostOf(e.target);if(!h)return;
    down={h,x:e.clientX,y:e.clientY};clearTimeout(timer);timer=setTimeout(()=>down&&show(down.h,down.x,down.y),70);},{passive:true});
  addEventListener('pointermove',e=>{if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>9){clearTimeout(timer);down=null;release(0);}},{passive:true});
  for(const ev of ['pointerup','pointercancel'])addEventListener(ev,()=>{clearTimeout(timer);release(160);if(ev==='pointercancel')down=null;},{passive:true});
  addEventListener('scroll',()=>{clearTimeout(timer);if(pressed)release(0);},{passive:true});

  // 画面の移り変わり
  let busy=false;
  function cover(h,x,y){
    const r=h.getBoundingClientRect(), round=isRound(h,r), c=document.createElement('div');
    if(round){const dock=!!h.closest('.dock');x=dock?r.left+r.width/2:x;y=dock?r.top+r.height*.42:y;
      c.className='pt-cover c';c.style.cssText=`--ptx:${x}px;--pty:${y}px`;}
    else{c.className='pt-cover r';c.style.cssText=`--pt-t:${Math.max(0,r.top)}px;--pt-l:${Math.max(0,r.left)}px;--pt-r:${Math.max(0,innerWidth-r.right)}px;--pt-b:${Math.max(0,innerHeight-r.bottom)}px;--pt-rad:${getComputedStyle(h).borderTopLeftRadius||'0px'};--ptx:${x}px;--pty:${y}px`;}
    document.body.append(c);return {c,k:round?'c':'r',x,y};
  }
  addEventListener('click',e=>{
    const h=hostOf(e.target), x=down?down.x:e.clientX, y=down?down.y:e.clientY; down=null;
    if(h)show(h,x||innerWidth/2,y||innerHeight/2); release(200);
    if(reduce||busy||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    const a=e.target.closest&&e.target.closest('a[href]'); if(!a||a.target&&a.target!=='_self'||a.hasAttribute('download'))return;
    let u;try{u=new URL(a.href,location.href);}catch(_){return;}
    if(!/^https?:$/.test(u.protocol)||u.origin!==location.origin)return;
    const same=u.pathname===location.pathname&&u.search===location.search;
    if(same&&!u.hash)return;                       // 同じ画面への再読みこみは、そのまま
    let target=null;
    if(same){try{target=document.getElementById(decodeURIComponent(u.hash.slice(1)));}catch(_){}
      if(!target)return; const tr=target.getBoundingClientRect(); if(tr.top>-innerHeight*.6&&tr.top<innerHeight*.9)return;} // すぐ近くなら、幕は出さない
    e.preventDefault(); busy=true;
    const k=cover(a,x||innerWidth/2,y||innerHeight/2);
    setTimeout(()=>{
      if(target){ // 同じ画面の中：幕の裏で場所を移してから、ひらく
        history.pushState(null,'',u.hash); target.scrollIntoView({block:'start',behavior:'auto'});
        setTimeout(()=>{k.c.classList.add('open');setTimeout(()=>{k.c.remove();busy=false;},640);},130);
      }else{
        try{sessionStorage.setItem('pt',JSON.stringify({t:Date.now(),k:k.k,x:Math.round(k.x),y:Math.round(k.y)}));}catch(_){}
        location.href=u.href; setTimeout(()=>{k.c.remove();busy=false;},3500);   // 進めなかった時は、幕を外す
      }
    },450);
  });
  // 戻るボタンで帰ってきた時に、幕が残らないように
  addEventListener('pageshow',e=>{if(e.persisted){document.querySelectorAll('.pt-cover,.tapfx').forEach(n=>n.remove());busy=false;root.classList.remove('pt-in','pt-open','pt-c','pt-r');}});
  // 次の画面：文字の準備ができたら、幕をひらく
  if(root.classList.contains('pt-in')){
    const p=window.__pt||{k:'c',x:innerWidth/2,y:innerHeight/2};
    root.style.setProperty('--ptx',p.x+'px');root.style.setProperty('--pty',p.y+'px');
    let opened=false;const open=()=>{if(opened)return;opened=true;root.classList.add('pt-open',p.k==='r'?'pt-r':'pt-c');setTimeout(()=>root.classList.remove('pt-in','pt-open','pt-c','pt-r'),680);};
    const ready=()=>{const f=document.fonts&&document.fonts.ready;setTimeout(open,520);if(f)f.then(()=>setTimeout(open,90));};
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
  }
  const pre=new Image();pre.src='img/logo-silver.png';
})();

// ── キャラが生きている：息・ゆれ（CSS）、まばたき（絵の中に入っている）、さわると動く ──
// 絵は img/chara/mini/名前.webp（まばたき入り）と 名前-still.webp（止まった絵）。
(()=>{
  const sel='img[src*="chara/mini/"]';
  if(!document.querySelector(sel))return;
  const BLINK=new Set(['fujii-point','fujii-stop','nakagawa-ask','nakagawa-memo','nakagawa-wow','narumi-guide','narumi-lean','lily-thumb','lily-wave','lily-stand']);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){
    // 「動きを減らす」設定：まばたきしない絵に替えるだけ
    const fix=u=>u.replace(/chara\/mini\/([a-z-]+?)(-still)?\.webp/,(m,n)=>BLINK.has(n)?'chara/mini/'+n+'-still.webp':m);
    const swap=()=>{
      document.querySelectorAll(sel).forEach(i=>{const u=i.getAttribute('src'),v=fix(u);if(u!==v)i.setAttribute('src',v);});
      document.querySelectorAll('source[srcset*="chara/mini/"]').forEach(s=>{const u=s.getAttribute('srcset'),v=fix(u);if(u!==v)s.setAttribute('srcset',v);});
    };
    swap();new MutationObserver(swap).observe(document.body,{subtree:true,attributes:true,attributeFilter:['src']});
    return;
  }
  const SIZE={'fujii-nod':[259,719],'fujii-point':[332,720],'fujii-stop':[311,720],'lily-stand':[316,690],'lily-thumb':[317,690],'lily-wave':[335,690],
    'nakagawa-ask':[289,689],'nakagawa-memo':[261,690],'nakagawa-wow':[294,690],'narumi-guide':[392,767],'narumi-lean':[337,770],'narumi-thumb':[323,769]};
  const POSES={fujii:['point','stop','nod'],nakagawa:['ask','wow','memo'],narumi:['guide','lean','thumb'],lily:['thumb','wave','stand']};
  // さわるたびに、ちがう動き：[動き, 長さms, 出すマーク]
  const SEQ=[['hop',720,'note'],['pose',460,'bang'],['shake',640,'sweat'],['spin',860,'spark'],['tilt',1050,'question'],['pose',460,'bulb'],['big',950,'note']];
  const file=n=>'img/chara/mini/'+n+'.webp';
  const nameOf=img=>((img.currentSrc||img.src||'').match(/chara\/mini\/([a-z]+)-([a-z]+)/)||[]).slice(1);
  const hostOf=img=>img.closest('.talk-face')||img;
  const busy=new WeakSet(),taps=new WeakMap(),held=new WeakMap(),steps=new WeakMap(),seen=new Set(),warm=new Set();
  let emoReady=false;
  function preload(who,cur){
    if(!emoReady){emoReady=true;['note','bang','sweat','spark','question','bulb'].forEach(k=>{new Image().src='img/art/emo-'+k+'.webp';});}
    if(!POSES[who]||warm.has(who+cur))return;warm.add(who+cur);
    POSES[who].forEach(p=>{if(p===cur)return;new Image().src=file(who+'-'+p);warmMove(who+'-'+cur,who+'-'+p);});   // 今出ている絵は取り直さない
  }
  function emote(host,kind){
    const r=host.getBoundingClientRect(),e=new Image();
    e.className='chara-emo';e.alt='';e.setAttribute('aria-hidden','true');e.src='img/art/emo-'+kind+'.webp';
    const x=Math.max(4,Math.min(document.documentElement.clientWidth-42,r.left+r.width*.62));
    e.style.left=(x+scrollX)+'px';e.style.top=(r.top+scrollY-30)+'px';
    e.onerror=()=>e.remove();e.addEventListener('animationend',()=>e.remove());
    document.body.append(e);
  }
  // 画面で本当に見えているか（上に張り付く3Dの枠などの下に、かくれていないか）
  function shown(host){
    const r=host.getBoundingClientRect(),e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    return !!e&&(e===host||host.contains(e));
  }
  function play(host,kind,ms){
    busy.add(host);host.classList.add('act-'+kind);host.classList.toggle('chara-up',shown(host));
    setTimeout(()=>{host.classList.remove('act-'+kind,'chara-up');busy.delete(host);},ms+30);
  }
  // 小さな動き（ひとりでに動く時・ポーズがもどる時）。さわられたら、すぐゆずる
  const soft=new WeakMap();
  function hush(host){const k=soft.get(host);if(!k)return;clearTimeout(k.t);host.classList.remove(k.c,'chara-up');soft.delete(host);}
  function nudge(host,kind,ms){
    if(busy.has(host))return;hush(host);
    if(!shown(host))return;
    const c='act-'+kind;host.classList.add(c,'chara-up');
    soft.set(host,{c,t:setTimeout(()=>{host.classList.remove(c,'chara-up');soft.delete(host);},ms+30)});
  }
  // ── 動きのシート：ポーズからポーズへ、「あいだのコマ」を1枚ずつ見せる（かくかくさせない）──
  // 絵は img/chara/move/キー.webp（コマが横一列）。数字は [コマ幅, コマ高さ, コマ数]（元の絵の画素）。
  // この表は _代理の追加/movestrip.py の結果から作る（手で書かない）。逆むきは、同じ絵を後ろから再生する。
  const MOVES={'fujii-point_nod':[336,720,16],'fujii-point_stop':[372,720,16],'fujii-stop_nod':[320,725,16],'lily-thumb_stand':[318,690,16],'lily-thumb_wave':[344,690,16],'lily-wave_stand':[384,690,16],'nakagawa-ask_memo':[296,690,16],'nakagawa-ask_wow':[334,690,16],'nakagawa-wow_memo':[292,699,16],'narumi-guide_lean':[392,770,16],'narumi-guide_thumb':[404,769,16],'narumi-lean_thumb':[360,770,16]};
  const FRAME=34;   // 1コマの長さ（ミリ秒）
  const stepOK=(()=>{try{document.createElement('i').animate([{opacity:1},{opacity:1}],{duration:1,easing:'steps(2, jump-none)'}).cancel();return true;}catch(e){return false;}})();
  const strips=new Map();
  const stripUrl=k=>'img/chara/move/'+k+'.webp';
  const moveOf=(a,b)=>{const n=a.indexOf('-')+1,k1=a+'_'+b.slice(n),k2=b+'_'+a.slice(n);return MOVES[k1]?[k1,false]:MOVES[k2]?[k2,true]:[null,false];};
  function warmMove(a,b){
    const [k]=moveOf(a,b);if(!k||!stepOK||strips.has(k))return;
    const im=new Image();strips.set(k,null);im.src=stripUrl(k);
    (im.decode?im.decode():new Promise((ok,ng)=>{im.onload=ok;im.onerror=ng;})).then(()=>strips.set(k,im),()=>strips.delete(k));
  }
  const picOf=img=>img.parentElement&&img.parentElement.tagName==='PICTURE'?img.parentElement:null;
  const wide=img=>parseFloat(getComputedStyle(img).width)||img.offsetWidth;
  function show(img,url){const pic=picOf(img);if(pic)pic.querySelectorAll('source').forEach(s=>s.setAttribute('srcset',url));img.setAttribute('src',url);}
  // from のポーズから to のポーズへ、コマを順に見せる。終わったら done。再生できない時は 0 を返す
  function glide(img,from,to,w0,done){
    const [key,rev]=moveOf(from,to),im=key&&strips.get(key);
    if(!im)return 0;
    const cs=getComputedStyle(img),bw=parseFloat(cs.width),bh=parseFloat(cs.height);
    if(!(bw>0&&bh>0))return 0;
    const [,ch,n]=MOVES[key],[wa,ha]=SIZE[from],[wb,hb]=SIZE[to],face=!!img.closest('.talk-face');
    const asp=im.naturalWidth/n/im.naturalHeight,k0=Math.min(bw/wa,bh/ha),k1=face?bw/wb:k0,mt=parseFloat(cs.marginTop)||0;
    // コマは「左右まん中・下ぞろえ」で作ってある。今の絵と同じ場所に重なるように、わくの大きさと余白を決める
    const box=(k,h)=>({width:ch*k*asp+'px',height:ch*k+'px',marginTop:mt+(h-ch)*k+'px'}),b0=box(k0,ha),b1=box(k1,hb);
    const st=img.style,p0=rev?'100% 0%':'0% 0%',p1=rev?'0% 0%':'100% 0%',url=stripUrl(key);
    st.maxWidth='none';st.objectFit='cover';st.objectPosition=p0;Object.assign(st,b0);
    if(!face)st.marginInline=(w0-ch*k0*asp)/2+'px';
    show(img,url);
    const dur=n*FRAME;
    const a=img.animate([{objectPosition:p0},{objectPosition:p1}],{duration:dur,easing:'steps('+n+', jump-none)',fill:'forwards'});
    const a2=k1!==k0?img.animate([b0,b1],{duration:dur,easing:'ease-in-out',fill:'forwards'}):null;   // 丸い顔の中は、ポーズで大きさが変わる
    a.onfinish=()=>{
      const mine=img.getAttribute('src')===url;
      a.cancel();if(a2)a2.cancel();
      st.maxWidth=st.objectFit=st.objectPosition=st.width=st.height=st.marginTop='';
      if(mine)done();else st.marginInline='';   // ほかの仕組みが絵を替えていたら、手を出さない
    };
    return dur;
  }
  function hold(host,ms){
    busy.add(host);host.classList.toggle('chara-up',shown(host));
    setTimeout(()=>{host.classList.remove('chara-up');busy.delete(host);},ms);
  }
  // 一時的に、同じキャラの別のポーズへ。少ししたら元にもどす
  function drop(img,k){held.delete(img);clearTimeout(k.timer);img.style.marginInline='';}
  function settle(img){   // 元の絵にもどす（数字も）
    const k=held.get(img);if(!k)return;drop(img,k);
    k.srcs.forEach(([s,v])=>s.setAttribute('srcset',v));
    if(k.w)img.setAttribute('width',k.w);if(k.h)img.setAttribute('height',k.h);
    if(k.cw){img.style.setProperty('--cast-width',k.cw);img.style.setProperty('--cast-height',k.ch);}
    img.setAttribute('src',k.src);
  }
  const theirs=(img,k)=>!(img.getAttribute('src')||'').endsWith(k.now);   // ほかの仕組みが絵を替えた
  function back(img){
    const k=held.get(img);if(!k)return;
    if(theirs(img,k)){drop(img,k);return;}
    const host=hostOf(img);
    if(busy.has(host)){k.timer=setTimeout(()=>back(img),400);return;}   // 動いている最中は、少し待つ
    hush(host);
    const d=glide(img,k.name,k.base,k.w0,()=>settle(img));
    if(d)hold(host,d+40);else{settle(img);nudge(host,'pop',460);}
  }
  function pose(img){
    let k=held.get(img);
    if(k&&theirs(img,k)){drop(img,k);k=null;}
    const [who,cur]=nameOf(img);if(!who||!POSES[who])return 0;
    if(!k){
      const pic=picOf(img);
      k={base:who+'-'+cur,src:img.getAttribute('src'),w:img.getAttribute('width'),h:img.getAttribute('height'),
        cw:img.style.getPropertyValue('--cast-width'),ch:img.style.getPropertyValue('--cast-height'),
        srcs:pic?[...pic.querySelectorAll('source')].map(s=>[s,s.getAttribute('srcset')]):[],w0:wide(img)};
      k.now=k.src;held.set(img,k);
    }
    clearTimeout(k.timer);
    const step=(steps.get(img)||0)+1;steps.set(img,step);
    const others=POSES[who].filter(p=>p!==k.base.slice(who.length+1));
    let next=others[(step-1)%others.length];if(next===cur)next=others[step%others.length];
    const from=who+'-'+cur,to=who+'-'+next,[w,h]=SIZE[to];
    const land=()=>{
      show(img,file(to));img.width=w;img.height=h;
      if(k.cw){img.style.setProperty('--cast-width',w);img.style.setProperty('--cast-height',h);}
      k.name=to;k.now=file(to);
      if(!img.closest('.talk-face')){const d=(k.w0-wide(img))/2;img.style.marginInline=d?d+'px':'';}   // まわりの文字を動かさない
      k.timer=setTimeout(()=>back(img),2600);
    };
    k.now=stripUrl(moveOf(from,to)[0]||'');
    const d=glide(img,from,to,k.w0,land);
    if(!d)land();
    return d;
  }
  function react(img){
    const host=hostOf(img);if(busy.has(host))return;
    hush(host);
    const n=taps.get(host)||0;taps.set(host,n+1);
    const [kind,ms,emo]=SEQ[n%SEQ.length];
    preload(...nameOf(img));
    if(kind==='pose'){const d=pose(img);if(d)hold(host,d+40);else play(host,'pop',ms);}else play(host,kind,ms);
    emote(host,emo);
  }
  const io=window.IntersectionObserver?new IntersectionObserver(es=>es.forEach(e=>{
    e.target.classList.toggle('rest',!e.isIntersecting);
    if(e.isIntersecting){seen.add(e.target);}else seen.delete(e.target);
  }),{rootMargin:'60px'}):null;
  document.querySelectorAll(sel).forEach(img=>{
    const host=hostOf(img);
    img.classList.add('chara');img.draggable=false;img.style.setProperty('--cd',(-Math.random()*6).toFixed(2)+'s');
    host.classList.add('chara-host');
    host.addEventListener('click',()=>react(img));
    if(io){img.classList.add('rest');io.observe(img);}
  });
  // さわっていなくても、ときどき小さく動く（見えている子を、ひとりだけ）
  function fidget(){
    setTimeout(fidget,5200+Math.random()*4200);
    if(document.hidden)return;
    const pool=[...seen].filter(i=>i.isConnected&&!busy.has(hostOf(i)));if(!pool.length)return;
    const img=pool[Math.floor(Math.random()*pool.length)],kind=Math.random()<.5?['tilt',1050]:['nod',700];
    nudge(hostOf(img),kind[0],kind[1]);
  }
  setTimeout(fidget,3800);
})();
