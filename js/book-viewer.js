/* A single on-demand specimen viewer. All geometry and UV coordinates use millimetres. */
(() => {
  const T=window.BookThree, book=window.MaterialBook, tau=2*Math.PI;
  const byId=new Map(book.items.map(m=>[m.id,m]));
  const localBundles=new Map();
  window.bookLocalMaps=Object.create(null);
  function localMaps(m){
    if(!localBundles.has(m.id)){
      localBundles.set(m.id,new Promise((resolve,reject)=>{
        const script=document.createElement('script');script.src=m.offline;script.onload=resolve;
        script.onerror=reject;document.head.append(script);
      }).then(()=>m.offlineBase&&new Promise((resolve,reject)=>{
        const script=document.createElement('script');script.src=m.offlineBase;script.onload=resolve;script.onerror=reject;document.head.append(script);
      })));
    }
    return localBundles.get(m.id);
  }
  async function surfaceMaterial(m,renderer){
    if(location.protocol==='file:')await localMaps(m);
    const loader=new T.TextureLoader(), textures=[];
    try{
      const maps=await Promise.all(Object.entries(m.viewerMaps).map(async ([k,path])=>{
        const texture=await loader.loadAsync(window.bookLocalMaps[path]||path);
        texture.wrapS=texture.wrapT=T.RepeatWrapping;
        texture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8);
        if(k==='color')texture.colorSpace=T.SRGBColorSpace;
        textures.push(texture);return [k,texture];
      }));
      const map=Object.fromEntries(maps);
      const material=new T.MeshStandardMaterial({map:map.color,normalMap:map.normal,roughnessMap:map.roughness,
        normalScale:new T.Vector2().setScalar(m.detail.normalScale??1),metalness:m.metalness,roughness:m.roughness,side:T.DoubleSide,...(map.alpha?{alphaMap:map.alpha,transparent:true,depthWrite:false}: {})});
      return {material,dispose(){material.dispose();textures.forEach(t=>t.dispose());}};
    }catch(error){textures.forEach(t=>t.dispose());throw error;}
  }
  // Each face has its own UVs, so cut ends keep the same physical texture scale as the outside.
  function sleeve(parent,{a,b,r,inner=r-1,mat,tile=[80,80],square=false,gap=0,angle=0,sweep=tau,detail=null,net=false,fitCorners=false,backing=null,lap=false}){
    const coords=[],uv=[],indices=[],phase=[];
    function point(x,f,radius,outer){
      const t=angle+f*sweep,cy=Math.cos(t),sz=Math.sin(t);
      const q=square?1/Math.max(Math.abs(cy),Math.abs(sz)):1;
      const displace=(outer||lap)&&detail?detail(x,f):0;
      return [x,cy*q*(radius+displace),sz*q*(square?radius+8.1+displace:radius+displace)];
    }
    function patch(nx,ny,sample,invert=false){
      const start=coords.length/3;
      for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
        const f=ny===slices?rings[j]:j/ny;
        const [p,u,v]=sample(i/nx,f,j);coords.push(...p);phase.push(f);uv.push(u/tile[0],v/tile[1]);
        if(i<nx&&j<ny){
          const s=start+j*(nx+1)+i;
          if(invert)indices.push(s,s+1,s+nx+1,s+1,s+nx+2,s+nx+1);
          else indices.push(s,s+nx+1,s+1,s+1,s+nx+1,s+nx+2);
        }
      }
    }
    const divisions=Math.max(3,Math.ceil((square?80:96)*sweep/tau)),axial=detail?36:2;
    const rings=Array.from({length:divisions+1},(_,i)=>i/divisions);
    if(square&&fitCorners){
      for(let t=Math.PI/4;t<angle+sweep;t+=Math.PI/2){
        const f=(t-angle)/sweep;
        if(f>0&&rings.every(v=>Math.abs(v-f)>1e-6))rings.push(f);
      }
      rings.sort((a,b)=>a-b);
    }
    const slices=rings.length-1;
    const arcLut=[0];let previous=point(a,0,r,false);
    for(const f of rings.slice(1)){const p=point(a,f,r,false);arcLut.push(arcLut[arcLut.length-1]+Math.hypot(p[1]-previous[1],p[2]-previous[2]));previous=p;}
    function side(radius,outer){
      patch(axial,slices,(i,f,j)=>{const x=a+(b-a)*i;return [point(x,f,radius,outer),x,arcLut[j]];},!outer);
    }
    side(r,true);const outsideCount=indices.length;
    if(!net)side(inner,false);
    if(!net)for(const end of [a,b])patch(2,slices,(i,f)=>{
      const p=point(end,f,inner+(r-inner)*i,false);return [p,p[2],p[1]];
    },end===b);
    if(gap)for(const f of [0,1])patch(1,1,(i,j)=>{
      const x=a+i*(b-a),rad=inner+j*(r-inner);return [point(x,f,rad,false),x,rad];
    });
    const geo=new T.BufferGeometry();geo.setIndex(indices);
    geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
    geo.userData.phase=phase;if(backing){geo.addGroup(0,outsideCount,0);geo.addGroup(outsideCount,indices.length-outsideCount,1);}
    const mesh=new T.Mesh(geo,backing?[mat,backing]:mat);parent.add(mesh);return mesh;
  }
  function overlap(item,r,backing){
    const width=item.detail.overlapMM||12,th=item.thicknessMM,extra=width/r;
    return {angle:.50,sweep:tau+extra,r,inner:r-th,gap:true,lap:true,
      backing:item.id==='paper'?backing:null,
      detail:(x,f)=>th*Math.min(1,Math.max(0,(f*(tau+extra)-tau+.06)/.06))};
  }
  function coverPins(parent,material,item,r,a,b){
    const theta=.50+(item.detail.overlapMM-4)/r, heads=[];
    for(let x=a+8;x<=b-3;x+=item.detail.pinPitchMM){
      const pin=new T.Mesh(new T.SphereGeometry(1,16,10),material);
      pin.rotation.x=theta;pin.scale.set(3.1,1.35,3.1);parent.add(pin);heads.push(pin);
      pin.position.x=x;
    }
    return progress=>heads.forEach((pin,i)=>{
      const f=Math.min(1,Math.max(0,progress*heads.length-i));
      pin.visible=f>0;const d=r+item.thicknessMM+.6+(1-f)*9;
      pin.position.y=d*Math.cos(theta);pin.position.z=d*Math.sin(theta);
    });
  }
  function netColor(material,key){ // カラー金網：白い線の見本に、選んだ色をのせる
    const c=book.netColors[key]||book.netColors.white;
    const plain=key==='white'||!book.netColors[key];
    material.color.set(plain?'#ffffff':c[1]);if(!plain)material.color.multiplyScalar(.87); // 線の絵は少し明るく描かれるので、その分だけ色を落として見本の色に合わせる
    material.roughness=c[2]??.49;if(!plain)material.envMapIntensity=.5; // 色つきは、まわりの白い映り込みを弱めて、色をはっきり出す
  }
  function hexColor(material,key){ // 亀甲金網：銀はもとのまま。色つきは、樹脂で包んだ線として色をのせる
    const item=byId.get('hex'),c=book.hexColors[key];
    if(key==='zinc'||!c){material.color.set('#ffffff');material.metalness=item.metalness;material.roughness=item.roughness;return;}
    material.color.set(c[1]).multiplyScalar(1.95);material.metalness=.05;material.roughness=.49;material.envMapIntensity=.5; // 銀の線の絵は暗めなので、その分だけ色を持ち上げる
  }
  function foilColor(material,key){ // 着色ALGC：白い織り目の見本に、選んだ色をのせる。塗った面なので、金属の照りは弱い
    const c=book.foilColors[key]||book.foilColors.cream;
    material.color.set(c[1]);material.metalness=.16;material.roughness=.42;
  }
  function paintColor(material,key){
    const [,hex,matte]=book.colors[key]||book.colors.silver;
    material.color.set(hex);material.roughness=matte?.78:.36;
    material.metalness=key==='silver'||key==='matteSilver'?.32:.12;
  }
  // The fine broken silhouette is real geometry. Every strand samples the approved colour map.
  function fibres(parent,m,a,b,inner,r,square,material,canCover=false){
    let seed=71;const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
    const pos=[],uv=[],colors=[],ends=[],body=[],tile=m.sizeMM[0],glass=m.id==='glass';
    // Bundles lie across one another; the trimmed end exposes short, broken tips.
    for(let i=0;i<(glass?17500:20000);i++){
      const end=i%5===0,x=end?b:a+(b-a)*rand(),theta=rand()*tau,cy=Math.cos(theta),sz=Math.sin(theta);
      const scale=square?1/Math.max(Math.abs(cy),Math.abs(sz)):1;
      const d=end?Math.sqrt(inner*inner+rand()*(r*r-inner*inner)):r+.10;
      const y=d*cy*scale,z=(square?(d+8.1):d)*sz*scale;
      const lean=Math.sin(x*.08+theta*4)*.68+(rand()-.5)*2.4;
      const len=(glass?4.4:2.6)*(.4+rand()),w=(glass?.27:.22)*(.5+rand());
      const lift=end?1.1:(.28+rand()*.82),tx=len,ty=-sz*lean*len,tz=cy*lean*len;
      const tip=end?[x+lift,y+ty*.4,z+tz*.4]:[Math.min(b+.6,x+tx),y+ty+cy*lift,z+tz+sz*lift];
      if(canCover){
        const first=pos.length/3;
        (end?ends:body).push(first,first+1,first+2);
      }
      pos.push(x,y,z,...tip,x+(end?.05:0),y-sz*w,z+cy*w);
      const u=x/tile,v=theta*r/tile;uv.push(u,v,u+.02,v+.01,u,v+.004);
      const tint=rand()>.42?1.32:.44;for(let j=0;j<3;j++)colors.push(tint,tint,tint);
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
    if(!material.userData.strands){const strands=material.clone();strands.vertexColors=true;
      material.userData.strands=strands;material.addEventListener('dispose',()=>strands.dispose());}
    const mesh=new T.Mesh(g,material.userData.strands);parent.add(mesh);
    if(!canCover)return;
    // Keep the end triangles as an independent draw range when the wrapper is fitted.
    g.setIndex(ends.concat(body));
    return covered=>g.setDrawRange(0,covered?ends.length:g.index.count);
  }
  function createViewer(host){
    const canvas=document.createElement('canvas');
    const context=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
    if(!context)throw Error('WebGL unavailable');
    const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.setClearColor(0,0);
    renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;
    const scene=new T.Scene(),room=new T.RoomEnvironment(), maker=new T.PMREMGenerator(renderer);
    // Long luminaires and a dark card give stainless a banded reflection identical for all samples.
    for(const [x,y,z,sx,sy,sz,intensity] of [[1,7,9,21,.8,.25,9],[-3,3,8,18,1.2,.25,.025],[0,-1,-6,21,1.4,.3,5]]){
      const p=new T.Mesh(new T.BoxGeometry(sx,sy,sz),new T.MeshBasicMaterial({color:new T.Color().setScalar(intensity)}));p.position.set(x,y,z);room.add(p);
    }
    const env=maker.fromScene(room,.018);scene.environment=env.texture;room.dispose();
    // A measured material is compared in one virtual studio, with light and dark walls
    // fixed in world space. Long strip reflections follow the metal as the sample turns.
    const card=document.createElement('canvas');card.width=1024;card.height=512;
    const ctx=card.getContext('2d'),horizon=ctx.createLinearGradient(0,0,0,512);
    for(const [at,col] of book.studio.horizon)horizon.addColorStop(at,col);
    ctx.fillStyle=horizon;ctx.fillRect(0,0,1024,512);
    for(const [x,y,w,h,c] of book.studio.panels){
      ctx.fillStyle=c;ctx.fillRect(x,y,w,h);
    }
    const studioMap=new T.CanvasTexture(card);studioMap.mapping=T.EquirectangularReflectionMapping;studioMap.colorSpace=T.SRGBColorSpace;
    const strips=maker.fromEquirectangular(studioMap);studioMap.dispose();maker.dispose();
    scene.add(new T.HemisphereLight(0xffffff,0x404a45,.65));
    const sun=new T.DirectionalLight(0xfff4e6,1.85);sun.position.set(-150,270,180);scene.add(sun);
    const camera=new T.OrthographicCamera();camera.position.set(205,108,305);camera.lookAt(0,0,0);
    const turn=new T.Group();scene.add(turn);
    let snapshotPending=true;const still=document.createElement('img');still.className='retained';still.alt='';
    let current=null,materialId='',generation=0,active=false,alive=true,frame=0,last=0,time=0,yaw=0,pitch=0,zoom=1,dropSet=[],slow=0,qualityReduced=false;
    let rig=null,rigVersion=0,anim=null,assembled=null,dripLevel=1;
    let held=false,resume=0,velocity=0;
    const texCache=new Map(),own=[];
    const solid=(color,metalness,roughness)=>{
      const m=new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide});own.push(m);return m;
    };
    const base=solid('#727977',.69,.49),bore=solid('#394146',.46,.62),rim=solid('#9b9f9c',.72,.38);
    const capWhite=solid('#fbfaf5',0,.5),capSilver=solid('#b3b9bc',1,.17),plate=solid('#a9b0b3',.95,.24),capBlack=solid('#17181a',.05,.46),plateBlack=solid('#1c1d1f',.55,.42);
    const backing=solid('#96948a',.01,.93);
    const cutRock=solid('#695747',0,.97),cutRubber=solid('#151818',0,.98);
    const waterDrop=new T.MeshPhysicalMaterial({color:0xaccbd0,metalness:.53,roughness:.09,clearcoat:1});own.push(waterDrop);
    function cached(id){
      if(!texCache.has(id))texCache.set(id,surfaceMaterial(byId.get(id),renderer));
      return texCache.get(id);
    }
    function removeSpecimen(){
      if(!current)return;
      turn.remove(current);current.traverse(o=>o.geometry?.dispose());
      current.userData.owned.forEach(m=>m.dispose());dropSet=[];current=null;
    }
    function solidPart(parent,geometry,mat){const mesh=new T.Mesh(geometry,mat);parent.add(mesh);return mesh;}
    function cutMarks(parent,m,x,inner,r,square){
      if(!['rock','rubber'].includes(m.id))return;
      const points=[],isRock=m.id==='rock';
      const vertex=(t,d)=>{const c=Math.cos(t),s=Math.sin(t),q=square?1/Math.max(Math.abs(c),Math.abs(s)):1;
        return [x+.12,d*c*q,(square?d+8.1:d)*s*q];};
      let seed=24;const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
      if(isRock){
        for(let d=inner+1.7;d<r-.5;d+=2.9)for(let i=0;i<128;i++){
          const a=i*tau/128,b=(i+1)*tau/128;
          const from=d+.35*Math.sin(a*3+d),to=d+.35*Math.sin(b*3+d);
          points.push(...vertex(a,from),...vertex(b,to),...vertex(a,from+.25),
            ...vertex(b,to),...vertex(b,to+.25),...vertex(a,from+.25));
        }
      }else{
        for(let i=0;i<r*31;i++){const angle=rand()*tau,d=Math.sqrt(inner*inner+rand()*(r*r-inner*inner));
          const [xx,y,z]=vertex(angle,d),h=m.detail.cellMM*(.6+rand()*1.6);
          for(let j=0;j<6;j++)points.push(xx,y,z,xx,y+h*Math.cos(j*tau/6),z+h*Math.sin(j*tau/6),xx,y+h*Math.cos((j+1)*tau/6),z+h*Math.sin((j+1)*tau/6));
        }
      }
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.computeVertexNormals();
      const mat=isRock?cutRock:cutRubber;parent.add(new T.Mesh(geo,mat));
    }
    async function choose(m,thickness,accept=()=>true,color="silver",net="white",tint="cream",hexc="zinc"){
      const request=++generation;
      const [asset,foil]=await Promise.all([cached(m.id),m.group==='金網'?cached('alk'):m.id==='gcb'?cached('glass'):null]);
      if(request!==generation||!alive||!accept())return;
      removeSpecimen();rig=null;anim=null;current=new T.Group();current.userData.owned=[];turn.add(current);
      const g=current, ownSolid=(opts)=>{const mat=new T.MeshStandardMaterial(opts);g.userData.owned.push(mat);return mat;};
      foot.position.y=-(m.group==='保温材'?book.pipeOD/2+thickness+6:m.id==='water'?44:54);materialId=m.id;snapshotPending=true;const square=m.id==='duct'||m.id==='gcb',pipeR=book.pipeOD/2;
      asset.material.envMap=strips.texture;
      asset.material.envMapIntensity=m.group==='板金'?1.65:1.05;
      asset.material.needsUpdate=true;
      if(m.id==='paper'){asset.material.envMap=env.texture;asset.material.envMapIntensity=1.82;}
      if(m.base!==m.id)asset.material.envMapIntensity=m.roughness>.6?.24:.72;
      if(m.id==='paint')paintColor(asset.material,color);
      if(m.id==='white')netColor(asset.material,net);
      if(m.id==='hex')hexColor(asset.material,hexc);
      if(m.id==='algcc')foilColor(asset.material,tint);
      const common={mat:asset.material,tile:m.sizeMM,square};
      const ring=(a,b,r,inner,mat,more={})=>sleeve(g,{a,b,r,inner,mat,square,...more});
      const isCore=m.group==='保温材';
      if(m.group==='下地'){
        const r=m.id==='water'?pipeR:45;
        sleeve(g,{...common,a:-105,b:105,r,inner:r-m.thicknessMM});
        ring(-104,103,r-m.thicknessMM-.05,r-m.thicknessMM-.22,bore);
        if(m.id==='water'){
          const gray=ownSolid({color:m.detail.joint,roughness:.6}),blue=ownSolid({color:m.detail.band,roughness:.43});
          ring(-108,-68,r+6,r-.4,gray);ring(-109,-97,r+7,r+5.9,blue);ring(-72,-68,r+6.8,r+5.8,gray);
          const ball=new T.SphereGeometry(1,16,12);
          for(let i=0;i<9;i++){const d=solidPart(g,ball,waterDrop);dropSet.push(d);}
        }else if(square){
          for(const x of [-99,98]){ring(x,x+3,r+4,r-.6,rim);ring(x-2,x+4,r+.7,r-.5,rim);}
          for(const x of [-51,26])ring(x,x+2.6,r+1.1,r-.1,asset.material,{tile:m.sizeMM});
        }else{
          const points=[];for(let i=0;i<=240;i++){const f=i/240,t=f*tau*4.35;points.push(new T.Vector3(-104+f*208,r*Math.cos(t),r*Math.sin(t)));}
          solidPart(g,new T.TubeGeometry(new T.CatmullRomCurve3(points),256,1.0,7,false),rim);
        }
      }else{
        const r=isCore?pipeR:42;
        ring(-111,111,r,r-2.2,base);ring(-109,110,r-2.25,r-2.5,bore);
        if(isCore){
          const skinR=r+thickness;
          const halves=m.id==='rubber'?1:m.id==='gcb'?4:2;
          for(let i=0;i<halves;i++)sleeve(g,{...common,...(m.id==='gcb'?{backing:foil.material}:{}),a:-97,b:78,r:skinR,inner:r+.05,
            angle:m.id==='gcb'?Math.PI/4+i*tau/4+.008:i*tau/halves+.29,sweep:tau/halves-.016,gap:1});
          if(m.id==='glass'||m.id==='rock')fibres(g,m,-97,78,r,skinR,false,asset.material);
          cutMarks(g,m,78,r,skinR,false);
        }else{
          const net=m.group==='金網',jacket=m.group==='板金';
          if(net)sleeve(g,{a:-102,b:92,r:r+.45,inner:r+.05,mat:foil.material,tile:byId.get('alk').sizeMM});
          const skinR=r+(net?1.6:1.1);
          if(m.id==='pvc'||m.id==='paper'){
            sleeve(g,{...common,a:-99,b:85,...overlap(m,skinR,backing)});
            if(m.id==='pvc')coverPins(g,asset.material,m,skinR,-99,85)(1);
          }else sleeve(g,{...common,a:-99,b:net?57:85,r:skinR,inner:skinR-(net?.09:m.thicknessMM),angle:.64,sweep:tau-.008,
            detail:(x,f)=>net?0:(f>.982?.55:0)+(jacket?1.15*Math.exp(-((Math.abs(x+7)-83)**2)/3.2):0)});
          if(!net&&m.id!=='pvc'&&m.id!=='paper'){sleeve(g,{...common,a:-99,b:85,r:skinR+.37,inner:skinR+.05,angle:.64,sweep:.065,gap:1});}
          if(m.base==='algc'){
            const pinMat=rim, circumference=tau*skinR;
            for(const [cx,cy] of m.detail.pins){
              for(let x=cx*m.sizeMM[0]-m.sizeMM[0];x<84;x+=m.sizeMM[0]){
                if(x<-96)continue;
                for(let arc=(1-cy)*m.sizeMM[1];arc<circumference;arc+=m.sizeMM[1]){
                  const a=.64+arc/skinR;
                  const pin=solidPart(g,new T.SphereGeometry(1,16,8),pinMat);
                  pin.position.set(x,(skinR+.3)*Math.cos(a),(skinR+.3)*Math.sin(a));
                  pin.rotation.x=a;pin.scale.set(2.6,.72,2.6);
                }
              }
            }
          }
        }
      }
      yaw=0;pitch=0;zoom=1;resize();
      // Commit a newly loaded specimen immediately when the stage is on screen.
      const rect=host.getBoundingClientRect();
      if(rect.bottom>0&&rect.top<innerHeight&&!document.hidden){
        active=true;cancelAnimationFrame(frame);frame=0;last=0;draw(performance.now());
      }
    }
    async function assemble(spec,animateLayer){
      const version=++rigVersion;
      const baseId={pipe:'water',round:'spiral',square:'duct'}[spec.type];
      const ids=[...(spec.stage>=1?[spec.core,...(spec.core==='gcb'?['glass']:[])]:[]),...(spec.stage>=2?[spec.cover]:[]),...(spec.stage>=3?[spec.finish]:[])];
      const mats=await Promise.all(ids.filter(id=>id!=='none').map(async id=>{
        const {material}=await cached(id);material.envMap=strips.texture;
        material.envMapIntensity=byId.get(id).group==='板金'?1.65:1.05;
        if(id==='paper'){
          material.envMap=env.texture;material.envMapIntensity=1.82;
        }else if(byId.get(id).base==='alk'){
          material.envMap=env.texture;material.envMapIntensity=1.30;
        }else if(byId.get(id).group==='金網'){
          window.prepareInsulationWire(material,byId.get(id));
          material.envMap=env.texture;material.envMapIntensity=1.55;
        }
        if(byId.get(id).base!==id)material.envMapIntensity=byId.get(id).roughness>.6?.24:.72; // 黒い箔：まわりの映り込みを弱めて、黒を黒く見せる
        material.needsUpdate=true;
        return [id,material];
      }));
      if(version!==rigVersion||!alive)return;
      if(baseId!==materialId||!current)await choose(byId.get(baseId),20,()=>version===rigVersion);
      if(version!==rigVersion||!alive||!current)return;
      if(anim&&rig)rig.update(1);
      const assets=Object.fromEntries(mats);if(assets.paint)paintColor(assets.paint,spec.color);if(assets.white)netColor(assets.white,spec.net);if(assets.hex)hexColor(assets.hex,spec.hexc);if(assets.algcc)foilColor(assets.algcc,spec.foil);
      const old=rig?.group;
      rig=window.buildInsulation(current,spec,assets,sleeve,fibres,cutMarks,old,animateLayer,{rim,capWhite,capSilver,capBlack,plate,plateBlack,backing,overlap,coverPins});
      assembled={...spec};dripLevel=spec.stage===0?1:0;
      dropSet.forEach(d=>d.visible=!!dripLevel);
      foot.position.y=-(spec.stage?(spec.type==='pipe'?30.25:45)+Number(spec.thickness)+7:baseId==='water'?53:57);
      if(animateLayer>0){anim={elapsed:0};rig.update(0);}else{anim=null;rig.update(1);}
      snapshotPending=true;resize();schedule();
    }
    function schedule(){if(alive&&active&&!frame)frame=requestAnimationFrame(draw);}
    function draw(now){
      frame=0;if(!active||!alive)return;
      const dt=last?now-last:0;last=now;time+=Math.min(100,dt);
      const seconds=Math.min(100,dt)/1000;
      if(!held){yaw+=velocity*seconds;velocity*=Math.exp(-5*seconds);if(now>resume)yaw+=seconds*.10;}
      turn.rotation.set(pitch,yaw,-.07);
      if(anim){anim.elapsed+=dt;const t=Math.min(1,anim.elapsed/1280);
        rig.update(t*t*(3-2*t));if(t>=1){anim=null;snapshotPending=true;}}
      dropSet.forEach((d,i)=>{
        const p=(time/2400+i*.373)%1,fall=Math.max(0,(p-.78)/.22),a=1.85+(i%4)*.35;
        const grow=.62+Math.min(1,p/.78)*1.08;
        d.position.set(-59+i*18,Math.cos(a)*(book.pipeOD/2+1)-fall*fall*44,Math.sin(a)*(book.pipeOD/2+1));
        d.scale.set(grow,grow*(1.22+1.7*Math.sin(Math.PI*fall)),grow);
      });
      for(const [i,wet] of wetSpots.entries()){
        wet.visible=materialId==='water';
        const phase=(time/2400+i*.373)%1;
        wet.userData.wet=dripLevel?Math.max(.28,1-phase*.74):Math.max(0,(wet.userData.wet||0)-seconds*.4);
        wet.position.y=foot.position.y+.18;wet.scale.setScalar(wet.userData.wet*3.5);
        wet.position.x=(-59+i*18)*Math.cos(yaw);wet.position.z=-(-59+i*18)*Math.sin(yaw)+12;
      }
      renderer.render(scene,camera);canvas.dataset.material=materialId;
      if(current&&snapshotPending){
        still.src=canvas.toDataURL('image/webp',.85);snapshotPending=false;
      }
      if(dt>170&&dt<2000)slow++;else slow=Math.max(0,slow-1);
      if(slow>12&&!qualityReduced){qualityReduced=true;slow=0;renderer.setPixelRatio(Math.min(.85,devicePixelRatio));resize();}
      if(slow>25){host.dispatchEvent(new Event('bookslow'));return;}
      if(current)schedule();
    }
    function resize(){
      const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight),asp=w/h;
      const portrait=!!assembled&&asp<.92;camera.lookAt(0,0,0);if(portrait)camera.rotateZ(.59);
      const half=Math.max(assembled?100:83,(portrait?(assembled.stage?(assembled.type==='square'?151:130):105):132)/asp)/zoom;Object.assign(camera,{left:-half*asp,right:half*asp,top:half,bottom:-half,near:.1,far:1200});
      camera.updateProjectionMatrix();renderer.setSize(w,h,false);schedule();
    }
    const shadowMat=new T.MeshBasicMaterial({transparent:true,depthWrite:false});
    const blot=document.createElement('canvas');blot.width=blot.height=128;
    const brush=blot.getContext('2d'),soft=brush.createRadialGradient(64,64,3,64,64,64);
    soft.addColorStop(0,'rgba(4,13,14,.67)');soft.addColorStop(.52,'rgba(4,13,14,.32)');soft.addColorStop(1,'rgba(4,13,14,0)');
    brush.fillStyle=soft;brush.fillRect(0,0,128,128);
    shadowMat.map=new T.CanvasTexture(blot);
    const foot=new T.Mesh(new T.PlaneGeometry(297,145),shadowMat);foot.rotation.x=-Math.PI/2;foot.position.y=-57;scene.add(foot);
    const wetSpots=Array.from({length:9},()=>{const mark=new T.Mesh(new T.SphereGeometry(1,12,6),waterDrop);
      const holder=new T.Group();mark.scale.set(1,.045,.69);holder.add(mark);scene.add(holder);return holder;});
    host.append(still,canvas);const ro=new ResizeObserver(resize);ro.observe(host);resize();
    return {choose,assemble,canvas,angle(){return yaw;},hold(on){held=on;resume=performance.now()+2800;if(on)velocity=0;},rotate(dx,dy){resume=performance.now()+2800;velocity=Math.max(-1.7,Math.min(1.7,dx*14));yaw+=dx;pitch=Math.max(-1.1,Math.min(1.1,pitch+dy));schedule();},
      closeup(on){snapshotPending=true;zoom=on?1.65:1;resize();},visible(on){active=on;host.classList.toggle('resting',!on);last=0;if(on)schedule();else{cancelAnimationFrame(frame);frame=0;}},
      dispose(){alive=false;generation++;cancelAnimationFrame(frame);ro.disconnect();removeSpecimen();wetSpots.forEach(n=>n.children[0].geometry.dispose());own.forEach(m=>m.dispose());foot.geometry.dispose();shadowMat.map.dispose();shadowMat.dispose();texCache.forEach(p=>p.then(a=>a.dispose(),()=>{}));env.dispose();strips.dispose();renderer.dispose();canvas.remove();still.remove();}
    };
  }
  window.MaterialBookViewer={createViewer};
})();
