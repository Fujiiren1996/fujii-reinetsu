(() => {
  const api=InsulationSpec,s=api.read(new URLSearchParams(location.search)), $=id=>document.getElementById(id);
  const host=$('rig'),fallback=$('rigPoster'),prefs=matchMedia('(prefers-reduced-motion: reduce)');
  const titles=['裸の状態','保温材をかぶせる','外装を巻く','仕上げを納める'];
  let viewer=null,boot=null,serial=0,pending=true,near=false,visible=false,failed=false,zoom=false;
  const load=src=>new Promise((ok,no)=>{let el=document.createElement('script');el.src=src;el.onload=ok;el.onerror=no;document.head.append(el);});
  const castSizes={"nakagawa-wow": [294, 690], "fujii-nod": [259, 719], "fujii-point": [332, 720], "nakagawa-memo": [261, 690], "fujii-stop": [311, 720], "nakagawa-ask": [289, 689]};
  function pose(img,name){
    if(!img)return;
    const [w,h]=castSizes[name];img.width=w;img.height=h;img.style.setProperty("--cast-width",w);img.style.setProperty("--cast-height",h);img.src="img/chara/mini/"+name+".webp";
  }
  function stop(){viewer?.dispose();viewer=null;host.classList.remove('live');}
  function plain(){return prefs.matches||failed||!window.IntersectionObserver||!window.ResizeObserver;}
  // When WebGL is unavailable, keep new layer combinations legible in section.
  function needsSection(){
    return s.core==='none'||s.cover==='none'||s.finish==='none'||s.cover==='paper'||
      ['pvc','paint'].includes(s.finish)||s.type==='square';
  }
  function sectionImage(){
    const square=s.type==='square',base=s.type==='pipe'?30.25:45;
    const outline=(r,fill,stroke='',width=0,dash='')=>{
      const style='fill="'+fill+'" stroke="'+(stroke||'none')+'" stroke-width="'+width+'" stroke-dasharray="'+(dash||'none')+'"';
      return square?'<rect x="'+(-r-8)+'" y="'+(-r)+'" width="'+(2*r+16)+'" height="'+2*r+'" '+style+'/>':
        '<circle r="'+r+'" '+style+'/>';
    };
    const get=id=>MaterialBook.items.find(m=>m.id===id);
    let r=base;
    const pieces=[outline(r,s.type==='pipe'?'#5e302c':'#b9c2c4'),outline(r-3,'#23383b')];
    const ring=(th,color,dash='')=>{pieces.push(outline(r+th/2,'none',color,th,dash));r+=th;};
    if(s.stage>=1)ring(Number(s.thickness),get(s.core).color);
    if(s.stage>=2&&s.cover!=='none')ring(2.2,s.cover==='algcc'?MaterialBook.foilColors[s.foil][1]:get(s.cover).color);
    const net=['hex','white'].includes(s.finish),metal=s.stage===3&&!net;
    if(s.stage===3)ring(net?2:3,s.finish==='paint'?MaterialBook.colors[s.color][1]:s.finish==='white'?MaterialBook.netColors[s.net][1]:s.finish==='hex'?MaterialBook.hexColors[s.hexc][1]:get(s.finish).color,net?'3 2':'');
    if(square&&s.pins!=='off'&&!metal){
      const seat=s.stage>0&&(net?s.stage===3:s.stage>=(s.cover==='none'?1:2));
      for(let i=0;i<4;i++){
        const foot=base+(i%2?8:0),end=(s.stage?r:base+Number(s.thickness))+(i%2?8:0);
        const halfWidth=base+(i%2?0:8),cap=!/^washer/.test(s.pins),size=halfWidth*(cap ? 0.08 : 0.095);
        for(const across of [-halfWidth/2,halfWidth/2]){
          const head=!seat?'':cap?`<path d="M${-size} ${-end} a${size} ${size} 0 0 1 ${size*2} 0Z" fill="${s.pins==='white'?'#fff':s.pins==='black'?'#1c1d1f':'#bfc4c6'}"/>`:
            `<path d="M${-size} ${-end} h${size*2} M0 ${-end} l${size*.82} -1" stroke="${s.pins==='washerBlack'?'#1c1d1f':'#e3e6e7'}"/>`;
          pieces.push(`<g transform="rotate(${90*i}) translate(${across} 0)" stroke="#969e9e" stroke-width=".9"><path fill="none" d="M0 ${-foot} V${-end-(seat?0:4)}"/>${head}</g>`);
        }
      }
    }
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-130 -118 260 236">'+pieces.join('')+'</svg>');
  }
  async function render(layer=0){
    const token=++serial;pending=true;
    fallback.src=plain()&&needsSection()?sectionImage():'img/'+s.type+'-'+s.stage+'.webp';
    if(plain()){stop();return;}
    if(!near)return;
    try{
      boot??=load('vendor/three/book-three.min.js').then(()=>load('js/book-viewer.js')).then(()=>load('js/assembly.js'));
      await boot;if(token!==serial||plain()||!near)return;
      if(!viewer){viewer=MaterialBookViewer.createViewer(host);viewer.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;refresh();},{once:true});}
      await viewer.assemble({...s},layer);
      if(token!==serial||!viewer)return;
      pending=false;host.classList.add('live');viewer.closeup(zoom);viewer.visible(visible&&!document.hidden);
    }catch(error){console.warn('断面模型を工程図に切り替えました。',error);if(token===serial){failed=true;stop();refresh();}}
  }
  function refresh(layer=0, changed){
    api.normalize(s);const steps=api.steps(s),stage=s.stage,kind=api.lists.type[s.type];
    $('stageNumber').textContent='0'+(steps.indexOf(stage)+1)+' / 0'+steps.length;$('sampleName').textContent=kind;
    $('stageTitle').textContent=titles[stage];
    const isNet=['hex','white'].includes(s.finish);
    $('stageText').textContent=[{pipe:'冷たい管に水滴がつきます。',round:'空気を送る丸いダクト。らせん状のはぜをたどれます。',square:'空気を送る四角いダクト。端のフランジと平らな面を見てください。'}[s.type],
      (s.type==='pipe'?'割れ目を開いて管を包みます。':'ダクトの面に保温材を沿わせます。')+'端に見える層の厚みは'+s.thickness+'mmです。',
      api.lists.cover[s.cover]+'を端から巻きます。露出した端で、内側の保温材と見比べられます。',
      isNet?api.lists.finish[s.finish]+'を沿わせます。六角の網目から'+(s.cover==='none'?api.lists.core[s.core]:s.cover==='paper'?'難燃原紙の銀面':/b/.test(s.cover.slice(3))?api.coverShort[s.cover]+'の面':s.cover.toUpperCase()+'の銀箔')+'が見えます。':s.finish==='pvc'?'樹脂カバーの重ね目を閉じ、同じアイボリーのカバーピンで端から留めます。':'板金を外側から回し、合わせ目を重ねます。端の細い盛り上がりがビードです。'][stage];
    if(s.type==='square'&&s.pins!=='off'){
      const lastSurface=s.cover==='none'?1:2;
      const seated=/^washer/.test(s.pins)?(s.pins==='washerBlack'?'黒い':'')+'座金を当て、鋲の先を折ります。':api.pinNames[s.pins]+'で鋲の先を覆います。';
      const fastening=stage===0?'各面に鋲を2列、4本ずつ立てます。':stage===3&&!isNet?'留め具は板金の内側に納まります。':
        isNet&&stage<3||stage<lastSurface?'保温板を貫いた鋲の先が出ています。':(isNet?'金網の上から':'')+seated;
      $('stageText').textContent+=' '+fastening;
    }
    const question=document.querySelector('[data-lab-question]');
    if(question){
      pose(question,stage===3?'nakagawa-wow':'nakagawa-ask');
    }
    const voice=$('labVoice');
    if(voice){
      const core=s.core==='none'?'下地だけを見てください。':s.core==='gcb'?'黒いガラスクロスを貼った、グラスウールの板です。':api.lists.core[s.core]+'を'+s.thickness+'mm巻きます。';
      const cover={none:'外装を外すと保温材が見えます。',alk:'ALKの細いしわを見てください。',algc:'ALGCは格子が浮いています。',algcc:'色を焼き付けたALGCです。'+MaterialBook.foilColors[s.foil][0]+'です。',paper:'難燃原紙は銀の面が張っています。',alkb:'黒いALKです。つやのある黒です。',alkbm:'黒いALKの、つや消しです。',algcb:'黒いALGCです。織り目の格子が見えます。',algcbm:'黒いALGCの、つや消しです。'}[s.cover];
      const finish={
        none:'仕上げを外して内側を見ます。',
        paint:MaterialBook.colors[s.color][0]+'の板金をかぶせます。',
        pvc:'このピンで樹脂の重ね目を留めます。',
        hex:s.hexc==='zinc'?'亀甲金網は16mm目です。':'樹脂で包んだ、'+MaterialBook.hexColors[s.hexc][0]+'の亀甲金網です。',white:'カラー金網の'+MaterialBook.netColors[s.net][0]+'です。5mm目です。',
        galv:'ガルバの細かい模様を見てください。',inox:'ステンレスに光が映っています。'
      }[s.finish];
      const pin=s.pins==='off'?'鋲のない面を見てください。':stage===3&&!isNet?'留め具は板金の内側です。':stage===3?'留め具は網の外です。':'面から鋲が出ています。';
      const bare={pipe:'裸の管に水滴がついています。',round:'丸ダクトのはぜをたどってみてください。',square:'角ダクトは平らな四面です。'}[s.type];
      voice.textContent=({core,thickness:core,cover,finish,pins:pin})[changed] || [bare,core,cover,finish][stage];
      pose(voice.closest('figure').querySelector('img'),stage===0?'fujii-point':stage===3?'fujii-stop':'fujii-nod');
    }
    const materialQuery=new URLSearchParams({from:'lab',...s});
    const baseId={pipe:'water',round:'spiral',square:'duct'}[s.type];
    const rows=[[baseId,kind]];
    if(stage>0)rows.push([s.core,api.lists.core[s.core]+' '+s.thickness+'mm']);
    if(stage>1&&s.cover!=='none')rows.push([s.cover,api.coverShort[s.cover]+(s.cover==='algcc'?'・'+MaterialBook.foilColors[s.foil][0]:'')]);
    if(stage>2)rows.push([s.finish,api.lists.finish[s.finish]+(s.finish==='paint'?'・'+MaterialBook.colors[s.color][0]:s.finish==='white'?'・'+MaterialBook.netColors[s.net][0]:s.finish==='hex'&&s.hexc!=='zinc'?'・'+MaterialBook.hexColors[s.hexc][0]:'')]);
    const chips=rows.map(([id,label])=>{
      const m=MaterialBook.items.find(item=>item.id===id),a=document.createElement('a');
      a.href='materials.html?'+materialQuery+'#'+id;a.className='sample-chip';
      a.setAttribute('aria-label',label+'の素材見本を見る');
      const swatch=document.createElement('i');swatch.style.backgroundImage='url('+m.preview+')';
      if(id==='paint'){swatch.style.backgroundImage='none';swatch.style.backgroundColor=MaterialBook.colors[s.color][1];}
      if(id==='algcc'){swatch.style.backgroundColor=MaterialBook.foilColors[s.foil][1];swatch.style.backgroundBlendMode='multiply';}
      if(id==='hex')swatch.style.backgroundImage='url('+MaterialBook.hexPreview(s.hexc)+')';
      if(id==='white')swatch.style.backgroundImage='url('+MaterialBook.netPreview(s.net)+')';
      a.append(swatch,document.createTextNode(label));return a;
    });
    if(s.type==='square'){
      const tag=document.createElement(s.pins==='off'?'span':'a');tag.className='sample-chip';
      if(s.pins!=='off')tag.href='materials.html?'+materialQuery+'#fasteners';
      tag.textContent='鋲：'+api.pinNames[s.pins];chips.push(tag);
    }
    $('labSpec').replaceChildren(...chips);$('openBook').href='materials.html?'+materialQuery+'#'+rows[rows.length-1][0];
    $('labContact').href='form.html?'+new URLSearchParams({purpose:'quote',case:s.type+'-lab',...s});
    for(const el of document.querySelectorAll('[data-layer]')){el.hidden=false;el.classList.toggle('ahead',Number(el.dataset.layer)>stage);}
    document.querySelectorAll('[data-pick]').forEach(el=>el.value=s[el.dataset.pick]);
    document.querySelectorAll('.chips button[data-value]').forEach(b=>{const k=b.parentElement.dataset.for,on=b.dataset.value===s[k];b.disabled=(k!=='core'&&s.core==='none'&&b.dataset.value!=='none')||(s.type==='square'&&b.dataset.value==='pvc')||(s.type!=='square'&&b.dataset.value==='gcb');b.setAttribute('aria-pressed',String(on));b.classList.toggle('waiting',on&&s[k]!=='none'&&stage<(k==='cover'?2:k==='finish'?3:1));});
    document.querySelectorAll('[data-model]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.model===s.type)));
    $('pinRow').hidden=s.type!=='square';
    document.querySelectorAll('[data-pins]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pins===s.pins)));
    $('labColors').hidden=s.finish!=='paint';
    $('labColorName').textContent=MaterialBook.colors[s.color][0];
    $('labPalette').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.color===s.color)));
    $('labFoilColors').hidden=s.cover!=='algcc';
    $('labFoilName').textContent=MaterialBook.foilColors[s.foil][0];
    $('labFoilPalette').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.color===s.foil)));
    $('labHexColors').hidden=s.finish!=='hex';
    $('labHexName').textContent=MaterialBook.hexColors[s.hexc][0];
    $('labHexPalette').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.color===s.hexc)));
    $('labNetColors').hidden=s.finish!=='white';
    $('labNetName').textContent=MaterialBook.netColors[s.net][0];
    $('labNetPalette').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.color===s.net)));
    $('backStage').disabled=stage===0;
    $('nextStage').disabled=steps.length===1;
    const advance=$('nextStage');
    advance.textContent=steps.length===1?'裸の状態':stage===steps.at(-1)?'裸の状態に戻す':'おまかせで進む　';
    if(steps.length>1&&stage!==steps.at(-1)){
      const arrow=document.createElement('span');
      arrow.className='tool-mark next';arrow.setAttribute('aria-hidden','true');advance.append(arrow);
    }
    fallback.alt=kind+'・'+titles[stage]+(plain()&&needsSection()?'の断面略図':'の標準仕様の工程図');
    $('rigHint').textContent=plain()?(needsSection()?'選んだ仕様の断面図（外装・仕上げは厚みを強調）':'標準仕様の工程図'):'横になぞって回転 · タップで次へ';
    $('rigZoom').hidden=plain();render(layer);
  }
  function step(next){const old=s.stage;s.stage=next;refresh(next>old?next:0);}
  function forward(){const steps=api.steps(s);step(steps[(steps.indexOf(s.stage)+1)%steps.length]);}
  function back(){const steps=api.steps(s);step(steps[Math.max(0,steps.indexOf(s.stage)-1)]);}
  const chipName={rubber:'エアロ',gcb:'黒クロス板',alk:'ALK',algc:'ALGC',algcc:'ALGC カラー',alkb:'ALK 黒',alkbm:'ALK 黒・つや消し',algcb:'ALGC 黒',algcbm:'ALGC 黒・つや消し',hex:'亀甲金網 16mm',white:'カラー金網 5mm',galv:'ガルバ',silver:'シルバー',cream:'ニュークリーム',ivory:'アイボリー'};
  for(const el of document.querySelectorAll('[data-pick]')){
    const k=el.dataset.pick;
    if(k==='finish'){
      el.add(new Option('なし','none'));
      for(const [label,ids] of [['金網で押さえる',['hex','white']],['ラッキング（板金）で包む',['galv','inox','paint']],['樹脂カバーで包む',['pvc']]]){
        const set=document.createElement('optgroup');set.label=label;
        for(const id of ids)set.append(new Option(api.lists.finish[id],id));
        el.append(set);
      }
    }else for(const [id,label] of Object.entries(api.lists[k]))el.add(new Option(label,id));
    const row=document.createElement('div');row.className='chips';row.dataset.for=k;row.setAttribute('role','group');row.setAttribute('aria-label',({core:'保温材',cover:'外装',finish:'仕上げ',thickness:'保温厚'})[k] || k);
    for(const o of el.options){
      if(o.parentElement.tagName==='OPTGROUP'&&o.parentElement.firstElementChild===o){const cap=document.createElement('span');cap.className='cap';cap.textContent=o.parentElement.label;row.append(cap);}
      const b=document.createElement('button');b.type='button';b.dataset.value=o.value;b.setAttribute('aria-label',o.text);
      if(k!=='thickness'){const sw=document.createElement('i');if(o.value==='none')sw.className='empty-sample';else sw.style.backgroundImage='url('+MaterialBook.items.find(m=>m.id===o.value).light.color+')';b.append(sw);}
      b.append(chipName[o.value]||o.text);
      b.addEventListener('click',()=>{if(el.value===o.value&&s.stage>=(k==='cover'?2:k==='finish'?3:1))return;el.value=o.value;el.dispatchEvent(new Event('change'));});
      row.append(b);
      if(o.value==='algcc'){
        const box=document.createElement('div');box.id='labFoilColors';box.className='paint-picker';
        box.innerHTML='<div class="paint-palette" id="labFoilPalette" role="group" aria-label="ALGCの色"></div><output id="labFoilName"></output>';
        row.append(box);MaterialBook.palette(box.firstChild,s.foil,foil=>{s.foil=foil;s.stage=Math.max(s.stage,2);refresh();},MaterialBook.foilColors,false);
        box.firstChild.append(box.lastChild);
      }
      if(o.value==='hex'){
        const box=document.createElement('div');box.id='labHexColors';box.className='paint-picker';
        box.innerHTML='<div class="paint-palette" id="labHexPalette" role="group" aria-label="亀甲金網の色"></div><output id="labHexName"></output>';
        row.append(box);MaterialBook.palette(box.firstChild,s.hexc,c=>{s.hexc=c;s.stage=3;refresh();},MaterialBook.hexColors,false);
        box.firstChild.append(box.lastChild);
      }
      if(o.value==='white'){
        const box=document.createElement('div');box.id='labNetColors';box.className='paint-picker';
        box.innerHTML='<div class="paint-palette" id="labNetPalette" role="group" aria-label="カラー金網の色"></div><output id="labNetName"></output>';
        row.append(box);MaterialBook.palette(box.firstChild,s.net,net=>{s.net=net;s.stage=3;refresh();},MaterialBook.netColors,false);
        box.firstChild.append(box.lastChild);
      }
      if(o.value==='paint'){
        const box=document.createElement('div');box.id='labColors';box.className='paint-picker';
        box.innerHTML='<div class="paint-palette" id="labPalette" role="group" aria-label="カラー鉄板の色"></div><output id="labColorName"></output>';
        row.append(box);MaterialBook.palette(box.firstChild,s.color,color=>{s.color=color;s.stage=3;refresh();});
        box.firstChild.append(box.lastChild);
      }
    }
    el.hidden=true;el.after(row);
    el.addEventListener('change',()=>{const need=k==='cover'?2:k==='finish'?3:1;s[k]=el.value;if(s.stage<need)s.stage=need;refresh(need,k);showRig();});
  }
  document.querySelectorAll('[data-model]').forEach(el=>el.addEventListener('click',()=>{s.type=el.dataset.model;refresh();}));
  document.querySelectorAll('[data-pins]').forEach(b=>b.onclick=()=>{s.pins=b.dataset.pins;refresh(0,'pins');});
  $('nextStage').onclick=forward;$('backStage').onclick=back;
  $('rigZoom').onclick=e=>{zoom=!zoom;e.currentTarget.setAttribute('aria-pressed',String(zoom));viewer?.closeup(zoom);};
  function showRig(){const r=host.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight+r.height*.45)host.closest('.rig-deck').scrollIntoView({block:'start',behavior:prefs.matches?'auto':'smooth'});}
  let drag=null;
  host.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0){drag={id:e.pointerId,x:e.clientX,y:e.clientY,mode:''};viewer?.hold(true);}});
  host.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.mode){if(Math.hypot(dx,dy)<4)return;drag.mode=e.pointerType==='mouse'||Math.abs(dx)>=Math.abs(dy)*.8?'spin':'scroll';if(drag.mode==='spin'){try{host.setPointerCapture(e.pointerId);}catch(_){}}}
    if(drag.mode==='spin'){const k=1/Math.max(130,Math.min(190,host.clientWidth*.36));viewer?.rotate(dx*k,dy*k*.45);drag.x=e.clientX;drag.y=e.clientY;}
  });
  host.addEventListener('pointerup',()=>{if(drag&&!drag.mode)forward();drag=null;viewer?.hold(false);});
  for(const evt of ['lostpointercapture','pointercancel','pointerleave'])host.addEventListener(evt,e=>{if(evt!=='pointercancel'&&(e.target!==host||drag?.mode==='spin'&&evt==='pointerleave'))return;drag=null;viewer?.hold(false);});
  host.addEventListener('touchmove',e=>{if(drag?.mode==='spin'&&e.cancelable)e.preventDefault();},{passive:false});
  host.addEventListener('keydown',e=>{if(['Enter',' ','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault();if(e.key==='ArrowLeft'||e.key==='ArrowRight')viewer?.rotate(e.key==='ArrowLeft'?-.28:.28,0);else if(e.key==='ArrowUp')back();else forward();
  }});
  host.addEventListener('bookslow',()=>{failed=true;refresh();});
  if(window.IntersectionObserver){
    new IntersectionObserver(([e])=>{near=e.isIntersecting;if(near&&(!viewer||pending))render();},{rootMargin:'200px'}).observe(host);
    new IntersectionObserver(([e])=>{visible=e.isIntersecting;viewer?.visible(visible&&!document.hidden);}).observe(host);
  }
  document.addEventListener('visibilitychange',()=>viewer?.visible(visible&&!document.hidden));
  if(new URLSearchParams(location.search).has('debug')){
    const panel=document.createElement('aside');panel.className='debug-panel';panel.setAttribute('aria-label','確認用表示');
    const box=document.createElement('pre'),close=document.createElement('button'),open=document.createElement('button');
    open.className='debug-toggle';open.textContent='計測';open.hidden=true;close.textContent='×';close.setAttribute('aria-label','確認用表示を閉じる');
    close.onclick=()=>{panel.hidden=true;open.hidden=false;open.focus();};
    open.onclick=()=>{panel.hidden=false;open.hidden=true;close.focus();};
    panel.append(box,close);document.body.append(panel,open);
    let frames=0,fps=0,mark=performance.now(),moves=0,cancels=0,lastMode='-';
    window.__rigAngle=()=>viewer?viewer.angle()*57.3:null;
    host.addEventListener('pointermove',()=>{moves++;if(drag?.mode)lastMode=drag.mode;});host.addEventListener('pointercancel',()=>cancels++);
    (function tick(now){frames++;if(now-mark>=1000){fps=frames;frames=0;mark=now;
      box.textContent='模型: '+(viewer?'3D':'絵')+(failed?'（3Dをやめた）':'')+'\n動きを減らす設定: '+(prefs.matches?'ON':'OFF')+'\n1秒のコマ数: '+fps+'\n画面: '+innerWidth+'x'+innerHeight+' x'+devicePixelRatio+'\n指の動き: '+moves+' 回 / 取り消し '+cancels+' 回 / '+lastMode+'\n向き: '+(viewer?Math.round(viewer.angle()*57.3):'-')+'度'+'\n工程: '+(s.stage+1)+' '+[s.core,s.thickness,s.cover,s.finish].join(',');}
      requestAnimationFrame(tick);})(mark);
  }
  prefs.addEventListener('change',()=>refresh());$('controls').hidden=false;refresh();
})();
