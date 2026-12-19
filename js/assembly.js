// Build the construction sequence in millimetres. Sample surfaces come from MaterialBook.
(() => {
  const T=window.BookThree, tau=Math.PI*2;
  const ledger=new Map(MaterialBook.items.map(m=>[m.id,m]));
  // Use the sample sheet's wire layout in millimetres. Evaluate its silhouette at
  // screen resolution so filtering a mostly empty alpha tile cannot erase the wire.
  function prepareWire(material,item){
    if(material.userData.woven)return;
    material.userData.woven=true;
    material.alphaMap=null;
    material.side=0; // Only the outward face carries wire. Holes reveal the actual wrapper.
    material.customProgramCacheKey=()=> 'woven-'+item.id;
    material.onBeforeCompile=shader=>{
      const diameter=item.thicknessMM, pitch=item.detail.openingMM+2*diameter;
      shader.uniforms.wireTile={value:new T.Vector2(...item.sizeMM)};
      shader.uniforms.wirePitch={value:pitch};
      shader.uniforms.wireRadius={value:diameter/2};
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
        uniform vec2 wireTile;
        uniform float wirePitch,wireRadius;
        // The vector points from the nearest wire centre towards the fragment.
        void nearestStrand(vec2 delta,float z,inout vec3 hit){
          float d=length(delta),best=length(hit.xy);
          if(d<wireRadius && best<wireRadius){
            float top=z+sqrt(max(0.,wireRadius*wireRadius-d*d));
            if(top>hit.z+sqrt(max(0.,wireRadius*wireRadius-best*best)))hit=vec3(delta,z);
          }else if(d<best)hit=vec3(delta,z);
        }
        void wireNode(vec2 at,float side,float pitch,inout vec3 hit){
          vec2 period=vec2(pitch,3.*side);
          vec2 p=mod(at+period*.5,period)-period*.5;
          float t=clamp(p.y/side+.5,0.,1.),turn=t*12.566371;
          for(int k=0;k<2;k++){
            float signX=k==0?-1.:1.;
            vec2 offset=p-vec2(signX*wireRadius*sin(turn),(t-.5)*side);
            vec2 tangent=normalize(vec2(signX*wireRadius*12.566371*cos(turn),side));
            if(t>0.&&t<1.)offset-=tangent*dot(offset,tangent);
            nearestStrand(offset,signX*wireRadius*cos(turn),hit);
            vec2 slope=vec2(signX*pitch*.5,side*.5);
            vec2 q=vec2(p.x,abs(p.y)-side*.5);
            vec2 off=q-slope*clamp(dot(q,slope)/dot(slope,slope),0.,1.);
            nearestStrand(vec2(off.x,p.y<0.?-off.y:off.y),0.,hit);
          }
        }`).replace('#include <alphamap_fragment>',`
        vec2 mm=vMapUv*wireTile;
        float side=wirePitch*.577350269;
        vec3 hit=vec3(999.,999.,0.);
        wireNode(mm,side,wirePitch,hit);
        wireNode(mm-vec2(wirePitch*.5,1.5*side),side,wirePitch,hit);
        float dist=length(hit.xy);
        vec2 across=hit.xy/max(dist,.0001);
        float px=clamp(abs(dot(across,dFdx(mm)))+abs(dot(across,dFdy(mm))),.035,1.65);
        float radius=max(wireRadius,.57*px);
        float strand=1.-smoothstep(radius-.50*px,radius+.50*px,dist);
        float contact=1.-smoothstep(radius+.19-.5*px,radius+.36+.5*px,dist);
        diffuseColor.a=strand+(1.-strand)*contact*.72;
        if(diffuseColor.a<.008)discard;
        diffuseColor.rgb=mix(vec3(.045,.049,.05),diffuseColor.rgb*1.24,strand);
      `).replace('#include <normal_fragment_maps>',`
        vec2 flank=across*clamp(dist/radius,0.,.96);
        normal=normalize(tbn*vec3(flank,sqrt(max(.02,1.-dot(flank,flank)))));
      `).replace('#include <opaque_fragment>',`
        // A narrow contact edge gives the bright cylindrical wire depth against silver foil.
        outgoingLight=mix(vec3(.04),outgoingLight,strand);
        #include <opaque_fragment>
      `);
    };
  }
  window.prepareInsulationWire=prepareWire;
  function sequence(parent, spec, assets, sleeve, fibres, cutMarks, previous,animateLayer,hardware) {
    const square=spec.type==='square',pipe=spec.type==='pipe',baseR=pipe?MaterialBook.pipeOD/2:45;
    const radius=baseR+Number(spec.thickness),motions=[];
    const front=square?[0,82,68,53]:[0,66,38,7], group=previous||new T.Group();
    if(!previous)parent.add(group);
    let layer;
    function discard(node){group.remove(node);node.traverse(mesh=>mesh.geometry?.dispose());}
    for(const child of [...group.children])if(child.userData.stage>spec.stage||(child.userData.stage===2&&spec.cover==='none')||(child.userData.stage===0&&(!square||spec.pins==='off')))discard(child);
    function buildLayer(stage,id){
      const key=[spec.type,radius,id].join('/');
      layer=group.children.find(child=>child.userData.stage===stage);
      if(layer?.userData.key===key)return false;
      if(layer)discard(layer);
      layer=new T.Group();layer.userData={stage,key};group.add(layer);return true;
    }
    function skin(stage,id,options,kind,extra={}){
      const item=ledger.get(id), node=sleeve(layer,{square,fitCorners:true,mat:assets[id],tile:item.sizeMM,...options});
      if(stage!==animateLayer)return node;
      const pos=node.geometry.attributes.position,rest=pos.array.slice(),phase=node.geometry.userData.phase;
      const start=options.angle||0;
      motions.push(progress=>{
        if(kind==='plastic')progress=Math.min(1,progress/.72);
        if(square&&spec.pins!=='off'&&stage===3){
          progress=kind==='net'?Math.min(1,progress/.62):Math.max(0,(progress-.24)/.76);
        }
        const open=1-progress;
        for(let i=0;i<pos.count;i++){
          const k=i*3,x=rest[k],y=rest[k+1],z=rest[k+2];let dy=0,dz=0;
          if(kind==='hinge'){
            const hingeY=-(radius-.5),angle=open*(spec.core==='rubber'?(z>=0?1:-1):extra.side)*.94;
            dy=hingeY+(y-hingeY)*Math.cos(angle)-z*Math.sin(angle)-y+open*10;
            dz=(y-hingeY)*Math.sin(angle)+z*Math.cos(angle)-z;
          }else if(kind==='panel'){
            const angle=start+(options.sweep||tau)/2;
            dy=open*38*Math.cos(angle);dz=open*38*Math.sin(angle);
          }else{
            // Unroll each free end about its current contact point. The unsupported
            // mesh bows downward, while a sheet-metal jacket retains its rolled radius.
            const f=phase[i], edge=progress*1.07-.07;
            if(f>edge){
              const loose=f-edge, theta=start+edge*(options.sweep||tau);
              const c=Math.cos(theta),s=Math.sin(theta);
              const r=options.r,sz=square?(r+8.1)/r:1, surf=square?1/Math.max(Math.abs(c),Math.abs(s)):1;
              const length=loose*r*(options.sweep||tau),bend=1-Math.exp(-loose*((kind==='plate'||kind==='plastic')?4:7));
              const free=Math.min(length,(kind==='plate'||kind==='plastic')?42:64),lift=(kind==='net'?38:24)*bend;
              dy=bend*(r*c*surf-y-s*free*.62)+lift-(kind==='net'?14*Math.sin(loose*Math.PI):0);
              dz=bend*(r*s*surf*sz-z+c*free*.62)+open*7;
            }
          }
          pos.setXYZ(i,x,y+dy,z+dz);
        }
        pos.needsUpdate=true;node.geometry.computeVertexNormals();node.frustumCulled=false;
      });
      return node;
    }
    const stage=spec.stage;
    if(square&&spec.pins!=='off'&&buildLayer(0,[stage,spec.cover,spec.finish,spec.pins].join(':'))){
      const net=['hex','white'].includes(spec.finish);
      const metal=!net&&spec.finish!=='none';
      const lastSurface=spec.cover==='none'?1:2;
      function spindle(length,radius){
        const line=new T.CatmullRomCurve3([-length/2,0,length/2].map(y=>new T.Vector3(0,y,0)));
        return new T.Mesh(new T.TubeGeometry(line,2,radius,8,false),hardware.rim);
      }
      for(let face=0;face<4;face++){
        const frame=new T.Group();frame.rotation.x=face*Math.PI/2;layer.add(frame);
        const base=baseR+(face%2?8.1:0);
        const halfWidth=baseR+(face%2?0:8.1);
        const isCap=!/^washer/.test(spec.pins), plateMat=spec.pins==='washerBlack'?hardware.plateBlack:hardware.plate||hardware.rim;
        // 座金＝平たくて広い板（鋲の先を折って押さえる）。ボタンワッシャー＝小さくて丸く盛り上がったふた。
        const headRadius=halfWidth*(isCap ? 0.074 : 0.118);
        for(const [column,x] of [-52,44].entries())for(const z of [-halfWidth/2,halfWidth/2]){
          const underFinish=x<=front[3];
          const seat=base+Number(spec.thickness)+(net&&stage===3&&underFinish?2.25:stage>=2&&spec.cover!=='none'?1.2:.35);
          const shaft=spindle(seat-base,.38);
          shaft.position.set(x,(seat+base)/2,z);frame.add(shaft);
          const hinge=new T.Group();hinge.position.set(x,seat,z);frame.add(hinge);
          const tip=spindle(headRadius*(isCap?.85:.78),.36);
          tip.position.y=headRadius*(isCap?.425:.39);hinge.add(tip);
          const clamped=stage>0&&(net?stage===3:stage>=lastSurface);
          if(!clamped)continue;
          let head;
          if(isCap){
            head=new T.Group();
            const dome=new T.Mesh(new T.SphereGeometry(headRadius,28,14,0,tau,0,Math.PI/2),
              spec.pins==='white'?hardware.capWhite:spec.pins==='black'?hardware.capBlack:hardware.capSilver);
            dome.scale.y=.78;head.add(dome);
            const skirt=new T.Mesh(new T.SphereGeometry(headRadius*1.1,28,10),dome.material); // ふたのふち
            skirt.scale.y=.16;skirt.position.y=.12;head.add(skirt);
            frame.add(head);
          }else{
            head=new T.Group();
            // この3Dの部品箱には円柱が無いので、球をうすくつぶして「平たい板」にする
            const disc=new T.Mesh(new T.SphereGeometry(headRadius,40,12),plateMat);
            const lift=net?.5:0; // 金網の時は、網の外（上）に乗る
            disc.scale.y=.075;disc.position.y=.3+lift;head.add(disc);
            const boss=new T.Mesh(new T.SphereGeometry(headRadius*.3,20,10),plateMat); // 鋲が通る、まん中のふくらみ
            boss.scale.y=.5;boss.position.y=.55+lift;head.add(boss);
            frame.add(head);
          }
          head.position.set(x,seat,z);
          const fit=t=>{
            head.visible=t>0;hinge.visible=!isCap||t<.8;
            head.position.y=seat+(1-Math.min(1,t*1.8))*6;
            hinge.position.y=seat+(isCap?.45:net?1.45:.95);hinge.rotation.x=isCap?0:1.49*Math.max(0,(t-.55)/.45);
          };
          const jacket=t=>{fit(1);head.visible=t<.98;hinge.visible=!isCap&&head.visible;};
          if(metal&&stage===3&&underFinish){jacket(1);if(animateLayer===3)motions.push(jacket);}
          else{
            fit(1);
            if(net&&animateLayer===3)motions.push(t=>fit(Math.max(0,Math.min(1,(t-.62-column*.067)/.24))));
            else if(!net&&animateLayer===lastSurface)motions.push(t=>fit(Math.max(0,(t-.72)/.28)));
          }
        }
      }
    }
    if(stage>=1&&buildLayer(1,spec.core)){
      const parts=square?4:spec.core==='rubber'?1:2;
      // A longitudinal slit opens around a hinge on the underside of the pipe.
      for(let i=0;i<parts;i++)skin(1,spec.core,{...(spec.core==='gcb'&&assets.glass?{backing:assets.glass}:{}),a:-92,b:front[1],r:radius,inner:baseR+.04,
        angle:square?Math.PI/4+i*tau/parts:i*tau/parts+.012,sweep:tau/parts-.015,gap:true},square?'panel':'hinge',{side:i===0?1:-1});
      const cut=new T.Group();layer.add(cut);cutMarks(cut,ledger.get(spec.core),front[1],baseR,radius,square);
      if(animateLayer===1)motions.push(t=>cut.visible=t>.96);
      if(['glass','rock'].includes(spec.core)){
        const tufts=new T.Group();layer.add(tufts);layer.userData.coverFibres=fibres(tufts,ledger.get(spec.core),-92,front[1],baseR,radius,square,assets[spec.core],true);
        if(animateLayer===1)motions.push(t=>tufts.visible=t>.95);
      }
    }
    group.children.find(child=>child.userData.stage===1)?.userData.coverFibres?.((stage>=2&&spec.cover!=='none')||(stage>=3&&spec.finish!=='none'));
    if(stage>=2&&spec.cover!=='none'&&buildLayer(2,spec.cover)){
      if(spec.cover==='paper'){
        skin(2,'paper',{a:-95,b:front[2],...hardware.overlap(ledger.get('paper'),radius+.60,hardware.backing)},'plate');
      }else skin(2,spec.cover,{a:-95,b:front[2],r:radius+.5,inner:radius+.08,angle:.35,sweep:tau+.038,gap:true,
        detail:(x,f)=>f>.983?.52:0},'foil');
      if(ledger.get(spec.cover).base==='algc'&&!square){
        const pins=new T.Group();layer.add(pins);const data=ledger.get(spec.cover),r=radius+1;
        for(const [u,v] of data.detail.pins)for(let x=u*data.sizeMM[0]-192;x<front[2];x+=96){
          if(x< -94)continue;
          for(let arc=(1-v)*96;arc<tau*r;arc+=96){
            const a=.35+arc/r, c=Math.cos(a),s=Math.sin(a),q=square?1/Math.max(Math.abs(c),Math.abs(s)):1;
            const pin=new T.Mesh(new T.SphereGeometry(1,10,6),assets[spec.cover]);
            pin.scale.set(2.25,.72,2.25);pin.rotation.x=a;pin.position.set(x,r*q*c,r*q*s*(square?(r+8.1)/r:1));pins.add(pin);
          }
        }
        if(animateLayer===2)motions.push(t=>pins.visible=t>.97);
      }
    }
    if(stage>=3&&buildLayer(3,spec.finish+':'+spec.cover)){
      const item=ledger.get(spec.finish),net=item.group==='金網',r=radius+(net?1.42:2.15);
      if(item.id==='pvc'){
        const outer=radius+(spec.cover==='none'?.65:1.65);
        skin(3,item.id,{a:-90,b:front[3],...hardware.overlap(item,outer)},'plastic');
        const insert=hardware.coverPins(layer,assets.pvc,item,outer,-90,front[3]);
        if(animateLayer===3)motions.push(t=>insert(Math.max(0,(t-.72)/.28)));else insert(1);
      }else skin(3,item.id,{a:-97,b:front[3],r,net,inner:r-(net?.12:item.thicknessMM),angle:.58,sweep:tau+(net?0:.065),gap:!net,
        detail:(x,f)=>net?0:(f>.974?.75:0)+1.55*Math.exp(-Math.pow((Math.min(Math.abs(x+93),Math.abs(x-front[3]+4)))/1.3,2))},net?'net':'plate');
    }
    return {group,update(t){motions.forEach(fn=>fn(t));}};
  }
  window.buildInsulation=sequence;
})();
