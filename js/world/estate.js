/* Close-range estate. All scene locations share the same authored geography. */
const Estate = (() => {
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  function build(scene,opts={}) {
    const low=opts.lightweight||GameState.data.settings.quality==='low';
    const medium=GameState.data.settings.quality==='medium';
    const rng=U.makeRng(opts.seed||4242),origin=EstateLayout.anchors[opts.location||'welcome']||[0,22,0];
    const facing=opts.location==='fire'?[147,138]:opts.location==='boats'?[EstateLayout.landing.out.x,EstateLayout.landing.out.z]:null;
    // the way the loch lies is always -z, so she can stand with her back to it
    const turn=facing?Math.PI-Math.atan2(...facing):0,axisY=V(0,1,0);
    const toLocal=p=>p.applyAxisAngle(axisY,turn),toWorld=(x,z)=>V(x,0,z).applyAxisAngle(axisY,-turn).add(V(origin[0],0,origin[2]));
    const group=new THREE.Group();group.name='highland-estate';group.rotation.y=turn;group.position.copy(toLocal(V(-origin[0],0,-origin[2])));scene.add(group);
    const mats={}, batches=new Map(),lights=[],gates=[];
    const mat=id=>mats[id]||(mats[id]=EstateMaterials.material(id));
    function mesh(g,id,x=0,y=0,z=0,ry=0,staticMesh=true){
      EstateMaterials.uv(g,id==='lamp'?1:EstateMaterials.families[id][1]);
      g.rotateY(ry);g.translate(x,y,z);
      if(staticMesh){if(!batches.has(id))batches.set(id,[]);batches.get(id).push(g.toNonIndexed());g.dispose();return;}
      const m=new THREE.Mesh(g,mat(id));group.add(m);return m;
    }
    mats.lamp=new THREE.MeshBasicMaterial({color:'#ffd497'});
    const box=(id,w,h,d,x,y,z,ry=0)=>mesh(new THREE.BoxGeometry(w,h,d),id,x,y,z,ry);
    function roof(x,z,w,d,y,h){
      const shape=new THREE.Shape();shape.moveTo(-d/2,0);shape.lineTo(0,h);shape.lineTo(d/2,0);shape.closePath();
      const g=new THREE.ExtrudeGeometry(shape,{depth:w,bevelEnabled:false,steps:1});g.rotateY(Math.PI/2);g.translate(-w/2,0,0);mesh(g,'slate',x,y,z);
    }
    // The same building platform, wings and garden from either side of
    // the glass. A furnished stage already supplies the ground floor.
    const plan=EstateHouse.interiorPlan(CastleLayout);
    const lightHouse=EstateHouse.build(group,low,plan);
    const court=opts.rooms?Ceremony.build(group,Ceremony.centre()):null;
    if(!opts.rooms)CastleInterior.build(group,{shell:true,hour:opts.night?'night':'golden'});
    function arch(z){
      for(let i=0;i<13;i++){
        const a=i/13*Math.PI,b=(i+1)/13*Math.PI,shape=new THREE.Shape();
        shape.moveTo(Math.cos(a)*2.95,Math.sin(a)*2.95);
        shape.lineTo(Math.cos(b)*2.95,Math.sin(b)*2.95);
        shape.lineTo(Math.cos(b)*3.65,Math.sin(b)*3.65);
        shape.lineTo(Math.cos(a)*3.65,Math.sin(a)*3.65);shape.closePath();
        const g=new THREE.ExtrudeGeometry(shape,{depth:6,bevelEnabled:false,steps:1});
        mesh(g,'masonry',0,25.5,z-3);
      }
    }
    arch(38);
    box('gravel',45,.2,55,0,21.99,3);
    box('paving',7.7,.22,20,0,22.005,-14);
    // Mown lawns along the two sides of the gravel sweep. Leave both
    // the lantern walk and the turning circle at the gate clear.
    const lawn=EstateMaterials.material('ground',{color:'#98d272'});
    for (const [left,right,near,far] of [[-22.5,-6,-18,1],[-22.5,-6,7,28],[16,22.5,-18,1],[18,22.5,15,28]]) {
      const w=right-left,d=far-near,x=(left+right)/2,z=(near+far)/2;
      const lawnGeo=EstateMaterials.uv(new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2),4);
      const grass=new THREE.Mesh(lawnGeo,lawn);
      grass.position.set(x,22.113,z);group.add(grass);
      for(const sx of [-1,1]){
        box('paving',.19,.055,d,x+sx*w/2,22.115,z);
        box('paving',w,.055,.19,x,22.115,z+sx*d/2);
      }
    }
    box('masonry',1,1.3,55,-23,22.65,3);
    // The lantern path leaves through a gateway in the east wall, cut exactly
    // to its kerbs: piers either side and a threshold stone level with both.
    const gate=EstateLayout.footpath.gate,gap=EstateLayout.footpath.width/2+.45;
    for(const [from,to] of [[-24.5,gate.z-gap],[gate.z+gap,30.5]])box('masonry',1,1.3,to-from,gate.x,22.65,(from+to)/2);
    for(const side of [-1,1]){
      const z=gate.z+side*(gap+.5);
      box('masonry',1.3,2.3,1.1,gate.x,23.15,z);box('masonry',1.5,.18,1.3,gate.x,24.39,z);box('masonry',.9,.12,.9,gate.x,24.54,z);
    }
    box('masonry',1.4,.2,gap*2,gate.x,22,gate.z);
    for(const x of [-14,14])box('masonry',22,1.4,1,x,22.7,31);
    // Gatehouse and connected causeway: five metres clear between towers.
    for(const x of [-5.5,5.5]){
      box('masonry',5,10,7,x,27,38);roof(x,38,6,8,32,5);
      box('rock',5.2,1.4,7.2,x,22.7,38);
      // hung clear of the rock the tower stands on, so the whole leaf shows
      const hinge=new THREE.Group();hinge.position.set(x<0?-2.76:2.76,22.02,38);
      const sign=x<0?1:-1;
      const panel=new THREE.Mesh(EstateMaterials.uv(new THREE.BoxGeometry(2.72,3.5,.18),2),mat('timber'));panel.position.set(sign*1.36,1.75,0);hinge.add(panel);
      for(const yy of [.5,2.7]){const strap=new THREE.Mesh(new THREE.BoxGeometry(2.68,.12,.24),mat('iron'));strap.position.set(sign*1.36,yy,0);hinge.add(strap);}
      hinge.rotation.y=-sign*Math.PI/2;hinge.userData.sign=sign;group.add(hinge);gates.push(hinge);
    }
    box('masonry',6,2,7,0,30,38);
    for(const x of [-3.15,3.15])box('masonry',.5,1.0,24,x,22.5,57);
    // Road ribbon uses precisely the samples that orient the vehicle.
    const rp=[],uv=[],ind=[];
    for(let i=0;i<EstateLayout.route.points.length;i++){
      const p=EstateLayout.route.points[i],s=EstateLayout.route.sample(p.distance),t=s.tangent;
      for(const side of [-1,1]){rp.push(p.x+t.z*side*2.4,p.y+.13,p.z-t.x*side*2.4);uv.push(side<0?0:1,p.distance/4.8);}
      if(i){const a=(i-1)*2;ind.push(a,a+2,a+1,a+1,a+2,a+3);}
    }
    const road=new THREE.BufferGeometry();road.setAttribute('position',new THREE.Float32BufferAttribute(rp,3));road.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));road.setIndex(ind);road.computeVertexNormals();
    const roadMesh=new THREE.Mesh(road,mat('gravel'));roadMesh.name='estate-road';group.add(roadMesh);
    // A masonry deck bridges the tributary, with parapets parallel to the road.
    const bs=EstateLayout.route.nearest(-20,220),bf=EstateLayout.route.sample(bs.along),ang=Math.atan2(bf.tangent.x,bf.tangent.z);
    box('masonry',6,.8,22,-20,13.7,220,ang);
    for(const sign of [-1,1])box('masonry',.45,1.15,22,-20+Math.cos(ang)*sign*2.9,14.65,220-Math.sin(ang)*sign*2.9,ang);
    for(const dz of [-7,7])box('rock',4,8,1.8,-20+Math.sin(ang)*dz,10,220+Math.cos(ang)*dz,ang);
    // Terrace, then the lantern walk down to it: flagstone steps set between
    // castle-stone kerbs, with a planted retaining wall on the uphill bend.
    const T=EstateLayout.terrace,TW=T.wall;
    mesh(new THREE.CylinderGeometry(TW.inner+.02,TW.inner+.35,.6,72),'paving',T.x,T.y-.25,T.z);
    const F=EstateLayout.footpath,half=F.width/2,rise=.16,flights=Math.round((F.grade(0)-F.grade(F.length))/rise);
    const pathTufts=[],pathLanterns=[];
    // Rows of [x,y,z,u,v]; each row runs along the path, columns across it.
    function sheet(id,rows){
      const pos=[],uvs=[];
      for(let i=1;i<rows.length;i++)for(let j=1;j<rows[i].length;j++){
        const a=rows[i-1][j-1],b=rows[i-1][j],c=rows[i][j-1],d=rows[i][j];
        for(const v of [a,c,b,b,c,d]){pos.push(v[0],v[1],v[2]);uvs.push(v[3],v[4]);}
      }
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.computeVertexNormals();
      if(!batches.has(id))batches.set(id,[]);batches.get(id).push(g);
    }
    const across=(s,o,y)=>{const p=F.sample(s);return [p.x+p.tz*o,y,p.z-p.tx*o];};
    const spans=(from,to,step)=>{const out=[from];for(let s=from+step;s<to;s+=step)out.push(s);out.push(to);return out;};
    // Each tread sits where the smooth grade is half a riser above or below it,
    // so the walking grade never leaves the stone by more than 8cm.
    const breaks=[];
    for(let k=0;k<flights;k++){
      const target=F.grade(0)-(k+.5)*rise;let lo=F.level,hi=F.rim;
      for(let n=0;n<40;n++){const m=(lo+hi)/2;if(F.grade(m)>target)lo=m;else hi=m;}breaks.push((lo+hi)/2);
    }
    const start=F.nearest(gate.x+.6,gate.z).along,end=F.rim+.1,edge=half+.1;
    for(let k=0;k<=flights;k++){
      const from=k?breaks[k-1]:start,to=k<flights?breaks[k]:end,y=F.grade(0)-k*rise+.03;
      sheet('paving',spans(from,to,.5).map(s=>[-edge,edge].map(o=>[...across(s,o,y),o/2.5,s/2.5])));
      if(k<flights)sheet('masonry',[-edge,edge].map(o=>[y-rise,y].map(yy=>[...across(to,o,yy),o/1.5,yy/1.5])));
    }
    // Kerbs follow the smooth grade; on the uphill side one swells into a wall.
    const kerbFrom=F.nearest(gate.x+.66,gate.z).along,kerbTo=F.rim-.2,smooth=t=>{t=U.clamp(t,0,1);return t*t*(3-2*t);};
    const wallAt=s=>smooth((s-F.level-3)/2.5)*smooth((F.rim-1-s)/2.5),wallTop=(s,w)=>F.grade(s)+.18+.62*w;
    for(const side of [-1,1]){
      const wall=s=>side>0?wallAt(s):0;
      const rows=spans(kerbFrom,kerbTo,.4).map(s=>{
        const w=wall(s),g=F.grade(s),outer=half+.45+.3*w,top=wallTop(s,w)+.035*w*Math.sin(s*5.3)*Math.sin(s*2.1+side);
        return {s,g,w,inner:half*side,outer:outer*side,top};
      });
      // Top, path-facing and outer faces, wound so each faces outward.
      sheet('masonry',rows.map(r=>(side<0?[r.outer,r.inner]:[r.inner,r.outer]).map(o=>[...across(r.s,o,r.top),r.s/1.5,Math.abs(o)/1.5])));
      sheet('masonry',rows.map(r=>(side<0?[r.top,r.g-.15]:[r.g-.15,r.top]).map(y=>[...across(r.s,r.inner,y),r.s/1.5,y/1.5])));
      sheet('masonry',rows.map(r=>(side<0?[r.g-.45,r.top]:[r.top,r.g-.45]).map(y=>[...across(r.s,r.outer,y),r.s/1.5,y/1.5])));
      for(const [r,dir] of [[rows[0],-1],[rows[rows.length-1],1]]){
        const cols=dir>0?[r.g-.45,r.top]:[r.top,r.g-.45],ends=side<0?[r.outer,r.inner]:[r.inner,r.outer];
        sheet('masonry',ends.map(o=>cols.map(y=>[...across(r.s,o,y),o/1.5,y/1.5])));
      }
      // Heather crowns the wall; a softer fringe spills down the open side.
      for(const r of rows){
        if(r.w>.8&&rng()<.75)pathTufts.push([...across(r.s,(half+.2+.15*r.w)*side+rng.range(-.09,.09),r.top),true]);
        if(side<0&&r.s>F.level-2&&rng()<.8){const p=across(r.s,-(half+.8+rng()*1.3),0);p[1]=EstateLayout.heightAt(p[0],p[2]);pathTufts.push(p);}
      }
    }
    for(let s=F.level+1,i=0;s<F.rim-2;s+=6.5,i++){
      const p=i%2?across(s,half+.62,wallTop(s,wallAt(s))):across(s,-(half+.95),0);
      if(!(i%2))p[1]=EstateLayout.heightAt(p[0],p[2]);pathLanterns.push(p);
    }
    // The terrace: a stone border, an inner ring round the hearth tied to it
    // by radial bands, and on the uphill arc a curved seat wall with coping.
    for(const [a,b] of [[T.radius-.55,TW.inner+.02],[4.3,4.75]]){const g=new THREE.RingGeometry(a,b,96,1);g.rotateX(-Math.PI/2);mesh(g,'masonry',T.x,T.y+.062,T.z);}
    for(let i=0;i<8;i++){const a=i/8*Math.PI*2+Math.PI/8,r=(4.75+T.radius-.55)/2;box('masonry',.28,.02,T.radius-.55-4.75,T.x+Math.cos(a)*r,T.y+.06,T.z+Math.sin(a)*r,Math.PI/2-a);}
    const ring=(a,r,y,u,v)=>[T.x+Math.cos(a)*r,y,T.z+Math.sin(a)*r,u,v];
    function arc(id,from,to,rin,rout,y0,y1){
      const angles=spans(from,to,.02);
      sheet(id,angles.map(a=>[rin,rout].map(r=>ring(a,r,y1,a*r/1.5,r/1.5))));
      sheet(id,angles.map(a=>[y1,y0].map(y=>ring(a,rout,y,a*rout/1.5,y/1.5))));
      sheet(id,angles.map(a=>[y0,y1].map(y=>ring(a,rin,y,a*rin/1.5,y/1.5))));
      sheet(id,[rin,rout].map(r=>[y1,y0].map(y=>ring(from,r,y,r/1.5,y/1.5))));
      sheet(id,[rin,rout].map(r=>[y0,y1].map(y=>ring(to,r,y,r/1.5,y/1.5))));
    }
    const seat=T.y+TW.height;
    arc('masonry',TW.from,TW.to,TW.inner,TW.outer,T.y-.4,seat-.12);
    arc('paving',TW.from-.004,TW.to+.004,TW.inner-.08,TW.outer+.08,seat-.12,seat);
    for(const a of [TW.from-.05,TW.to+.05]){
      const r=(TW.inner+TW.outer)/2,x=T.x+Math.cos(a)*r,z=T.z+Math.sin(a)*r;
      box('masonry',1,1.5,1,x,T.y+.55,z,-a);box('paving',1.2,.14,1.2,x,T.y+1.37,z,-a);pathLanterns.push([x,T.y+1.44,z]);
    }
    for(const a of [.25,5.95]){pathLanterns.push([T.x+Math.cos(a)*11.75,T.y,T.z+Math.sin(a)*11.75]);}
    for(let a=TW.from+.03;a<TW.to-.03;a+=.035)if(rng()<.7){
      const r=TW.outer+.3+rng()*1.4,x=T.x+Math.cos(a)*r,z=T.z+Math.sin(a)*r;pathTufts.push([x,EstateLayout.heightAt(x,z),z]);
    }
    for(const x of [-16,18]){box('timber',3,.15,.6,x,22.55,4);for(const sx of [-1,1])box('iron',.14,.6,.5,x+sx*1.2,22.25,4);}
    function lantern(x,y,z){
      box('iron',.12,2,.12,x,y+1,z);box('iron',.5,.1,.5,x,y+2.4,z);
      box('lamp',.28,.42,.28,x,y+2.12,z);
      if(!low&&lights.length<(medium?3:5)){const l=new THREE.PointLight('#ffbd73',1.4,16,2);l.position.set(x,y+2.2,z);group.add(l);lights.push(l);}
    }
    for(const a of [[-4,22,42],[4,22,42],[-8,22,-19],[8,22,-19],...pathLanterns])lantern(...a);
    // The enclosed garden between the gallery and bedroom windows.
    // Gravel walks divide four beds around a stone sundial.
    {
      const room=plan.layout.byId;
      const z=plan.zOffset+(room('gallery').z1+room('bed0').z0)/2;
      const x=(room('gallery').x0+room('bed3').x1)/2;
      box('gravel',22,.14,9.65,x,22,z);
      for(const side of [-1,1]) {
        lantern(x+side*9.5,22.07,z);
        for(const end of [-1,1]) {
          const bx=x+side*5.7, bz=z+end*2.4;
          box('paving',8.4,.22,2.45,bx,22.15,bz);
          box('foliage',8.18,.45,2.26,bx,22.47,bz);
          for(let j=-7;j<=7;j++)pathTufts.push([bx+j*.52,22.68,bz+.32*Math.sin(j*5),true]);
          for(const dx of [-3.5,3.5])
            mesh(new THREE.SphereGeometry(.56,10,7),'foliage',bx+dx,22.84,bz);
        }
      }
      for(const [y,r,b,h] of [[.07,1,1.1,.22],[.29,.64,.77,.19],[.48,.29,.49,.22],
        [.7,.24,.29,1.03],[1.73,.52,.24,.23],[1.96,.56,.56,.12]])
        mesh(new THREE.CylinderGeometry(r,b,h,12),'masonry',x,22+y+h/2,z);
      mesh(new THREE.CylinderGeometry(.46,.46,.04,24),'iron',x,24.1,z);
      const dial=new THREE.Shape();
      dial.moveTo(-.32,0);dial.lineTo(.23,.47);dial.lineTo(.23,0);dial.closePath();
      mesh(new THREE.ExtrudeGeometry(dial,{depth:.04,bevelEnabled:false}),'iron',x,24.12,z,1);
    }
    // Basin-shaped terrain with authored flat areas and graded shoulders.
    // One graded surface: adaptive grid lines stay shared at detail boundaries.
    // Overlapping coarse and fine patches exposed cliffs at the road shoulders.
    const axis=(from,to,nearA,nearB,middleA,middleB)=>{
      const out=[from];let v=from;
      while(v<to){const step=v>=nearA&&v<nearB?(low?2.5:1.5):v>=middleA&&v<middleB?(low?7:4):32;
        v=Math.min(to,v+step,...[nearA,nearB,middleA,middleB].filter(x=>x>v));out.push(v);}
      return out;
    };
    const xs=axis(-800,800,-35,EstateLayout.landing.x+15,-280,420),zs=axis(-500,1200,-65,75,-100,650);
    const positions=[],uvs=[],colors=[],indices=[],c=new THREE.Color();
    // The hill stands ~.7m proud of the paving right behind the seat wall, and
    // one grid cell interpolates that rise back under the stone. Every vertex
    // within a cell of the wall is held below the paving, and the wall hides it.
    const reach=(low?2.5:1.5)*.8;
    for(let j=0;j<zs.length;j++)for(let i=0;i<xs.length;i++){
      const x=xs[i],z=zs[j],tr=Math.hypot(x-T.x,z-T.z),pad=tr<12.4+reach*EstateLayout.terraceWall(Math.atan2(z-T.z,x-T.x));
      const bed=F.nearest(x,z,2.45).distance<2.45||pad?.38:.08,h=EstateLayout.heightAt(x,z);
      // The playable wings reach beyond the arrival facade. Keep a level
      // building platform under them and ease back into the hillside.
      const level=U.lerp(22,h,U.smoothstep(4,h>22?36:15,plan.distance(x,z)));
      positions.push(x,(pad?Math.min(level,T.y):level)-bed,z);uvs.push(x/7,z/7);
      /* A lit summer glen: bright grass, with drifts of green bracken and
         golden gorse where two slow waves agree. */
      const heath=Math.sin(x*.031+z*.012)*Math.sin(z*.027-x*.009),gorse=Math.sin(x*.019-z*.024)*Math.cos(z*.015+x*.02);
      c.set(heath>.34?'#81c970':gorse>.38?'#e8d37b':'#a8ed87').multiplyScalar(1.35+.54*Math.sin(x*.041+z*.013)*Math.sin(z*.048));colors.push(c.r,c.g,c.b);
      if(i&&j){const n=j*xs.length+i;indices.push(n-xs.length-1,n-1,n-xs.length,n-xs.length,n-1,n);}
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
    const terrain=new THREE.Mesh(g,EstateMaterials.material('ground',{vertexColors:true}));terrain.name='estate-terrain';group.add(terrain);
    // Enclosed lake meshes, never a following ocean plane with exposed edges.
    const wind={value:0,dusk(sun){water.userData.dusk(sun);}}, water=Highlands.loch(wind);
    for(const l of EstateLayout.lakes){
      const shape=new THREE.Shape();for(let i=0;i<=96;i++){const a=i/96*Math.PI*2,rr=1+.025*Math.sin(a*7);const x=Math.cos(a)*l.rx*rr,z=Math.sin(a)*l.rz*rr;if(!i)shape.moveTo(x,z);else shape.lineTo(x,z);}
      const geo=new THREE.ShapeGeometry(shape,1);geo.rotateX(-Math.PI/2);
      const m=new THREE.Mesh(geo,water);m.position.set(l.x,l.y,l.z);group.add(m);
    }
    const streamShape=new THREE.Shape();for(let i=0;i<=64;i++){const a=i/64*Math.PI*2,x=Math.cos(a)*39,z=Math.sin(a)*(4.5+.4*Math.sin(a*5));if(!i)streamShape.moveTo(x,z);else streamShape.lineTo(x,z);}
    const stream=new THREE.Mesh(new THREE.ShapeGeometry(streamShape),water);stream.rotation.x=-Math.PI/2;stream.position.set(-20,8,220);group.add(stream);
    const ground=Highlands.groundSampler(xs,zs,g.attributes.position.array);
    const forest=[],dummy=new THREE.Object3D();
    const woods=[[329,75],[277,253],[340,192],[190,391],[169,-139],[-90,115],[-110,280],[125,355],[-150,430],[155,470],[-260,130],[310,450],[-380,320],[-120,-90],[110,-145]];
    for(let i=0;i<(low?1000:medium?2100:3600);i++){
      const center=woods[i%woods.length],a=rng()*Math.PI*2,rr=Math.sqrt(rng())*65;
      const x=center[0]+Math.cos(a)*rr,z=center[1]+Math.sin(a)*rr,r=EstateLayout.route.nearest(x,z);
      if(r.distance<8||EstateLayout.walkable(x,z)||F.nearest(x,z,6).distance<6||Math.abs(x)<40&&z<55||Math.hypot(x-48,z+8)<20||EstateLayout.lakes.some(l=>EstateLayout.basin(x,z,l)<1.14))continue;
      if(x<250&&Math.sin(x*.016)*Math.cos(z*.018)<-.1)continue;
      const y=ground(x,z),h=rng.range(7,17);
      if(y<1||Math.abs(ground(x+2,z)-ground(x-2,z))>2.4||Math.abs(ground(x,z+2)-ground(x,z-2))>2.4)continue;
      forest.push([x,y,z,h,true,Math.hypot(x,z)>95]);
    }
    const haze=Highlands.ridges(group,low);
    Highlands.gardens(group,U.makeRng(714),low,ground,forest,wind,g,xs,zs,plan);
    // Exposed schist outcrops and rough ridgelines interrupt the soft glen.
    const crags=[];
    for(let i=0;i<(low?35:90);i++){
      const x=rng.range(-280,380),z=rng.range(90,690);
      if(EstateLayout.route.nearest(x,z).distance<12||EstateLayout.lakes.some(l=>EstateLayout.basin(x,z,l)<1.18))continue;
      crags.push([x,EstateLayout.heightAt(x,z),z,rng.range(1.8,6)]);
    }
    const cg=EstateMaterials.uv(new THREE.IcosahedronGeometry(1,1),2),rocks=new THREE.InstancedMesh(cg,mat('rock'),crags.length);
    crags.forEach((p,i)=>{dummy.position.set(p[0],p[1]+p[3]*.2,p[2]);dummy.rotation.set(.1,rng()*6.28,.3);dummy.scale.set(p[3]*1.3,p[3]*.8,p[3]);dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix);});rocks.computeBoundingSphere();group.add(rocks);
    Highlands.meadow(group,ground,U.makeRng(712),low,pathTufts);
    for(const [id,parts]of batches){const merged=EstateMaterials.merge(parts);group.add(new THREE.Mesh(merged,mat(id)));parts.forEach(p=>p.dispose());}
    let night=!!opts.night;
    function setNight(on){night=!!on;lightHouse(night||opts.evening);lights.forEach(l=>l.intensity=night?2.2:opts.evening?1.4:.15);haze(night);
      water.color.set(night?'#405977':opts.evening?'#7f8fb4':'#9bcbdc');wind.dusk(opts.evening&&!night?Sky.SUN_DIR:null);}
    setNight(night);
    const local=p=>toLocal(V(p[0]-origin[0],p[1],p[2]-origin[2]));
    const anchors=Object.fromEntries(Object.entries(EstateLayout.anchors).map(([k,p])=>[k,local(p)]));
    const heightAt=(x,z)=>{const p=toWorld(x,z),L=EstateLayout.landing;return L.onDeck(p.x,p.z)?L.deck.y:EstateLayout.heightAt(p.x,p.z);};
    return {group,water,anchors,origin,landmark:anchors.castle.clone().add(V(0,27,0)),heightAt,setNight,
      walkable:(x,z)=>{const p=toWorld(x,z);return EstateLayout.walkable(p.x,p.z);},
      constrain(pos,prev){
        const bad=(q)=>!EstateLayout.walkable(q.x,q.z);
        // a step from somewhere already out of bounds is let through, or you would be stuck there
        if(bad(toWorld(pos.x,pos.z)) && !bad(toWorld(prev.x,prev.z))){pos.x=prev.x;pos.z=prev.z;}},
      road:{length:EstateLayout.route.length,sample(distance){const s=EstateLayout.route.sample(distance);s.position=local([s.position.x,s.position.y,s.position.z]);s.tangent=toLocal(V(s.tangent.x,s.tangent.y,s.tangent.z));s.normal=toLocal(V(s.normal.x,s.normal.y,s.normal.z));return s;}},
      colliders:[],
      setGates(open,dt){gates.forEach(g=>{g.rotation.y=U.damp(g.rotation.y,-g.userData.sign*(open?Math.PI/2:0),2,dt);});},
      setWind(){},update(dt,cam,t){wind.value=t||0;if(court)court.update(dt,wind.value);},
      dispose(){Engine.disposeObject(group);}
    };
  }
  /* Last light over the loch, for the landing: the sun is nearly on the far
     hills, out over the water and a little to one side, so faces have some
     gold on them and the boats go out into it. */
  const DUSK={id:'estate-dusk',starCount:260,zenith:'#1f2c5e',middle:'#7a6fae',horizon:'#ffb380',fog:'#c79aa0',glow:'#ff8d4a',sunDir:[-.34,.165,-.92],sunScale:1500,
    sunInner:'rgba(255,238,205,1)',sunOuter:'rgba(255,126,62,.50)',cloud:'#f0b3a8',cloudEmissive:'#b45a52',cloudIntensity:.42,
    peakRock:'#4d5478',peakGrass:'#3a5266',nearRock:'#474e6a',nearGrass:'#35505a'};
  function atmosphere(night=false){
    Sky.setPreset(night==='dusk'?DUSK:night?{id:'estate-night',starCount:1400,zenith:'#101f34',middle:'#263b51',horizon:'#586676',fog:'#4c5c6a',glow:'#54667f',sunDir:[-.4,.52,-.6],sunScale:750,
      sunInner:'rgba(217,234,245,.8)',sunOuter:'rgba(133,170,211,.12)',cloud:'#455769',cloudEmissive:'#233244',cloudIntensity:.12,
      peakRock:'#4c5a68',peakGrass:'#344852',nearRock:'#425361',nearGrass:'#344c4c'}:
      {id:'estate-golden',zenith:'#2d6297',middle:'#77b0d9',horizon:'#ffe0bc',fog:'#c1d5de',glow:'#ffda96',sunDir:[-.78,.44,.44],sunScale:1150,
      sunInner:'rgba(255,251,236,.95)',sunOuter:'rgba(255,238,196,.24)',cloud:'#ffffff',cloudEmissive:'#e4edf6',cloudIntensity:.42,
      peakRock:'#8f9ead',peakGrass:'#5f9c66',nearRock:'#86928f',nearGrass:'#5fa05c'});
  }
  function fog(time,weather){
    const range=Conditions.resolve({time}).time.fog;
    const mist=new THREE.Fog(Sky.PALETTE.fog,range.near*1.4,range.far*1.5);
    if(weather==='fog'){mist.near*=.25;mist.far*=.3;}
    else if(weather==='rain'||weather==='storm'){mist.near*=.6;mist.far*=.65;}
    return mist;
  }
  // The ceremony and the view through a window share this light rig.
  function light(scene,time,weather,seed) {
    const night=time==='night',dusk=time==='dusk';
    atmosphere(dusk?'dusk':night);
    scene.fog=fog(time,weather);
    scene.add(Conditions.lights({time}));
    const fill=new THREE.DirectionalLight(night ? '#c6d4ff' : dusk ? '#b9b4e6' : '#fff4e0',night ? .62 : dusk ? .55 : 1);
    fill.position.set(8,16,20);
    scene.add(fill);
    if(!night)scene.add(dusk?new THREE.HemisphereLight('#c3b3e0','#4c5a4c',.35):new THREE.HemisphereLight('#fff9e6','#8fc25e',.75));
    Sky.build(scene,U.makeRng(seed+17),{birds:!night});
  }
  return {build,atmosphere,fog,light};
})();
