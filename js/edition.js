(() => {
  const dialog=document.querySelector('.lightbox');
  if(dialog?.showModal){
    for(const a of document.querySelectorAll('.enlarge'))a.addEventListener('click',e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();
      const img=dialog.querySelector('img');img.src=a.href;img.alt=a.querySelector('img').alt;
      dialog.querySelector('figcaption').textContent=img.alt;
      dialog.classList.remove('magnified');dialog.querySelector('#lightZoom').setAttribute('aria-pressed','false');dialog.showModal();
    });
    dialog.querySelector('button').onclick=()=>dialog.close();
    function magnify(){const on=dialog.classList.toggle('magnified');dialog.querySelector('#lightZoom').setAttribute('aria-pressed',String(on));}
    dialog.querySelector('#lightZoom').onclick=magnify;dialog.querySelector('img').onclick=magnify;
    dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  }
})();
