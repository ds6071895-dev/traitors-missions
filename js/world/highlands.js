/* Fixed ridgelines around the glen, moving cloud banks and wind on the lochs. */
const Highlands = (() => {
  const noise = `
    float hash21(vec2 p) {
      vec3 q = fract(p.xyx * vec3(.1031,.1030,.0973));
      q += dot(q, q.yzx + 33.33);
      return fract((q.x + q.y)*q.z);
    }
    float field(vec2 p) {
      vec2 i=floor(p), f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),
                 mix(hash21(i+vec2(0,1)),hash21(i+vec2(1)),f.x),f.y);
    }
  `;
  const clouds = `
    if (h > .01) {
      vec2 p=d.xz / (.14+h) * vec2(1.7,2.5);
      p.x+=uTime*.014;
      mat2 rot=mat2(1.73,1.11,-1.11,1.73);
      float billows=field(p)*.5 + field(rot*p)*.26;
      p=rot*rot*p;
      billows+=field(p)*.14 + field(rot*p)*.07 + field(rot*rot*p)*.035;
      vec3 light=mix(uHorizon,vec3(1.,.92,.81),.42+sun*.45);
      vec3 bank=mix(uMiddle*.64,light,smoothstep(.38,.76,billows));
      col=mix(col,bank*uCloudLight,smoothstep(.43,.62,billows)*smoothstep(.05,.22,h)*.91);
    }`;

  // Each ring is a continuous folded slope with a different skyline.
  // Sample in the horizontal plane so the last column meets the first.
  function ridges(group, low) {
    const layers=[];
    for (let layer=0;layer<3;layer++) {
      const cols=low?192:448,rows=low?10:22, radius=[900,1340,1850][layer];
      const positions=[], colours=[], indices=[];
      const grass=new THREE.Color('#557340'), rock=new THREE.Color('#596560');
      const snow=new THREE.Color('#fff8ea'), haze=new THREE.Color('#bbd1e2');
      const c=new THREE.Color(), offset=19*layer;
      for(let i=0;i<=cols;i++){
        const a=i/cols*Math.PI*2,x=Math.cos(a),z=Math.sin(a);
        const profile=(scale,seed)=>U.fbm1(x*scale+z*scale*.63+offset,5,seed);
        const peak=.54+.41*profile(3,31)+.31*profile(6,7)+.12*profile(19,42);
        const top=radius*(.013+layer*.064+peak*.156);
        const spur=.13*profile(13,94)+.15*profile(7,4);
        const base=radius*(.52+.04*Math.sin(a*5));
        for(let j=0;j<=rows;j++){
          const t=j/rows;
          const r=U.lerp(base,radius,t)+radius*(spur*Math.sin(t*2.52)+.021*Math.sin(29*a+t*5));
          const scree=U.fbm1(x*76+z*42+t*5+offset,3,11);
          const h=U.lerp(-28,top,Math.pow(t,1.26))+scree*top*.135;
          positions.push(r*x,h,r*z);
          c.copy(grass).lerp(rock,U.smoothstep(.28,.88,t+spur+scree*.18));
          const cap=U.smoothstep(.235,.294,h/radius+scree*.06+spur*.12);
          c.lerp(snow,cap).multiplyScalar(.94+scree*.28);
          c.lerp(haze,.09+layer*.245+.34*(1-t)*(1-t));
          colours.push(c.r,c.g,c.b);
          if(i&&j){
            const d=i*(rows+1)+j,b=d-rows-1;
            indices.push(b-1,d-1,b,b,d-1,d);
          }
        }
      }
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      g.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
      g.setIndex(indices);g.computeVertexNormals();
      const m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
      m.onBeforeCompile=s=>{
        s.vertexShader='varying vec3 vSlope;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vSlope = position;');
        s.fragmentShader='varying vec3 vSlope;\n'+noise+s.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec2 uvHill=vSlope.xz*.032+vSlope.y*vec2(.009,-.012);
          float detail=field(uvHill)*.6+field(uvHill*3.)*.28+field(uvHill*9.)*.12;
          diffuseColor.rgb*=.68+.67*detail;
        `);
      };
      const ridge=new THREE.Mesh(g,m);ridge.name='glen-ridge-'+layer;
      group.add(ridge);layers.push(m);
    }
    return night=>layers.forEach(m=>m.color.set(night?'#889fc5':'#ffffff'));
  }

  function loch(time) {
    const material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
    /* At last light the whole west is in the water: a warm sheen low down,
       and a broken road of it under the sun. Nothing at any other hour. */
    const sun={value:new THREE.Vector3(0,0,-1)},warm={value:0};
    material.userData.dusk=d=>{warm.value=d?1:0;if(d)sun.value.set(d.x,0,d.z).normalize();};
    material.onBeforeCompile=s=>{
      s.uniforms.uTime=time;s.uniforms.uSun=sun;s.uniforms.uWarm=warm;
      s.vertexShader='varying vec3 vLake;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n vLake=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader='uniform float uTime,uWarm; uniform vec3 uSun; varying vec3 vLake;\n'+noise+s.fragmentShader.replace('#include <color_fragment>',`
        vec3 eye=normalize(cameraPosition-vLake);
        vec2 p=vLake.xz;
        float wave=field(p*vec2(.61,1.86)+uTime*.32)*.6+
                   field(p*vec2(.19,.74)-uTime*.22)*.4;
        float rough=(wave-.5)*.12;
        float horizon=eye.y+rough+.027*field(eye.xz*48.);
        float shore=.06+.062*field(eye.xz*8.)+.04*field(eye.xz*27.);
        float reflected=smoothstep(shore-.055,shore+.04,horizon);
        float ripple=smoothstep(.66,.94,wave);
        vec3 tint=mix(vec3(.26,.47,.55),vec3(.78,.99,1.08),reflected);
        tint=mix(tint,vec3(.08,.31,.36),smoothstep(.21,.56,horizon));
        diffuseColor.rgb *= tint + .29*(wave-.5) + ripple*.22;
        if(uWarm>0.){
          vec2 away=normalize(-eye.xz);
          float low=1.-smoothstep(.02,.34,eye.y), toward=max(dot(away,uSun.xz),0.);
          vec3 west=mix(vec3(.42,.27,.36),vec3(1.,.56,.32),pow(toward,3.));
          diffuseColor.rgb=mix(diffuseColor.rgb,west,uWarm*low*(.52+.30*wave));
          float road=pow(toward,60.)*(.35+1.3*smoothstep(.42,.80,wave));
          diffuseColor.rgb+=uWarm*vec3(1.,.55,.26)*road*(.30+.70*low);
        }
      `);
    };
    return material;
  }

  // Match the two triangles used by the adaptive terrain grid, including
  // the excavation beneath the path. The analytic height can differ by metres.
  function groundSampler(xs,zs,positions) {
    function interval(axis,value) {
      let a=0,b=axis.length-1;
      while(b-a>1) {
        const m=(a+b)>>1;
        if(axis[m]<=value)a=m;else b=m;
      }
      return a;
    }
    return (x,z)=>{
      const i=interval(xs,x),j=interval(zs,z);
      const u=(x-xs[i])/(xs[i+1]-xs[i]),v=(z-zs[j])/(zs[j+1]-zs[j]);
      const a=j*xs.length+i, b=a+xs.length;
      const y=k=>positions[3*k+1];
      return u+v<=1 ? y(a)*(1-u-v)+y(a+1)*u+y(b)*v
                    : y(b+1)*(u+v-1)+y(b)*(1-u)+y(a+1)*(1-v);
    };
  }

  // Trunks and forked limbs carry clusters of overlapping leaf sprays.
  // Far conifers use the same silhouette at a lower branch count.
  function trees(group,trees,low,time,tint) {
    const branches=[], sprays=[], pines=[], distant=[];
    const rng=U.makeRng(308);
    const v=(x,y,z)=>new THREE.Vector3(x,y,z);
    const up=v(0,1,0),o=new THREE.Object3D();
    const branch=(start,end,width)=>{
      const dir=end.clone().sub(start);
      o.position.copy(start).lerp(end,.5);
      o.scale.set(width,dir.length()+width*.32,width);
      o.quaternion.setFromUnitVectors(up,dir.normalize());
      o.updateMatrix();branches.push(o.matrix.clone());
    };
    const spray=(list,x,y,z,w,h,yaw,tilt,colour)=>{
      o.position.set(x,y,z);o.rotation.set(tilt,yaw,0,'YXZ');o.scale.set(w,h,w);
      o.updateMatrix();list.push([o.matrix.clone(),colour]);
    };
    for(const [x,y,z,h,pine,far] of trees) {
      const yaw=rng()*Math.PI*2;
      const shade=new THREE.Color(rng.pick(pine?['#96b8a9','#abc5b6','#9caf97']:['#bed795','#ccdb7c','#e0d890']));
      if(far) {
        const w=h*rng.range(.43,.72);
        for(let k=0;k<2;k++)spray(distant,x,y+h*.5,z,w,h,yaw+k*Math.PI/2,0,shade);
        continue;
      }
      const lean=rng.range(-.035,.035)*h*(pine?.2:1), trunk=pine?.83:.67;
      const point=t=>v(x+lean*t,y+t*h,z);
      branch(v(x,y-.08,z),point(trunk),h*(pine?.019:.027));
      if(pine) {
        // Swept boughs arranged in a spiral. A narrow central spire fills
        // the gaps between boughs and breaks up the outline at the tip.
        for(let k=0;k<3;k++)spray(distant,x,y+h*.5,z,h*.52,h,yaw+k*Math.PI/3,0,shade);
        const n=low?14:29;
        for(let k=0;k<n;k++){
          const t=k/n,a=yaw+k*2.4,r=h*(1-t*.84)*rng.range(.11,.157);
          const root=point(.29+.61*t),dir=v(Math.cos(a),0,Math.sin(a));
          const end=root.clone().addScaledVector(dir,r); end.y-=r*.15;
          if(!low&&k%2===0)branch(root,end,h*.0055);
          spray(pines,end.x,end.y,end.z,r*1.88,r*2.26,-a,rng.range(-.7,.7),shade);
        }
      } else {
        const n=low?8:13;
        for(let k=0;k<n;k++) {
          const a=yaw+2.4*k,t=k/n,r=h*(.26-.22*t*t)*rng.range(.65,1.1);
          const x1=x+Math.cos(a)*r,z1=z+Math.sin(a)*r,y1=y+h*(.52+t*.38+rng.range(-.04,.04));
          const joint=v(U.lerp(x,x1,.58),y1-h*.127,U.lerp(z,z1,.58));
          branch(point(.25+t*.34),joint,h*.009);
          branch(joint,v(x1,y1,z1),h*.0056);
          const size=h*rng.range(.34,.52),colour=shade.clone().multiplyScalar(.64+.54*t);
          for(let j=0;j<(low?2:3);j++)
            spray(sprays,x1,y1,z1,size,size*.88,a+j*Math.PI/3,rng.range(-.58,.58),colour);
        }
      }
    }
    if(branches.length) {
      const wood=new THREE.CylinderGeometry(.43,1,1,low?5:7);
      const bark=new THREE.MeshLambertMaterial({map:CastleSurfaces.bark(),color:tint||'#91765c'});
      const mesh=new THREE.InstancedMesh(wood,bark,branches.length);
      mesh.name='tree-limbs';
      branches.forEach((m,i)=>mesh.setMatrixAt(i,m));
      mesh.computeBoundingSphere();group.add(mesh);
    }
    for(const [list,kind] of [[sprays,'canopy'],[pines,'pine'],[distant,'fir']]) {
      if(!list.length)continue;
      const mat=new THREE.MeshLambertMaterial({map:CastleSurfaces.plant(kind),color:tint||'#ffffff',
        alphaTest:kind==='canopy'?.3:.24,side:THREE.DoubleSide});
      if(time)mat.onBeforeCompile=s=>{
        s.uniforms.glenTime=time;
        s.vertexShader='uniform float glenTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          transformed.x+=.011*sin(glenTime*1.35+instanceMatrix[3].x*.31+instanceMatrix[3].z*.2)*(position.y+.5);
        `);
      };
      const mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(),mat,list.length);
      mesh.name='tree-'+kind;
      list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c);});
      mesh.computeBoundingSphere();group.add(mesh);
    }
  }

  function gardens(group,rng,low,ground,forest,wind,terrain,xs,zs,interior) {
    const plant=(x,z,h,pine)=>{
      const y=ground(x,z),r=h*.29;
      // Leave a visible trunk on the uphill side of each tree.
      for(let j=0;j<8;j++) {
        const a=j*Math.PI/4;
        if(ground(x+r*Math.cos(a),z+r*Math.sin(a))>y+.15*h)return;
      }
      forest.push([x,y,z,h,pine,false]);
    };
    for(const side of [-1,1]){
      for(let k=0;k<10;k++){
        const z=-21+k*6.65;
        if(side===1 && Math.abs(z-11)<6)continue;
        plant(side*(26+rng()*3),z,rng.range(11,19),k%3!==1);
      }
      for(let k=0;k<(low?68:104);k++){
        const x=side*rng.range(35,113),z=rng.range(-104,85);
        if(Math.hypot(x-48,z+8)<23||EstateLayout.footpath.nearest(x,z,8).distance<8||
           EstateLayout.lakes.some(l=>EstateLayout.basin(x,z,l)<1.08)||
           (side>0&&z>-8&&Math.abs(x-z-56)<32))continue;
        plant(x,z,rng.range(7,18),rng()<.43);
      }
    }
    // Keep both distant woodland and garden trees out of the extended
    // wings. Filter after placement to leave the other trees in place.
    if(interior)for(let i=forest.length-1;i>=0;i--) {
      const [x,,z,h]=forest[i];
      if(interior.distance(x,z)<h*.36)forest.splice(i,1);
    }
    // Bake soft patches of shade directly into the terrain underneath
    // the tree crowns. Ground geometry stays continuous on steep banks.
    const colour=terrain.attributes.color;
    for(const [x,y,z,h] of forest) {
      const r=h*.45;
      for(let j=0;j<zs.length;j++){
        if(Math.abs(zs[j]-z)>r)continue;
        for(let i=0;i<xs.length;i++){
          if(Math.abs(xs[i]-x)>r)continue;
          const t=U.smoothstep(0,r,Math.hypot(xs[i]-x,zs[j]-z));
          const index=j*xs.length+i, value=.41+.59*t;
          colour.setXYZ(index,colour.getX(index)*value,colour.getY(index)*value,colour.getZ(index)*value);
        }
      }
    }
    trees(group,forest,low,wind);
  }

  function meadow(group,ground,rng,low,tufts) {
    const flowers=[],grass=[];
    const add=(x,z,y=ground(x,z),onWall=false)=>{
      const s=rng.range(.65,1.28);
      // Shear the base of each tuft along the local slope. Narrow the
      // patch at a break in the slope so no bloom intersects the bank.
      const r=.32*s;
      const dx=onWall?0:(ground(x+r,z)-ground(x-r,z))/(2*r);
      const dz=onWall?0:(ground(x,z+r)-ground(x,z-r))/(2*r);
      if(Math.hypot(dx,dz)>1.08)return;
      const a=rng()*Math.PI,co=Math.cos(a)*s,si=Math.sin(a)*s;
      const matrix=new THREE.Matrix4().set(
        co,0,si,x, dx*co-dz*si,s,dx*si+dz*co,y-.032, -si,0,co,z, 0,0,0,1);
      let safe=true;
      if(!onWall)for(let k=0;k<8;k++){
        const u=Math.cos(k*Math.PI/4)*r,v=Math.sin(k*Math.PI/4)*r;
        if(Math.abs(ground(x+u,z+v)-y-dx*u-dz*v)>.055*s)safe=false;
      }
      if(safe)(rng()<.4?flowers:grass).push(matrix);
    };
    for(let i=0;i<(low?1350:4200);i++) {
      const x=rng.range(25,102),z=rng.range(-44,64);
      if(Math.hypot(x-48,z+8)<13.8||EstateLayout.footpath.nearest(x,z,3.6).distance<3.6||
         EstateLayout.lakes.some(l=>EstateLayout.basin(x,z,l)<1.04))continue;
      add(x,z);
    }
    for(const [x,y,z,wall] of tufts)add(x,z,wall?y:ground(x,z),wall);
    for(const [list,kind] of [[grass,'tuft'],[flowers,'tuftFlowers']]) {
      const m=new THREE.MeshLambertMaterial({map:CastleSurfaces.plant(kind),side:THREE.DoubleSide,alphaTest:.36});
      const plants=new THREE.InstancedMesh(CastleSurfaces.cross(.64,.45,low?2:3),m,list.length);
      plants.name='glen-'+kind;
      list.forEach((matrix,i)=>plants.setMatrixAt(i,matrix));
      plants.computeBoundingSphere();group.add(plants);
    }
  }
  return {noise,clouds,ridges,loch,groundSampler,trees,gardens,meadow};
})();
