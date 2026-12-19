// The static questionnaire hands one draft to the user's mail app. All delivery goes through openDraft.
(() => {
  const address='fujiireinetu.5054@gmail.com', prefix='【お問い合わせ】';
  const $=id=>document.getElementById(id),form=$('sheetForm');
  if(!form)return;
  const qSets=[...form.querySelectorAll('.f-set--q')];
  const branches=[...form.querySelectorAll('[data-show]')];
  const purpose=()=>form.querySelector('input[name="purpose"]:checked');
  const purposeKey=()=>purpose()?.dataset.key||'';
  for(const [name] of Object.values(MaterialBook.colors))$('w_color').add(new Option(name,name));
  const params=new URLSearchParams(location.search);
  const cases={pipe:'施工例 ／ 配管の保温',duct:'施工例 ／ 角ダクトの保温',outdoor:'施工例 ／ 屋外配管の板金',machine:'施工例 ／ 冷凍機の保温仕上げ',drip:'管から水が落ちる',repair:'改修に伴う巻き直し',clad:'屋外の板金の傷み','pipe-lab':'断面体験 ／ 配管','round-lab':'断面体験 ／ 丸ダクト','square-lab':'断面体験 ／ 角ダクト'};
  const modes={partner:{order:'藤井冷熱に発注したい',support:'協力会社として応援に入りたい'},recruit:{tour:'現場を見学したい',apply:'応募したい'}};
  const key=params.get('purpose'),radio=[...form.querySelectorAll('[data-key]')].find(el=>el.dataset.key===key);
  if(radio)radio.checked=true;
  const caseKey=params.get('case'),modeKey=params.get('mode');
  let context='';
  if((key==='quote'||key==='visit')&&Object.hasOwn(cases,caseKey))context=cases[caseKey];
  if(Object.hasOwn(modes,key)&&Object.hasOwn(modes[key],modeKey))context=modes[key][modeKey];
  const firstChoice=()=>form.querySelector('input[name="r_first"]:checked');
  if(key==='recruit'&&context){
    const option=[...form.querySelectorAll('[name="r_first"]')].find(i=>i.value===context);
    if(option)option.checked=true;
  }
  const fields={company:'会社名・屋号',name:'お名前',email:'メールアドレス',tel:'電話番号'};
  function clearInputs(parent){
    for(const i of parent.querySelectorAll('input,select,textarea')){
      if(i.matches('[type=checkbox],[type=radio]'))i.checked=false;else i.value='';
    }
  }
  function switchQuestions(){
    const k=purposeKey();
    for(const set of qSets){set.hidden=!set.dataset.for.split(' ').includes(k);if(set.hidden)clearInputs(set);}
    $('otherWrap').hidden=k!=='other';if($('otherWrap').hidden)$('purposeOther').value='';
    for(const q of branches){
      const [name,choices]=q.dataset.show.split('=');
      const selected=[...form.querySelectorAll('input:checked')].filter(i=>i.name===name);
      q.hidden=q.closest('fieldset').hidden||!selected.some(i=>choices.split('|').includes(i.value));
      if(q.hidden)clearInputs(q);
    }
  }
  function pairs(){
    const lines=[];
    if(purpose())lines.push(['ご用件',purpose().value+($('purposeOther').value?' ／ '+$('purposeOther').value.trim():'')]);
    if(context)lines.push(['相談のきっかけ',context]);
    for(const [id,label] of Object.entries(fields)){const v=$(id).value.trim();if(v)lines.push([label,v]);}
    for(const set of qSets.filter(s=>!s.hidden)){
      for(const q of set.querySelectorAll('.f-q:not([hidden])')){
        const selected=[...q.querySelectorAll('input:checked')].map(i=>i.value);
        const v=selected.length?selected.join('、'):(q.querySelector('select,input[type=text]')?.value||'').trim();
        if(q.contains($('w_color'))&&$('w_note').value.split(' ／ ').includes('カラー鋼板の色：'+v))continue;
        if(v)lines.push([q.dataset.q,v+(q.dataset.unit?' '+q.dataset.unit:'')]);
      }
    }
    const body=$('body').value.trim();if(body)lines.push(['書いておきたいこと',body]);
    return lines;
  }
  function draft(){
    const subject=prefix+(purpose()?.value||'ご相談')+'／'+$('name').value.trim();
    const sign='写真・図面・PDFがあれば、このメールに添付してください';
    const text=['藤井冷熱 御中','',...pairs().map(([label,value])=>label+'：'+value),'',sign].join('\n');
    return {subject,text,sign};
  }
  function paint(){
    $('incoming').hidden=!context;$('contextText').textContent=context;
    const values=pairs(),frag=document.createDocumentFragment();
    if(!values.length)values.push(['ご用件・連絡先','入力すると、ここに表示されます。']);
    for(const [k,v] of values){
      const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
      dt.textContent=k;dd.textContent=v;row.append(dt,dd);frag.append(row);
    }
    $('preview').replaceChildren(frag);
    if(!$('rawWrap').hidden)$('rawText').value=draft().text;
  }
  function validate(){
    const issues=[['errPurpose',!purpose(),form.querySelector('[name=purpose]')],['errName',!$('name').value.trim(),$('name')],['errEmail',!$('email').value.trim()||!$('email').validity.valid,$('email')]];
    for(const [err,bad,input] of issues){$(err).hidden=!bad;input.setAttribute('aria-invalid',String(bad));input.setAttribute('aria-describedby',err);}
    const first=issues.find(row=>row[1]);if(first)first[2].focus();
    return !first;
  }
  function raw(text){$('rawWrap').hidden=false;$('rawText').value=text;}
  async function copy(text){
    try{await navigator.clipboard.writeText(text);return true;}catch{
      raw(text);$('rawText').select();
      try{return document.execCommand('copy');}catch{return false;}
    }
  }
  const mailURL=(subject,body)=>'mailto:'+address+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
  function openDraft(){
    if(!validate())return;
    const {subject,text,sign}=draft(),limit=/Windows/i.test(navigator.userAgent)?1900:7000;
    raw(text);
    let url=mailURL(subject,text);
    if(url.length>limit){
      const shortSubject=prefix+(purpose()?.value||'ご相談');
      const brief='ご用件：'+purpose().value+'\nお名前：'+Array.from($('name').value).slice(0,26).join('')+'\n返信先：'+$('email').value+'\n';
      const note='詳しい内容はフォームの本文の控えを貼り付けてください。\n\n'+sign;
      url=mailURL(shortSubject,brief+'\n'+note);
      if(url.length>limit)url=mailURL(shortSubject,'ご用件：'+purpose().value+'\n'+note);
      $('message').textContent='長い内容は控えに残しました。本文をメールに貼り付けて送信してください。';
      copy(text).then(ok=>{$('message').textContent=ok?'全文をコピーしました。開いたメールに貼り付けて送信してください。':'全文は下の控えにあります。手動でコピーし、メールに貼り付けて送信してください。';});
    }else $('message').textContent='開いたメールで送信してください。開かない場合は、下の控えと宛先をお使いください。';
    location.href=url;
  }
  form.addEventListener('submit',e=>{e.preventDefault();openDraft();});
  form.addEventListener('input',e=>{
    if(e.target.id==='w_core'){
      const aero=form.querySelector('[name="w_spec"][value="エアロ（発泡ゴム）"]');
      aero.checked=e.target.value==='エアロ（発泡ゴム）';
    }
    if(e.target.name==='w_spec'&&e.target.value==='エアロ（発泡ゴム）'){
      if(e.target.checked)$('w_core').value=e.target.value;
      else if($('w_core').value===e.target.value)$('w_core').value='';
    }
    if(e.target.name==='purpose')context='';
    if(e.target.name==='r_first'&&context)context=firstChoice()?.value||'';
    switchQuestions();
    if(e.target.id==='w_color'||e.target.name==='w_metal'||e.target.name==='w_spec'){
      const parts=$('w_note').value.split(' ／ ').filter(v=>v&&!v.startsWith('カラー鋼板の色：'));
      if($('w_color').value)parts.push('カラー鋼板の色：'+$('w_color').value);
      $('w_note').value=parts.join(' ／ ');
    }
    paint();$('message').textContent='';
    const error={name:'errName',email:'errEmail'}[e.target.id]||(e.target.name==='purpose'?'errPurpose':'');
    if(error){$(error).hidden=true;e.target.removeAttribute('aria-invalid');}
  });
  $('clearContext').addEventListener('click',()=>{if(key==='recruit'&&firstChoice())firstChoice().checked=false;context='';paint();form.querySelector('[name=purpose]:checked')?.focus();});
  $('copyBtn').addEventListener('click',async()=>{const {text}=draft();raw(text);$('message').textContent=await copy(text)?'本文をコピーしました。':'下の本文を選んでコピーしてください。';});
  if(key==='quote'&&['pipe-lab','round-lab','square-lab'].includes(caseKey)){
    const spec=InsulationSpec.read(params), lists=InsulationSpec.lists;
    const check=(name,value)=>{const el=[...form.querySelectorAll('[name="'+name+'"]')].find(i=>i.value===value);if(el)el.checked=true;};
    context='断面体験 ／ '+lists.type[spec.type];
    const details=$('w_core').closest('details');if(details)details.open=true;
    check('w_target',spec.type==='pipe'?'配管':'ダクト');
    check('w_fluid',spec.type==='pipe'?'給水・排水':'空調の空気');
    if(spec.type!=='pipe')check('w_duct_t',spec.type==='round'?'スパイラルダクト':'角ダクト');
    if(spec.stage>=1){
      $('w_core').value=lists.core[spec.core==='gcb'?'glass':spec.core];$('w_thick').value=lists.thickness[spec.thickness];
      if(spec.core==='rubber')check('w_spec',lists.core.rubber);
    }
    const coverItem=MaterialBook.items.find(m=>m.id===spec.cover);
    if(spec.stage>=2&&spec.cover!=='none')check('w_spec',lists.cover[coverItem.base]);
    const notes=spec.type==='square'?['鋲：'+InsulationSpec.pinNames[spec.pins]]:[];
    if(spec.stage>=2&&coverItem&&coverItem.base!==coverItem.id)notes.push('外装：'+InsulationSpec.coverShort[spec.cover]+(spec.cover==='algcc'?'・'+MaterialBook.foilColors[spec.foil][0]:''));
    if(spec.stage>=1&&spec.core==='gcb')notes.push('保温材：'+lists.core.gcb);
    if(spec.stage>=3){
      if(['hex','white'].includes(spec.finish)){$('w_mesh').value=lists.finish[spec.finish];if(spec.finish==='white')notes.push('カラー金網の色：'+MaterialBook.netColors[spec.net][0]);if(spec.finish==='hex'&&spec.hexc!=='zinc')notes.push('亀甲金網の色：'+MaterialBook.hexColors[spec.hexc][0]);}
      else if(spec.finish==='pvc')check('w_spec',lists.finish.pvc);
      else{
        check('w_spec','板金（ラッキング）');
        const color=spec.finish==='paint'?MaterialBook.colors[spec.color][0]:null;
        check('w_metal',color?'カラー鋼板':spec.finish==='galv'?lists.finish.galv:'ステンレス（SUS304）');
        if(color){$('w_color').value=color;notes.push('カラー鋼板の色：'+color);}
      }
    }
    $('w_note').value=notes.join(' ／ ');
  }
  switchQuestions();paint();
})();
