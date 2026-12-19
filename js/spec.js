(() => {
  const {items,colors,netColors,foilColors,hexColors}=MaterialBook;
  const group=g=>Object.fromEntries(items.filter(m=>m.group===g).map(m=>[m.id,m.name+(m.detail.openingMM?' '+m.detail.openingMM+'mm目':'')]));
  const lists={type:{pipe:'給水配管',round:'丸ダクト（スパイラル）',square:'角ダクト'},core:{none:'なし',...group('保温材')},thickness:{20:'20mm',50:'50mm'},cover:{none:'なし',...group('外装')},finish:{none:'なし',...group('金網'),...group('板金'),...group('樹脂カバー')}};
  const pinNames={off:'なし',washer:'座金（銀）',washerBlack:'座金（黒）',white:'ボタンワッシャー（白）',silver:'ボタンワッシャー（銀）',black:'ボタンワッシャー（黒）'};
  const coverShort={alk:'ALK',algc:'ALGC',paper:'難燃原紙',algcc:'ALGC カラー',alkb:'ALK 黒（つやあり）',alkbm:'ALK 黒（つや消し）',algcb:'ALGC 黒（つやあり）',algcbm:'ALGC 黒（つや消し）'};
  const defaults={type:'pipe',stage:0,core:'glass',thickness:'20',cover:'alk',finish:'hex',pins:'washer',color:'silver',net:'white',foil:'cream',hexc:'zinc'};
  function steps(s){
    if(s.core==='none')return [0];
    return [0,1,...(s.cover==='none'?[]:[2]),...(s.finish==='none'?[]:[3])];
  }
  function normalize(s){
    if(s.core==='none'){s.cover='none';s.finish='none';}
    if(s.type==='square'&&s.finish==='pvc')s.finish='none';
    if(s.type!=='square'&&s.core==='gcb')s.core='glass'; // 黒ウールは板なので、角ダクトだけ
    s.stage=steps(s).filter(n=>n<=s.stage).pop()??0;
    return s;
  }
  function read(params){
    const s={...defaults};
    for(const k of Object.keys(lists)){const v=params.get(k);if(Object.hasOwn(lists[k],v))s[k]=v;}
    if(['silver','cream','ivory'].includes(params.get('finish'))){s.finish='paint';s.color=params.get('finish');}
    if(Object.hasOwn(colors,params.get('color')))s.color=params.get('color');
    if(Object.hasOwn(netColors,params.get('net')))s.net=params.get('net');
    if(Object.hasOwn(foilColors,params.get('foil')))s.foil=params.get('foil');
    if(Object.hasOwn(hexColors,params.get('hexc')))s.hexc=params.get('hexc');
    if(Object.hasOwn(pinNames,params.get('pins')))s.pins=params.get('pins');
    if(/^[0-3]$/.test(params.get('stage')))s.stage=Number(params.get('stage'));
    return normalize(s);
  }
  function describe(s){
    const names=[lists.type[s.type]];
    if(s.stage>=1&&s.core!=='none')names.push(lists.core[s.core]+' '+lists.thickness[s.thickness]);
    if(s.stage>=2&&s.cover!=='none')names.push(coverShort[s.cover]+(s.cover==='algcc'?'・'+foilColors[s.foil][0]:''));
    if(s.stage>=3&&s.finish!=='none')names.push(lists.finish[s.finish]+(s.finish==='paint'?'・'+colors[s.color][0]:s.finish==='white'?'・'+netColors[s.net][0]:s.finish==='hex'&&s.hexc!=='zinc'?'・'+hexColors[s.hexc][0]:''));
    if(s.type==='square')names.push('鋲：'+pinNames[s.pins]);
    return names.join(' ／ ');
  }
  window.InsulationSpec={coverShort,pinNames,lists,defaults,read,steps,normalize,describe};
})();
