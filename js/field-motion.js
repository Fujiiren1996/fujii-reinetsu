// Pause work outside the viewport and reserve rendering time for direct model manipulation.
(() => {
  const preference=matchMedia('(prefers-reduced-motion: reduce)');
  if(!window.IntersectionObserver)return;
  const rail=document.createElement('div');
  rail.className='ambient-track';
  rail.setAttribute('aria-hidden','true');
  document.body.append(rail);
  const visible=new Map();
  const active=new Set();
  let handlingModel=false;
  function update(){
    const ready=!preference.matches&&!document.hidden&&!handlingModel;
    const best=ready?[...visible].sort((a,b)=>b[1]-a[1]).map(([node])=>node):[];
    const next=new Set(best.filter(node=>node.matches('.dock,.ambient-track')));
    for(const node of best){
      if(!next.has(node)&&next.size<4)next.add(node);
    }
    for(const node of active)if(!next.has(node))node.classList.remove('in-motion');
    active.clear();
    for(const node of next){node.classList.add('in-motion');active.add(node);}
  }
  const observer=new IntersectionObserver(entries=>{
    for(const e of entries){
      if(e.isIntersecting&&e.intersectionRect.width>0&&e.intersectionRect.height>0)visible.set(e.target,e.intersectionRatio);
      else visible.delete(e.target);
    }
    update();
  },{threshold:[0,.15,.5,.85,1]});
  function watch(selector,style){
    for(const node of document.querySelectorAll(selector)){
      if(style)node.classList.add(style);
      node.setAttribute('data-ambient','');observer.observe(node);
    }
  }
  watch('.ambient-track,.dock');
  watch('.photo:has(>img),.photo:has(>.enlarge),.contact-print figure,.work-lead','motion-photo');
  watch('.annulus.foil','motion-foil');
  watch('.speech:has(img),.lesson-faces','motion-cast');
  watch('.area-art,.fault-drawing,.role-picture svg:has(.fall,.heat),.plan-sheet svg');
  watch('main .over','motion-rule');
  watch('.numbers>div','motion-count');
  for(const model of document.querySelectorAll('#rig,#viewport')){
    model.addEventListener('pointerdown',()=>{handlingModel=true;update();},{passive:true});
  }
  function release(){if(handlingModel){handlingModel=false;update();}}
  for(const ev of ['pointerup','pointercancel','blur'])window.addEventListener(ev,release);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)handlingModel=false;update();});
  preference.addEventListener('change',update);
})();
