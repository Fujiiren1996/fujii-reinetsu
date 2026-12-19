(() => {
  const dock=document.querySelector('.dock');
  const lab=document.getElementById('lab');
  if(lab&&dock){
    const [home,model]=dock.querySelectorAll('a');
    function locationMark(){
      const box=lab.getBoundingClientRect(),here=box.top<=innerHeight*.45&&box.bottom>innerHeight*.45;
      (here?home:model).removeAttribute('aria-current');(here?model:home).setAttribute('aria-current','location');
    }
    let queued=false;
    addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;locationMark();});}},{passive:true});
    locationMark();
  }
  const edit=()=>document.body.classList.toggle('editing',document.activeElement?.matches('textarea,input:not([type=button],[type=checkbox],[type=radio],[type=submit]),[contenteditable=true]'));
  document.addEventListener('focusin',edit);document.addEventListener('focusout',()=>setTimeout(edit,0));
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||!window.IntersectionObserver)return;
  const watch=new IntersectionObserver(entries=>entries.forEach(e=>{
    if(!e.isIntersecting)return;
    e.target.classList.remove('waiting');e.target.classList.add('opened');watch.unobserve(e.target);
  }),{threshold:0.04});
  for(const el of document.querySelectorAll('.coverplate,.lesson .exchange,.photo.field,.section-title,.book-cover h1')){
    if(el.matches('.photo.field')){el.classList.add('cut-reveal');if(el.getBoundingClientRect().top>=innerHeight)el.classList.add('waiting');}
    watch.observe(el);
  }
})();

// Apply the same Japanese phrase model to text that changes after a selection.
(() => {
  const model=window.JapanesePhrases;
  if(!model)return;
  const bias=-Object.values(model).flatMap(Object.values).reduce((a,b)=>a+b,0);
  const features=[['UW1',-3,1],['UW2',-2,1],['UW3',-1,1],['UW4',0,1],['UW5',1,1],['UW6',2,1],['BW1',-2,2],['BW2',-1,2],['BW3',0,2],['TW1',-3,3],['TW2',-2,3],['TW3',-1,3],['TW4',0,3]];
  function split(node){
    const value=node.data, parts=document.createDocumentFragment();
    if(!/[ぁ-龯]/.test(value))return;
    const protectedWords=/約?\d+(?:[.,-]\d+)*(?:mm|万円|年|代|県|社|日|㎡)?|グラスウール|ロックウール|ステンレス|ラッキング|鋼板|亀甲金網|スピンドル鋲|樹脂カバー|保温材|（[^（）]{1,15}）/g;
    const protectedAt=new Set();
    for(const m of value.matchAll(protectedWords))for(let i=m.index+1;i<m.index+m[0].length;i++)protectedAt.add(i);
    let start=0;
    for(let i=1;i<value.length-2;i++){
      if(protectedAt.has(i)||/[、。）」・：]/.test(value[i]))continue;
      let score=bias;
      for(const [key,offset,length] of features){
        const j=i+offset;
        if(j>=0&&j+length<=value.length)score+=2*(model[key][value.slice(j,j+length)]||0);
      }
      if(score>0){parts.append(value.slice(start,i),document.createElement('wbr'));start=i;}
    }
    if(start){parts.append(value.slice(start));node.replaceWith(parts);}
  }
  for(const root of document.querySelectorAll('#stageText,#labVoice,#labSpec,#description,#bookVoice,#cutNote,#rigHint,#preview,#materialName')){
    function render(){
      observer.disconnect();
      if(!root.querySelector('wbr')){
        const it=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];
        while(it.nextNode())nodes.push(it.currentNode);
        nodes.forEach(split);
      }
      observer.observe(root,{childList:true,subtree:true,characterData:true});
    }
    const observer=new MutationObserver(render);render();
  }
})();

(() => {
  const strip=document.getElementById('field-strip');
  if(!strip)return;
  const controls=strip.parentElement.querySelector('.strip-controls');
  const [prev,next]=controls.querySelectorAll('button');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  controls.hidden=false;
  function update(){
    prev.disabled=strip.scrollLeft<2;
    next.disabled=strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-2;
  }
  for(const [button,direction] of [[prev,-1],[next,1]]){
    button.onclick=()=>strip.scrollBy({left:direction*(strip.children[1].offsetLeft-strip.children[0].offsetLeft),behavior:motion.matches?'instant':'smooth'});
  }
  strip.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update);update();
  if(motion.matches||!window.IntersectionObserver)return;
  const numbers=document.querySelector('.numbers');
  const watch=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)return;
    watch.disconnect();
    const fields=[...numbers.querySelectorAll('[data-total]')],start=performance.now();
    function count(now){
      const step=motion.matches?1:Math.min(1,(now-start)/720);
      fields.forEach(el=>el.textContent=Math.round(Number(el.dataset.total)*(1-(1-step)**3)));
      if(step<1)requestAnimationFrame(count);
    }
    requestAnimationFrame(count);
  });
  watch.observe(numbers);
})();
