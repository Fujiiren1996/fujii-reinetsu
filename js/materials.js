// Dimensions in millimetres. Authoring values without a measured sample are visual estimates.
globalThis.MaterialBook = (() => {
  const sections=['下地','保温材','外装','金網','板金','樹脂カバー'];
  const data=[
    ['water','給水配管','きゅうすいはいかん',0,'赤茶の直管に、灰色の継手と水色の帯。',80,0.08,.46,3.2,'#603630',{joint:'#888c90',band:'#3885aa'}],
    ['spiral','スパイラルダクト','すぱいらるだくと',0,'丸く巻いた亜鉛鉄板に、らせん状のはぜ。',96,.83,.45,.6,'#a9aca9',{crystalMM:4.3}],
    ['duct','角ダクト','かくだくと',0,'平らな面に補強リブ、端にフランジ。',96,.83,.46,.6,'#abafad',{crystalMM:4.3}],
    ['glass','グラスウール','ぐらすうーる',1,'空気を含む、淡いクリーム色のガラス繊維。',48,.01,.94,[20,50],'#dfcf9b',{fiberMM:.009,bundleMM:.10}],
    ['gcb','グラスウールボード（黒ガラスクロス貼り）','ぐらすうーるぼーど・くろ',1,'グラスウールの板に、黒いガラスクロスを貼った面。つや消しの黒い織り目。',48,0,.95,[25,50],'#1d1e20',{weaveMM:.75,only:'square'}],
    ['rock','ロックウール','ろっくうーる',1,'ココア色の繊維。断面に粒と巻き層。',48,.01,.96,[20,50],'#856952',{fiberMM:.007,bundleMM:.07}],
    ['rubber','エアロ（発泡ゴム）','えあろ・はっぽうごむ',1,'滑らかな黒い外皮と、細かな気泡。',36,0,.91,[20,50],'#252728',{cellMM:.24}],
    ['eps','スチロール','すちろーる',1,'白い発泡粒を固めた二つ割りの筒。',56,0,.84,[20,50],'#f1f1ea',{beadMM:2.6}],
    ['alk','ALK（アルミクラフト紙）','あるみくらふとし',2,'クラフト紙に貼った銀箔。表面に細い折りじわ。',96,.84,.37,.15,'#c0bfba',{normalScale:1}],
    ['alkb','ALK 黒（つやあり）','あるみくらふとし・くろ',2,'アルミ箔の表を黒く色づけしたALK。深く沈む黒で、光が当たった所だけが光る。',96,.12,.27,.15,'#0c0d0e',{normalScale:1,base:'alk'}],
    ['alkbm','ALK 黒（つや消し）','あるみくらふとし・くろ',2,'アルミ箔の表を黒く色づけしたALKの、つや消し。照り返しをおさえた、炭のような黒。',96,.04,1,.15,'#2b2c2e',{normalScale:.5,base:'alk'}],
    ['algc','ALGC（アルミガラスクロス）','あるみがらすくろす',2,'銀箔の下に織り目。鋲の周りに放射状のしわ。',96,.82,.4,.20,'#c5c7c3',{weaveMM:1.2,pins:[[.24,.32,.6],[.81,.77,2.2]]}],
    ['algcc','ALGC カラー（着色）','あるみがらすくろす・からー',2,'アルミ箔の表に色を焼き付けたALGC。織り目の格子はそのままに、色を選べます。',96,.16,.42,.20,'#f1eedf',{weaveMM:1.2,pins:[[.24,.32,.6],[.81,.77,2.2]],base:'algc'}],
    ['algcb','ALGC 黒（つやあり）','あるみがらすくろす・くろ',2,'黒く塗ったアルミガラスクロス。黒い面に、織り目の格子。',96,.22,.34,.20,'#15161a',{weaveMM:1.6,pins:[[.24,.32,.6],[.81,.77,2.2]],base:'algc'}],
    ['algcbm','ALGC 黒（つや消し）','あるみがらすくろす・くろ',2,'黒く塗ったアルミガラスクロスの、つや消し。',96,.08,1,.20,'#242527',{weaveMM:1.6,pins:[[.24,.32,.6],[.81,.77,2.2]],base:'algc'}],
    ['paper','難燃原紙','なんねんげんし',2,'ALGCを厚紙に貼った外装。張りのある銀面と灰色の小口。',60,.80,.30,.45,'#e1e3e2',{weaveMM:1.2}],
    ['hex','亀甲金網','きっこうかなあみ',3,'針金をねじった、六角の網。亜鉛めっきの銀のほか、樹脂で包んだ色つきも選べます。',null,.87,.34,.50,'#a5aaa7',{openingMM:16,cellsX:5,cellsY:3}],
    ['white','カラー金網','からーかなあみ',3,'樹脂で包んだ細い線で編んだ、5mm目の金網。色を選べます。',null,.05,.49,.50,'#efece5',{openingMM:5,cellsX:12,cellsY:7}],
    ['galv','ガルバリウム鋼板','がるばりうむこうはん',4,'銀白の地に、細かな結晶の模様。',80,.78,.45,.4,'#c1c5c3',{crystalMM:1.35}],
    ['paint','カラー鉄板','からーてっぱん',4,'焼き付け塗装。色とつやを選べます。',64,.18,.37,.4,'#ffffff',{}],
    ['pvc','樹脂カバー（アイボリー）','じゅしかばー',5,'屋内の露出配管用。アイボリーの塩ビを同色のピンで固定。',64,0,.57,.4,'#e8ddba',{overlapMM:26,pinPitchMM:42}],
    ['inox','ステンレス','すてんれす',4,'細い圧延筋に沿って光が帯状に映ります。',80,.97,.16,.4,'#c7c8c5',{}]
  ];
  const items=data.map(([id,name,reading,group,description,tile,metalness,roughness,thicknessMM,color,detail])=>{
    const mesh=group===3;
    const pitch=mesh?detail.openingMM+2*thicknessMM:0;
    const sizeMM=mesh?[pitch*detail.cellsX,Math.sqrt(3)*pitch*detail.cellsY]:[tile,tile];
    const channels=['color','normal','roughness',...(mesh?['alpha']:[])];
    const dir=id==="paint"?"silver":id, shared=detail.base||dir; // 黒い箔は、しわ・織り目（凹凸）をもとの銀と共有し、色だけ別に持つ
    const paths=suffix=>Object.fromEntries(channels.map(k=>[k,'img/materials/'+(k==='color'?dir:shared)+'/'+k+suffix+(k==='color'?'.webp':'.png')]));
    return {id,base:detail.base||id,offlineBase:detail.base?'img/materials/'+detail.base+'/local.js':null,name,reading,group:sections[group],description,sizeMM,metalness,roughness,thicknessMM,color,detail,
      resolution:mesh?2048:1024,maps:paths(''),light:paths('-512'),viewerMaps:['glass','rock'].includes(id)?paths(''):paths('-512'),preview:'img/materials/'+dir+'/flat.webp',
      offline:'img/materials/'+dir+'/local.js'};
  });
  const colors={
    silver:['シルバー','#b0b5b4'],matteSilver:['レヂノシルバー','#b9bfbd',true],
    cream:['ニュークリーム','#dce2c6'],ivory:['アイボリー','#d0d2ca'],snow:['ホワイト','#fbfbfb'],
    gray:['グレー','#748886'],komatsu:['小松色','#7da691'],blue:['ブルー','#01445e'],
    green:['グリーン','#003b25'],brick:['レンガ','#6d2418'],red:['ニューレッド','#8f1010'],
    brown:['こげ茶','#3f3f36'],black:['黒','#2e3937',true]
  };
  // カラー金網（塩ビで包んだ亀甲金網）の色。売られている色見本の写真から拾った見立て。茶もあるが、色見本が無いので入れていない。
  const netColors={
    white:['白','#efece5'],green:['緑','#1a9550'],blue:['青','#0e64c6'],red:['赤','#bb3a3d'],
    yellow:['黄','#d8da40'],orange:['橙','#bc7718'],purple:['紫','#643a7c'],gray:['灰','#85857f'],black:['黒','#111314']
  };
  // 着色ALGCの色。販売店の色見本（印刷物の写し）から拾った見立て。黒2色は別の見本にある。仕様が変わった2色と、読み取れなかった白2色は入れていない。
  const foilColors={
    cream:['クリーム','#fef1a6'],vanilla:['バニラ','#fdffe2'],ivory:['アイボリー','#f0edd8'],
    pgreen:['パステルグリーン','#cfe4b4'],pblue:['パステルブルー','#aedce8'],pgray:['パステルグレー','#d9dfe2'],
    gray:['グレー','#c1c9b1'],green:['緑','#3c885f'],blue:['青','#3a71ae'],navy:['紺','#02376e'],
    red:['赤','#e31d42'],brown:['茶','#825b3a'],wine:['ワイングレー','#7a727a'],dgray:['ダークグレー','#4d5a74']
  };
  // 亀甲金網の色。銀（亜鉛めっき）が基本。色つきは塩ビで包んだ物で、色はカラー金網と同じ色見本から。
  const hexColors={zinc:['銀（亜鉛めっき）','#a5aaa7'],white:['白','#efece5'],green:['緑','#1a9550'],blue:['青','#0e64c6'],red:['赤','#bb3a3d'],
    yellow:['黄','#d8da40'],orange:['橙','#bc7718'],purple:['紫','#643a7c'],gray:['灰','#85857f'],black:['黒','#111314']};
  const hexPreview=key=>'img/materials/hex/flat'+(key==='zinc'||!hexColors[key]?'':'-'+key)+'.webp';
  const netPreview=key=>'img/materials/white/flat'+(key==='white'||!netColors[key]?'':'-'+key)+'.webp';
  function palette(holder,selected,change,set=colors,gloss=true){
    holder.replaceChildren();
    for(const [key,[name,hex,matte]] of Object.entries(set)){
      const b=document.createElement('button');b.type='button';b.dataset.color=key;
      b.title=name;b.setAttribute('aria-label',name+(!gloss?'':matte?'（つやなし）':'（つやあり）'));
      b.style.setProperty('--sample',hex);b.setAttribute('aria-pressed',String(key===selected));
      b.onclick=()=>change(key);holder.append(b);
    }
  }
  return {items,sections,colors,netColors,netPreview,hexColors,hexPreview,foilColors,palette,pipeOD:60.5,studio:{horizon:[[0,'#e4e5da'],[.20,'#8d9c99'],[.36,'#455754'],[.50,'#33413e'],[.60,'#a8a8a0'],[.70,'#5e625b'],[1,'#262d2d']],panels:[[12,92,330,56,'#fffae9'],[55,188,317,42,'#102021'],[45,239,298,23,'#f4efe1'],[423,61,42,197,'#edf3ee'],[557,122,239,69,'#fbfbf2'],[538,210,270,30,'#152324'],[862,114,54,185,'#d8e4e2']]}};
})();
