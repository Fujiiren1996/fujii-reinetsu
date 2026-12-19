(() => {
  'use strict';
  const book=window.MaterialBook,items=book.items,$=id=>document.getElementById(id);
  const groupNames=book.sections, host=$('viewport'), flat=$('flatField');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const compareSets=[['外装',['alk','algc']],['黒い外装',['alkb','alkbm','algcb','algcbm']],['金網',['hex','white']],['板金',['galv','paint','inox']],['保温材',['glass','rock']]];
  const legacyPaint=['silver','cream','ivory'];
  const hashId=()=>location.hash.slice(1);
  const itemAtHash=()=>items.find(x=>x.id===(legacyPaint.includes(hashId())?'paint':hashId()));
  const initialColor=new URLSearchParams(location.search).get('color');
  let color=Object.hasOwn(book.colors,initialColor)?initialColor:legacyPaint.includes(hashId())?hashId():'silver';
  const initialNet=new URLSearchParams(location.search).get('net');
  let net=Object.hasOwn(book.netColors,initialNet)?initialNet:'white';
  const initialHex=new URLSearchParams(location.search).get('hexc');
  let hexc=Object.hasOwn(book.hexColors,initialHex)?initialHex:'zinc';
  const initialFoil=new URLSearchParams(location.search).get('foil');
  let foil=Object.hasOwn(book.foilColors,initialFoil)?initialFoil:'cream';
  let m=itemAtHash()||items[0],widthMM=100,tiled=false,compareIdx=0;
  let near=false,visible=false,failed=false,viewer=null,loading=false,bundle,close=false,thick=20;
  const origin=new URLSearchParams(location.search);
  if(origin.get('from')==='lab'){
    const selection=InsulationSpec.read(origin);
    for(const link of document.querySelectorAll('a[href="index.html#lab"]'))link.href='index.html?'+new URLSearchParams(selection)+'#lab';
  }
  const nameOf=x=>x.name+(x.detail.openingMM?' '+x.detail.openingMM+'mm目':'');
  const el=(tag,cls)=>{const n=document.createElement(tag);if(cls)n.className=cls;return n;};
  function button(text,fn){const b=el('button');b.type='button';b.textContent=text;b.addEventListener('click',fn);return b;}
  function pressed(control,on){control.setAttribute('aria-pressed',String(on));}
  function paintField(node,item,span){
    node.style.backgroundColor=item.id==='paint'?book.colors[color][1]:item.id==='algcc'?book.foilColors[foil][1]:'';
    node.style.backgroundBlendMode=['paint','algcc'].includes(item.id)?'multiply':'';
    node.style.backgroundImage='url("'+(item.id==='white'?book.netPreview(net):item.id==='hex'?book.hexPreview(hexc):item.preview)+'")';
    node.style.backgroundSize=(100*item.sizeMM[0]/span)+'% auto';
    // Mesh rasters are square but their physical tiles are rectangular.
    const px=node.clientWidth/span;
    if(px)node.style.backgroundSize=(px*item.sizeMM[0])+'px '+(px*item.sizeMM[1])+'px';
  }
  function drawFlat(){
    const span=tiled?2*m.sizeMM[0]:widthMM;
    flat.style.height=tiled?(flat.clientWidth*m.sizeMM[1]/m.sizeMM[0])+'px':'';
    paintField(flat,m,span);
    $('flatScale').textContent=tiled?'縦横 2枚ずつ':'表示幅 '+span+' mm';
    const labels=$('ruler').children;
    labels[1].textContent=+(span/2).toFixed(1);labels[2].textContent=+span.toFixed(1)+' mm';
    for(const b of document.querySelectorAll('[data-mm]'))pressed(b,!tiled&&Number(b.dataset.mm)===widthMM);
    pressed($('tileBtn'),tiled);
  }
  function cuts(){
    const core=m.group==='保温材'&&m.id!=='gcb';$('cutBlock').hidden=!core;if(!core)return; // 黒ウールは板なので、筒の断面は出さない
    const ds=m.thicknessMM, diameter=book.pipeOD,container=$('cuts');
    $('cutNote').textContent='外径'+diameter+'mmの同じ管にかぶせた断面です。厚みを選ぶと立体にも反映します。';
    container.replaceChildren();
    const px=Math.min(.9,(Math.max(230,container.clientWidth)-28)/(2*diameter+2*(ds[0]+ds[1])));
    for(const t of ds){
      const fig=el('figure','cut-diagram'),disc=el('span','cut-disc');
      const outer=diameter+2*t;
      disc.style.width=disc.style.height=outer*px+'px';disc.style.setProperty('--bore',diameter/outer*100+'%');
      const texture='url("'+m.preview+'")';
      disc.style.backgroundImage=m.id==='rock'?'repeating-radial-gradient(circle,transparent 0 1.8px,#553b2c55 2px 2.35px,transparent 2.8px),'+texture:texture;
      disc.style.backgroundSize=m.id==='rock'?'auto,'+m.sizeMM[0]*px+'px':m.sizeMM[0]*px+'px';
      const caption=el('figcaption');const b=button(t+' mm',()=>{thick=t;cuts();updateModel();});
      pressed(b,t===thick);caption.append(b);fig.append(disc,caption);container.append(fig);
    }
  }
  function show(next){
    m=next;thick=Array.isArray(m.thicknessMM)?m.thicknessMM[0]:20;close=false;pressed($('modelZoom'),false);
    const voice={alkb:'つやのある黒い箔です。',alkbm:'照り返しをおさえた黒です。',algcb:'黒い面に織り目があります。',algcbm:'つや消しの黒い織り目です。',gcb:'黒いガラスクロスの織り目です。',algcc:'色を焼き付けたALGCです。色を選べます。',alk:'箔のしわを見てください。',algc:'銀箔の下に織り目があります。',paper:'厚紙があるので、面が張っています。',hex:'六角の目から外装が見えます。',white:'カラー金網は5mm目です。色を選べます。',pvc:'樹脂を重ねてピンで留めます。',galv:'板の表面に細かい模様があります。',paint:'色を変えて見比べてみてください。',inox:'板に光が映り込んでいます。',glass:'繊維の断面を見てください。',rock:'層が重なっています。',eps:'粒が集まった断面です。',rubber:'黒い発泡ゴムです。',water:'茶色い管に灰色の継手です。',spiral:'らせんのはぜを見てください。',duct:'角の折り目を見てください。'};
    const uses={water:['pipe'],spiral:['round'],duct:['square'],pvc:['pvc'],glass:['pipe','round','square'],rock:['pipe','round','square']};
    for(const figure of document.querySelectorAll('[data-use]')){
      figure.hidden=!(uses[m.id] || ['pipe','round','square']).includes(figure.dataset.use);
    }
    const speech=$('bookVoice');
    if(speech)speech.textContent=voice[m.id] || m.name+'の表面を見てください。';
    $('category').textContent=m.group;$('materialName').textContent=nameOf(m);$('reading').textContent=m.reading;
    $('description').textContent=m.description;$('count').textContent=(items.indexOf(m)+1)+' / '+items.length;
    $('bookColors').hidden=m.id!=='paint';
    if(m.id==='paint')showColor();
    $('bookFoilColors').hidden=m.id!=='algcc';
    if(m.id==='algcc')showFoil();
    $('bookHexColors').hidden=m.id!=='hex';
    if(m.id==='hex')showHex();
    $('bookNetColors').hidden=m.id!=='white';
    if(m.id==='white')showNet();
    $('materialChoice').replaceChildren();
    for(const item of items.filter(x=>x.group===m.group)){
      const o=el('option');o.value=item.id;o.textContent=nameOf(item);o.selected=item===m;$('materialChoice').append(o);
    }
    [...$('groups').children].forEach((b,i)=>pressed(b,groupNames[i]===m.group));
    flat.setAttribute('aria-label',nameOf(m)+'の平面見本');drawFlat();cuts();updateModel();
  }
  function showColor(){
    $('bookColorName').textContent=book.colors[color][0]+(book.colors[color][2]?'（つやなし）':'（つやあり）');
    for(const b of $('bookPalette').children)pressed(b,b.dataset.color===color);
  }
  function showFoil(){
    $('bookFoilName').textContent=book.foilColors[foil][0];
    for(const b of $('bookFoilPalette').children)pressed(b,b.dataset.color===foil);
  }
  book.palette($('bookFoilPalette'),foil,key=>{foil=key;showFoil();drawFlat();drawCompare();updateModel();},book.foilColors,false);
  function showHex(){
    $('bookHexName').textContent=book.hexColors[hexc][0];
    for(const b of $('bookHexPalette').children)pressed(b,b.dataset.color===hexc);
  }
  book.palette($('bookHexPalette'),hexc,key=>{hexc=key;showHex();drawFlat();drawCompare();updateModel();},book.hexColors,false);
  function showNet(){
    $('bookNetName').textContent=book.netColors[net][0];
    for(const b of $('bookNetPalette').children)pressed(b,b.dataset.color===net);
  }
  book.palette($('bookNetPalette'),net,key=>{net=key;showNet();drawFlat();drawCompare();updateModel();},book.netColors,false);
  book.palette($('bookPalette'),color,key=>{color=key;showColor();drawFlat();drawCompare();updateModel();});
  function drawCompare(){
    const pair=$('pairs'),blind=$('blind').checked;
    pair.replaceChildren();const ids=compareSets[compareIdx][1];pair.style.setProperty('--cols',ids.length);
    for(const [i,id] of ids.entries()){
      const item=items.find(x=>x.id===id),fig=el('figure'),field=el('div','pair-flat'),cap=el('figcaption');
      cap.textContent=blind?'見本 '+String.fromCharCode(65+i):nameOf(item);fig.append(field,cap);pair.append(fig);paintField(field,item,50);
    }
    [...$('compareGroups').children].forEach((b,i)=>pressed(b,i===compareIdx));
  }
  function script(src){return new Promise((resolve,reject)=>{const s=el('script');s.src=src;s.onload=resolve;s.onerror=reject;document.head.append(s);});}
  function flatOnly(on){
    $('rolled').hidden=on;$('rolled').parentElement.classList.toggle('one-sample',on);
    if(on&&viewer){viewer.dispose();viewer=null;}
  }
  let updateSerial=0;
  async function updateModel(){
    const serial=++updateSerial;
    if(motion.matches||failed||!(window.ResizeObserver&&window.IntersectionObserver)){flatOnly(true);return;}
    flatOnly(false);
    if(!near&&!viewer)return;
    try{
      if(!viewer){
        if(loading)return;
        loading=true;$('modelStatus').textContent='立体を読み込み中…';
        try{
          bundle??=script('vendor/three/book-three.min.js').then(()=>script('js/book-viewer.js'));
          await bundle;if(motion.matches||!near)return;
          viewer=window.MaterialBookViewer.createViewer(host);
          viewer.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;flatOnly(true);},{once:true});
        }finally{loading=false;}
        return updateModel();
      }
      const activeViewer=viewer;
      $('modelStatus').textContent='素材を読み込み中…';
      await activeViewer.choose(m,thick,undefined,color,net,foil,hexc);
      if(serial===updateSerial&&activeViewer===viewer){$('modelStatus').textContent='';const rect=host.getBoundingClientRect();viewer.visible(!document.hidden&&rect.bottom>0&&rect.top<innerHeight);}
    }catch(error){console.warn('素材見本を平面表示に切り替えました。',error);failed=true;flatOnly(true);}
  }
  host.addEventListener('bookslow',()=>{failed=true;flatOnly(true);});
  for(const g of groupNames)$('groups').append(button(g,()=>show(items.find(i=>i.group===g))));
  $('materialChoice').addEventListener('change',e=>show(items.find(x=>x.id===e.target.value)));
  for(const [id,delta] of [['prev',-1],['next',1]])$(id).addEventListener('click',()=>show(items[(items.indexOf(m)+delta+items.length)%items.length]));
  document.querySelectorAll('[data-mm]').forEach(b=>b.addEventListener('click',()=>{tiled=false;widthMM=Number(b.dataset.mm);drawFlat();}));
  $('tileBtn').addEventListener('click',()=>{tiled=!tiled;drawFlat();});
  compareSets.forEach(([label],i)=>$('compareGroups').append(button(label,()=>{compareIdx=i;drawCompare();})));
  $('blind').addEventListener('change',drawCompare);
  document.querySelectorAll('[data-spin]').forEach(b=>b.addEventListener('click',()=>viewer?.rotate(Number(b.dataset.spin)*.32,0)));
  $('modelZoom').addEventListener('click',()=>{close=!close;pressed($('modelZoom'),close);viewer?.closeup(close);});
  host.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();viewer?.rotate(e.key==='ArrowLeft'?-.22:.22,0);}
  });
  let drag;
  host.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0){viewer?.hold(true);drag={id:e.pointerId,x:e.clientX,y:e.clientY,locked:false};}});
  host.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.locked){
      if(Math.max(Math.abs(dx),Math.abs(dy))<5)return;
      if(e.pointerType!=='mouse'&&Math.abs(dy)>Math.abs(dx)*1.25){viewer?.hold(false);drag=null;return;}
      drag.locked=true;try{host.setPointerCapture(e.pointerId);}catch(_){}
    }
    const k=1/Math.max(130,Math.min(190,host.clientWidth*.36));viewer?.rotate(dx*k,dy*k*.5);drag.x=e.clientX;drag.y=e.clientY;
  });
  host.addEventListener('pointerleave',()=>{if(drag&&!drag.locked){viewer?.hold(false);drag=null;}});
  for(const evt of ['pointerup','pointercancel','lostpointercapture'])host.addEventListener(evt,e=>{if(evt==='lostpointercapture'&&e.target!==host)return;viewer?.hold(false);drag=null;});
  host.addEventListener('touchmove',e=>{if(drag?.locked&&e.cancelable)e.preventDefault();},{passive:false});
  if('IntersectionObserver' in window){
    new IntersectionObserver(([e])=>{const wasNear=near;near=e.isIntersecting;if(near&&!wasNear&&(!viewer||viewer.canvas.dataset.material!==m.id))updateModel();},{rootMargin:'120px'}).observe($('rolled'));
    new IntersectionObserver(([e])=>{visible=e.isIntersecting;viewer?.visible(visible&&!document.hidden);}).observe(host);
  }
  document.addEventListener('visibilitychange',()=>viewer?.visible(visible&&!document.hidden));
  motion.addEventListener('change',()=>{flatOnly(motion.matches);if(!motion.matches)updateModel();});
  let lastWidth=0;
  function size(){if(lastWidth===flat.clientWidth)return;lastWidth=flat.clientWidth;drawFlat();cuts();drawCompare();}
  window.addEventListener('resize',size);
  window.addEventListener('hashchange',()=>{const item=itemAtHash();if(legacyPaint.includes(hashId()))color=hashId();if(item&&m!==item)show(item);});
  show(m);size();
})();
