/* The entrance front of Ardross. Coordinates are metres above the court,
   with the porch on the centre line of the playable approach. */
const EstateHouse = (() => {
  // Register the hall door with the back of the porch. The rooms sit
  // just above the terrace, one flight of steps above the forecourt.
  function interiorPlan(layout) {
    const zOffset=-31.4-layout.byId('hall').z1, floor=1.1;
    const b=layout.BOUNDS;
    function distance(x,z) {
      z-=zOffset;
      return Math.hypot(Math.max(b.x0-x,0,x-b.x1),Math.max(b.z0-z,0,z-b.z1));
    }
    return {layout,zOffset,floor,floorY:EstateLayout.anchors.welcome[1]+floor,distance};
  }

  function sandstone(plan) {
    const stone = EstateMaterials.material('masonry', {color: '#ffe5ce'});
    // Warm sandstone courses, retaining the mortar relief of the stone map.
    const surface = stone.onBeforeCompile;
    stone.onBeforeCompile = shader => {
      surface(shader);
      shader.uniforms.uStoneOrigin={value:plan?new THREE.Vector3(0,plan.floorY,plan.zOffset):new THREE.Vector3()};
      shader.vertexShader='uniform vec3 uStoneOrigin; varying vec3 vStone;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n vStone=position+uStoneOrigin;');
      shader.fragmentShader='varying vec3 vStone;\n'+shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
        #ifdef USE_MAP
          vec3 rock = texture2D(map, vMapUv).rgb;
          float sand = dot(rock, vec3(.4,.45,.15));
          diffuseColor.rgb *= vec3(1.48,1.13,.82) * (sand * .92 + .125);
        #endif
        float porch = (1.-smoothstep(3.3,4.3,abs(vStone.x))) *
          (1.-smoothstep(-30.,-24.,vStone.z)) * (1.-smoothstep(27.,30.,vStone.y));
        float eaves = smoothstep(39.,41.6,vStone.y)*(1.-smoothstep(41.65,42.,vStone.y));
        float ground = 1.-smoothstep(22.,24.7,vStone.y);
        diffuseColor.rgb *= 1.-.55*porch-.27*eaves-.19*ground;`);
    };
    return stone;
  }

  function build(group, low, interior) {
    const parts = new Map();
    const materials = {
      stone: sandstone(), trim: new THREE.MeshStandardMaterial({color:'#d6ba96',roughness:.86}),
      shade: new THREE.MeshStandardMaterial({color:'#916d52'}),
      sash: new THREE.MeshStandardMaterial({color:'#ede2c8'}),
      slate: EstateMaterials.material('slate'), timber: EstateMaterials.material('timber',{color:'#976648'}),
      iron: EstateMaterials.material('iron'),
      glass: new THREE.MeshBasicMaterial(), dark: new THREE.MeshBasicMaterial(),
      brass: new THREE.MeshStandardMaterial({color:'#bb8e44',roughness:.4,metalness:.32}),
    };
    const pi = Math.PI;
    function add(id, g, x, y, z, yaw=0) {
      g.rotateY(yaw).translate(x,22+y,z);
      EstateMaterials.uv(g,id==='stone'?2.25:2);
      if(!parts.has(id)) parts.set(id,[]);
      parts.get(id).push(g);
    }
    function box(id,w,h,d,x,y,z,yaw=0) {
      add(id,new THREE.BoxGeometry(w,h,d),x,y,z,yaw);
    }
    function drum(id,x,z,y,rt,rb,h,n=16) {
      add(id,new THREE.CylinderGeometry(rt,rb,h,n),x,y+h/2,z);
    }
    function panel(x,y,z,yaw=0) {
      const cos=Math.cos(yaw),sin=Math.sin(yaw);
      return (id,w,h,d,u,v,t) => box(id,w,h,d,x+u*cos+t*sin,y+v,z-u*sin+t*cos,yaw);
    }
    function windowAt(x,y,z,yaw=0,w=1.06,h=2.05,pair=false) {
      const face=panel(x,y,z,yaw), cols=pair?2:1, width=w*cols;
      face('shade',width+.34,h+.32,.14,0,0,.05);
      face('iron',width+.09,h+.08,.08,0,0,.13);
      face('trim',width+.56,.16,.44,0,-h/2-.12,.17);
      face('trim',width+.42,.19,.31,0,h/2+.11,.12);
      for(let k=0;k<cols;k++) {
        const u=(k-(cols-1)/2)*w;
        face(Math.sin(x*71+y*47+z*6+k)>-.38?'glass':'dark',w-.12,h-.1,.04,u,0,.186);
        for(const v of low?[0]:[-.25,0,.25]) face('sash',w-.08,v===0?.062:.027,.04,u,h*v,.22);
        face('sash',.035,h,.04,u,0,.22);
      }
      for(let k=0;k<=cols;k++) face(k===1&&pair?'trim':'sash',.094,h+.03,.12,k*w-width/2,0,.208);
    }
    function gable(x,z,w,d,y,h,yaw=0) {
      const s=new THREE.Shape();
      s.moveTo(-w/2,0);s.lineTo(0,h);s.lineTo(w/2,0);s.closePath();
      const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}).translate(0,0,-d/2);
      add('slate',g,x,y,z,yaw);
      for(const sign of [-1,1]) {
        const end=panel(x+Math.sin(yaw)*d/2*sign,y,z+Math.cos(yaw)*d/2*sign,yaw);
        const count=Math.ceil(h/.52);
        for(let i=0;i<count;i++) {
          const span=w*(1-i/count);
          end('stone',span,h/count+.02,.38,0,(i+.5)*h/count,0);
          end('trim',span+.12,.09,.47,0,(i+1)*h/count,0);
        }
      }
    }
    function wing(x,z,w,d,h,rise,cross=false,base=-3) {
      box('stone',w,h-base,d,x,(h+base)/2,z);
      for(const [y,t,e,id] of [[.52,1.14,.24,'shade'],[1.13,.14,.36,'trim'],[h-.31,.14,.14,'shade'],[h-.12,.22,.4,'trim']])
        if(y>base)box(id,w+e,t,d+e,x,y,z);
      gable(x,z,(cross?w:d)+.45,(cross?d:w)+.25,h,rise,cross?0:pi/2);
    }
    function stack(x,z,top) {
      box('stone',1.42,4.1,.82,x,top-2.05,z);
      for(const dy of [-.5,-.09])box('trim',1.68,.18,1.05,x,top+dy,z);
      for(const dx of [-.45,0,.45])drum('shade',x+dx,z,top,.145,.195,.49,8);
    }
    function turret(x,z,base,eaves,r) {
      if(base>0) {
        drum('shade',x,z,base-1.4*r,.86*r,.16*r,1.42*r);
        for(let j=0;j<4;j++)drum(j%2?'stone':'trim',x,z,base+(.24*j-.82)*r,r*(.8+.09*j),r*(.74+.09*j),.25*r);
      }
      drum('stone',x,z,base,r,r,eaves-base);
      for(const y of [base+.35,eaves-.42,eaves-.15])drum('trim',x,z,y,1.09*r,1.06*r,.14);
      for(const a of [0,pi/2,-pi/2,pi]) {
        const face=panel(x,eaves-1.36,z,a);
        face('shade',.32,1.16,.08,0,0,r);
        face('dark',.16,.95,.05,0,0,r+.05);
      }
      drum('slate',x,z,eaves,r*.87,r*1.17,r*.58);
      drum('slate',x,z,eaves+r*.57,.04,r*.88,r*2.15);
      drum('iron',x,z,eaves+r*2.68,.025,.065,.55,8);
      add('brass',new THREE.SphereGeometry(.104,8,6),x,eaves+r*2.68+.25,z);
    }

    // From a window the lower storey is the actual room, complete with
    // openings. Continue its walls above the ceiling and use the same
    // sashes, crow steps, chimney stacks and bartizans as the arrival.
    function upperRooms() {
      const {layout, floor, zOffset} = interior;
      const room = layout.byId;
      function range(first,h,rise,cross=false,last=first) {
        const a=room(first), b=room(last);
        const x=(a.x0+b.x1)/2, z=(a.z0+b.z1)/2+zOffset;
        const bedrooms=first==='bed0';
        const w=b.x1-a.x0+.5, d=b.z1-a.z0+.5;
        const base=floor+Math.max(a.h,b.h,bedrooms?room('corridor').h:0);
        wing(x,z,w,d,h,rise,cross,base);
        for(const r of [a,b]) {
          const bottom=floor+r.h;
          if(bottom<base) {
            box('stone',bedrooms?w:r.x1-r.x0+.5,base-bottom,r.z1-r.z0+.5,
              bedrooms?x:(r.x0+r.x1)/2,(base+bottom)/2,(r.z0+r.z1)/2+zOffset);
          }
        }
        // Omit sashes where this face backs onto a taller room.
        function windows(side,across,span,depth,spacing) {
          const count=Math.floor(span/spacing);
          for(let i=0;i<count;i++) {
            const along=span*((i+.5)/count-.5), out=side*depth/2;
            const wx=x+(across?along:out), wz=z+(across?out:along);
            const neighbour=layout.roomAt(wx,wz-zOffset);
            if(neighbour && neighbour.h+floor>base)continue;
            const yaw=across?(side<0?pi:0):side*pi/2;
            windowAt(wx,(base+h)/2,wz,yaw,.86,1.94,across);
          }
        }
        if(h-base>3)for(const side of [-1,1]) {
          windows(side,true,w,d,3.6);
          windows(side,false,d,w,4);
        }
        if(w>7)stack(x+(cross?0:w*.29),z+(cross?d*.29:0),h+rise+.95);
      }
      range('great',12.6,4.6,true);
      range('hall',13.8,4.4);
      range('library',10.1,3.6);
      range('whisky',10,3.7,true);
      range('kitchen',9.6,4,true);
      range('scullery',6.7,3);
      range('billiard',10.4,4.3,false,'drawing');
      range('gallery',10.3,3.1);
      range('study',9.4,3.4,true);
      range('gun',8.9,3.2,true);
      range('bed0',10.3,4.3,false,'bed7');
      // Passage roofs stop at the wall lines of the taller rooms.
      for(const id of ['west-passage','west-link','east-link','north-passage','stair']) {
        const r=room(id), ns=r.open.includes('n');
        box('slate',r.x1-r.x0+(ns ? .68 : 0),.22,r.z1-r.z0+(ns ? 0 : .68),
          (r.x0+r.x1)/2,floor+r.h+.36,(r.z0+r.z1)/2+zOffset);
      }
      const bed=room('bed0'), gallery=room('gallery'), great=room('great');
      // A string course marks the ceiling line visible from the opposite wing.
      for(const [a,b,side] of [[bed,room('bed3'),-1],[gallery,gallery,1]]) {
        const end=side>0?room('gun').x0:b.x1;
        for(const [dy,h,d,id] of [[0,.19,.38,'trim'],[-.17,.13,.22,'shade']])
          box(id,end-a.x0,h,d,(end+a.x0)/2,floor+a.h+dy,(side>0?a.z1:a.z0)+zOffset+side*.27);
      }
      for(const x of [bed.x0,room('bed3').x1])turret(x,bed.z0+zOffset,6.35,11.6,.98);
      for(const x of [gallery.x0,gallery.x1])turret(x,gallery.z1+zOffset,7.65,11.5,1.04);
      for(const z of [great.z0,great.z1])turret(great.x0,z+zOffset,10.55,14.35,.97);
      turret(room('whisky').x1,room('whisky').z1+zOffset,7.9,11,.88);
      // The base of the clock tower straddles the end of the corridor.
      // Keep the glass roof of the neighbouring conservatory clear.
      box('stone',5.6,2.2,7.4,27,6.4,-36.5);
      for(const x of [25.1,29.3])for(const z of [-38.8,-33.3])
        box('stone',.9,5.5,1.45,x,2.7,z);
    }

    if(interior)upperRooms();
    else {
      // West range, stair tower and the long lower range beyond the bay.
      wing(-3,-42,24,13,12.6,4.6);
      wing(19.6,-43,21.5,13,10.3,4.3);
      for(const x of [-12,-7.8,6.3,11.8,23.7]) {
        const west=x<9;
        for(const y of west?[2.6,6.4,10.2]:[2.7,7.2])
          windowAt(x,y,west?-35.5:-36.5,0,.9,2.28,true);
      }
      for(const sign of [-1,1])for(const z of [-39,-44.8])
        for(const y of [2.6,6.4,10.2])windowAt(sign<0?-15:30.35,y,z,sign*pi/2,1,2,true);
      turret(-14.86,-35.75,2.7,14.35,.97);
      turret(8.76,-35.54,-.4,11.28,1.53);
      turret(8.76,-35.54,11.54,14.75,.99);
      for(const args of [[-13,-42,18.2],[-6,-42,17.9],[6,-42,18],[13,-43,16.1],[22,-43,15.6]])stack(...args);

      // A pair of return wings frame a service court at the back.
      for(const x of [-9.8,21.2]) {
        wing(x,-55,10,14,9,4,true);
        for(const y of [2.5,6.4]) {
          for(const dx of [-2,2])windowAt(x+dx,y,-62,pi,1,2,true);
          for(const side of [-1,1])for(const z of [-51.5,-55,-58.5])windowAt(x+side*5,y,z,side*pi/2);
        }
        stack(x,-58,14);
      }
      for(const x of [-2,2,6,10,14])for(const y of [2.5,6.4])windowAt(x,y,x<9?-48.5:-49.5,pi,1,2,true);

      // Two-storey canted bay beneath a crow-stepped gable.
      wing(17.75,-36.45,8.4,5.7,11.54,4.5,true);
      for(const x of [13.68,21.82])turret(x,-33.85,4.12,10.53,.79);
      const bx=17.75,bz=-33.71;
      for(const [y,h,r,id] of [[0,9.38,3.4,'stone'],[1,.18,3.57,'trim'],[4.39,.3,3.64,'trim'],[5.24,.2,3.56,'trim'],[9.25,.29,3.65,'trim']])
        drum(id,bx,bz,y,r,r,h,10);
      drum('slate',bx,bz,9.54,1.08,3.79,1.95,10);
      for(const a of [-.4,-.2,0,.2,.4].map(k=>k*pi)){
        const x=bx+3.26*Math.sin(a),z=bz+3.26*Math.cos(a);
        for(const y of [2.8,7.3])windowAt(x,y,z,a,.93,y>5?3.23:2.62,true);
      }
    }
    // The central stair tower rises over the entrance hall.
    wing(0,-36,8.1,9.2,21.4,4.45,false,interior?13:-3);
    for(const sign of [-1,1])for(const y of [10.1,14.1,18.1])
      if(!interior||y>13)windowAt(sign*4.05,y,-33.35,sign*pi/2,.9,1.95);
    box('stone',2.16,1.98,2.44,0,22.3,-32.43);
    gable(0,-32.43,2.18,2.52,23.29,.95);
    for(const y of [10.1,14.1,18.1,22.3])if(!interior||y>13)windowAt(0,y,y>21?-31.20:-31.4,0,1.12,2.18);
    box('trim',8.8,.26,9.85,0,19.92,-36);
    box('shade',8.5,.19,9.65,0,19.64,-36);
    for(let i=-8;i<=8;i++)box('trim',.22,.39,.39,i*.46,19.49,-31.31);
    for(const x of [-3.85,3.85])for(const z of [-31.56,-40.5])turret(x,z,19.76,23.11,1.2);

    // Clock tower with the upper storey corbelled out over its shaft.
    wing(28,-36.5,5.6,7.4,14.55,3.25,true,interior?7.35:-3);
    box('stone',6.08,4.12,7.86,28,12.45,-36.5);
    box('trim',6.3,.27,8.08,28,10.46,-36.5);
    if(!interior)for(const y of [2.74,6.8])windowAt(28,y,-32.8);
    windowAt(28,15.26,-32.45,0,.77,1.1);
    const disc=(id,r,z)=>add(id,new THREE.CylinderGeometry(r,r,.1,32).rotateX(pi/2),28,12.48,z);
    disc('trim',1.19,-32.52);disc('iron',1.02,-32.44);
    for(let k=0;k<12;k++){
      const a=k*pi/6;
      add('brass',new THREE.BoxGeometry(.065,.19,.06).translate(0,.82,0).rotateZ(a),28,12.48,-32.36);
    }
    for(const [len,a] of [[.52,.97],[.73,-1.1]])
      add('sash',new THREE.BoxGeometry(.07,len,.06).translate(0,len/2,0).rotateZ(a),28,12.48,-32.32);

    // Open porte-cochère. The spandrels follow the intrados all the way
    // to the piers, leaving a clear arch in front and on both returns.
    function arch(x,z,yaw,half,r) {
      const s=new THREE.Shape();
      s.moveTo(-half,0);s.lineTo(-r,0);s.absarc(0,0,r,pi,0,true);
      s.lineTo(half,0);s.lineTo(half,3.62);s.lineTo(-half,3.62);s.closePath();
      add('stone',new THREE.ExtrudeGeometry(s,{depth:.82,bevelEnabled:false}).translate(0,0,-.41),x,3.3,z,yaw);
      const face=panel(x,3.3,z,yaw);
      for(let j=0;j<17;j++) {
        const a=j*pi/17,b=a+pi/17-.008,outer=r+(j===8?.58:.38);
        const key=new THREE.Shape();
        key.absarc(0,0,r,a,b,false);key.absarc(0,0,outer,b,a,true);key.closePath();
        add('trim',new THREE.ExtrudeGeometry(key,{depth:.18,bevelEnabled:false,curveSegments:3}).translate(0,0,.37),x,3.3,z,yaw);
      }
      face('shade',2*half,.16,.99,0,3.46,0);
      face('trim',2*half+.24,.21,1.21,0,3.65,0);
    }
    arch(0,-24.16,0,4.04,2.82);
    for(const side of [-1,1]){
      arch(side*3.63,-27.78,side*pi/2,interior?3.2:3.57,2.45);
      for(const z of [-24.35,interior?-30.35:-30.96]){
        const x=side*3.47;
        box('stone',1.3,3.32,1.38,x,1.65,z);
        for(const y of [.28,.67,3.18])box('trim',1.49,.24,1.52,x,y,z);
        drum('stone',x,z,6.94,.47,.51,.9);
        drum('trim',x,z,7.84,.62,.55,.15);
        drum('slate',x,z,7.99,.09,.62,.75);
        drum('brass',x,z,8.74,.07,.07,.35);
      }
      if(interior)continue;
      box('timber',2.02,4.45,.22,side*1.03,2.23,-31.28);
      for(const y of [.67,2.18,3.76])box('iron',1.86,.1,.06,side*1.03,y,-31.14);
      add('brass',new THREE.TorusGeometry(.16,.04,6,16),side*.33,1.42,-31.05);
      for(const y of [1.47,3.05])windowAt(side*3.08,y,-31.4,0,.55,1.16);
    }
    if(!interior) {
      // A carved doorcase and a fanlight recessed in the vaulted porch.
      for(const side of [-1,1]){
        box('shade',.35,4.57,.42,side*2.23,2.28,-31.27);
        for(const y of [1.17,3.26])box('shade',1.57,1.61,.06,side*1.02,y,-31.12);
        for(const y of [1.17,3.26])box('timber',1.43,1.47,.07,side*1.02,y,-31.1);
      }
      add('dark',new THREE.CircleGeometry(2.06,32,0,pi),0,4.43,-31.35);
      add('trim',new THREE.TorusGeometry(2.23,.175,8,28,pi),0,4.43,-31.25);
      for(let j=0;j<=10;j++)add('brass',new THREE.BoxGeometry(2.09,.046,.035)
        .translate(1.045,0,0).rotateZ(pi*j/10),0,4.44,-31.21);
    }
    box('slate',7.58,.3,7.27,0,6.71,-27.85);
    for(let k=-7;k<=7;k++)box('trim',.19,.28,.38,k*.43,6.58,-23.68);
    box('stone',8.35,.18,8.62,0,-.015,-27.34);
    // Broad terrace steps and a pierced parapet either side of the drive.
    for(const [left,right] of [[-16,-4.19],[4.19,29.92]]) {
      const center=(left+right)/2, span=right-left;
      for(let i=0;i<6;i++)box('trim',span,.18,.59,center,.06+i*.165,-23.42-i*.56);
      box('stone',span,1.08,9,center,.45,-31.02);
      for(const y of [1.12,2.03])box('trim',span,.18,.54,center,y,-26.7);
      const bays=Math.floor(span/.91);
      for(let i=0;i<bays;i++) {
        const x=left+(i+.5)*span/bays;
        if(i%5===0)box('stone',.6,1.02,.57,x,1.56,-26.7);
        else for(const angle of [-.88,.88])add('trim',new THREE.BoxGeometry(.12,1.16,.21).rotateZ(angle),x,1.56,-26.7);
      }
    }
    for(const [id,list] of parts){
      const mesh=new THREE.Mesh(EstateMaterials.merge(list),materials[id]);
      mesh.name='ardross-'+id;group.add(mesh);
      list.forEach(g=>g.dispose());
    }
    return night=>{
      materials.glass.color.set(night?'#ffc27a':'#486073');
      materials.dark.color.set(night?'#392c29':'#293443');
    };
  }
  return {build,interiorPlan,sandstone};
})();
