// Stack Isle: a moving, paper-theatre diorama. Units are book-space, Y up.
function makeStudio(stops){
  const T=THREE,$=id=>document.getElementById(id),canvas=$('scene');
  const motion=$('motion'),tip=$('tip');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let selected=-1,playing=!reduced,night=false,manual=false,elapsed=0,shotTime=0;
  const count=stops.reduce((n,s)=>n+s.tools.length,0);
  function caption(){
    const s=stops[selected];
    $('place').textContent=s?s.name:'The pop-up studio';
    $('count').textContent=`${s?s.tools.length:count} tools  ·  Explore ↗`;
    motion.title=playing?'Pause tour':'Play tour';motion.setAttribute('aria-label',motion.title);
    motion.innerHTML=`<svg viewBox="0 0 24 24"><path d="${playing?'M6 5h4v14H6zM14 5h4v14h-4z':'M7 4v16l13-8z'}"/></svg>`;
  }
  function select(i,auto=false){selected=i;playing=auto;manual=false;shotTime=0;tip.hidden=true;caption()}
  function step(n){select((selected+1+n+stops.length+1)%(stops.length+1)-1)}
  $('back').onclick=()=>step(-1);$('forward').onclick=()=>step(1);
  $('home').onclick=()=>select(-1);
  motion.onclick=()=>{playing=!playing;manual=!playing;caption()};
  const api={select,current:()=>selected};caption();
  const full=$('full');
  if(!document.fullscreenEnabled)full.remove();
  else full.onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false});
  if(!gl){
    for(const key of ['motion','zoomIn','zoomOut','time'])$(key).remove();
    return api;
  }
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.06,100);
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  scene.background=new T.Color(0x191622);
  const room=new T.RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer);
  scene.environment=pmrem.fromScene(room,.04).texture;scene.environmentIntensity=.43;room.dispose();pmrem.dispose();
  const sun=new T.DirectionalLight(0xffdfa9,2.4),sky=new T.HemisphereLight(0xffeedb,0x724f49,.75);
  sun.position.set(-6,10,4);scene.add(sun,sky);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.012;
  Object.assign(sun.shadow.camera,{left:-10,right:10,top:8,bottom:-8,near:.5,far:29});
  sun.shadow.camera.updateProjectionMatrix();
  const rim=new T.DirectionalLight(0xffb15b,2.4);rim.position.set(2,4,-6);scene.add(rim);
  const gold=0xe3a44d,brass=0x995524,cream=0xffdfa1,teal=0x126368,navy=0x122638,red=0xaa3023,oak=0x8c4425,dark=0x3c2020;
  const materials=new Map(),geoms=new Map(),pickables=[];
  function mat(c){
    if(c.isMaterial)return c;
    if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,metalness:c===gold||c===brass?.71:.08,roughness:c===gold?.27:.52}));
    return materials.get(c);
  }
  function geom(key,create){if(!geoms.has(key))geoms.set(key,create());return geoms.get(key)}
  function put(parent,o,x,y,z){parent.add(o);o.position.set(x,y,z);return o}
  const group=(parent,x=0,y=0,z=0)=>put(parent,new T.Group(),x,y,z);
  const mesh=(p,g,c,x,y,z)=>put(p,new T.Mesh(g,mat(c)),x,y,z);
  function box(p,x,y,z,w,h,d,c,r=0){
    const b=mesh(p,r?geom([w,h,d,r].join(),()=>new T.RoundedBoxGeometry(w,h,d,2,r)):geom('cube',()=>new T.BoxGeometry()),c,x,y,z);
    if(!r)b.scale.set(w,h,d);return b;
  }
  function ball(p,x,y,z,w,h,d,c){const o=mesh(p,geom('ball',()=>new T.SphereGeometry(1,24,16)),c,x,y,z);o.scale.set(w,h,d);return o}
  function cyl(p,x,y,z,r,h,c,axis='y',top=1){
    const o=mesh(p,geom('c'+top,()=>new T.CylinderGeometry(top,1,1,40)),c,x,y,z);
    o.scale.set(r,h,r);if(axis==='z')o.rotation.x=Math.PI/2;if(axis==='x')o.rotation.z=-Math.PI/2;return o;
  }
  function ring(p,x,y,z,r,t,c){return mesh(p,geom('r'+r+':'+t,()=>new T.TorusGeometry(r,t,8,48)),c,x,y,z)}
  function wire(p,points,r,c){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>v(...a))),32,r,7),c,0,0,0)}
  function tag(obj,i){obj.userData.stop=i;pickables.push(obj);return obj}
  function paint(w,h,fn){
    const el=document.createElement('canvas');el.width=w;el.height=h;
    fn(el.getContext('2d'),w,h);const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
  }
  const glowMap=paint(128,128,c=>{const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'white');g.addColorStop(.25,'#ffffff60');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128)});
  const glowing=new T.SpriteMaterial({map:glowMap,color:0xffac44,blending:T.AdditiveBlending,transparent:true,opacity:.58,depthWrite:false});
  const hot=new T.MeshBasicMaterial({color:0xffe39c});
  function light(p,x,y,z,r){const s=put(p,new T.Sprite(glowing),x,y,z);s.scale.setScalar(r);return s}
  const shadow=new T.MeshBasicMaterial({map:glowMap,color:0x120c14,transparent:true,opacity:.96,depthWrite:false});
  const plane=geom('plane',()=>new T.PlaneGeometry());
  function shade(p,x,y,z,w,d){const m=mesh(p,plane,shadow,x,y,z);m.rotation.x=-Math.PI/2;m.scale.set(w,d,1)}
  const printed=new Map();
  function print(text,bg='#103237',ink='#ffe4a8'){
    const key=text+bg+ink;if(printed.has(key))return printed.get(key);
    const mark=T.icons[text];
    const map=paint(mark?256:768,256,(c,w,h)=>{
      c.fillStyle=bg;c.fillRect(0,0,w,h);c.fillStyle=ink;
      if(mark){c.translate(32,32);c.scale(8,8);c.fill(new Path2D(mark[0]))}
      else {c.textAlign='center';c.textBaseline='middle';c.font='bold 114px Georgia';c.fillText(text,w/2,130,w-50)}
    });
    const m=new T.MeshStandardMaterial({map,roughness:.51});printed.set(key,m);return m;
  }
  function plate(p,x,y,z,w,h,m){const o=mesh(p,plane,m,x,y,z);o.scale.set(w,h,1);return o}
  function lamp(p,x,y,z,h){
    cyl(p,x,y+h*.5,z,.035,h,brass);cyl(p,x,y+.08,z,.105,.16,gold,'y',.65);
    cyl(p,x,y+h,z,.14,.37,hot);cyl(p,x,y+h+.24,z,.25,.13,teal,'y',.25);
    for(const a of [-1,1])cyl(p,x,y+h+.175*a,z,.17,.045,gold);
    light(p,x,y+h,z,.95);
  }
  // The open volume has two page blocks, a rounded spine, ribbons and brass corners.
  const stage=group(scene);
  for(const s of [-1,1]){
    const book=group(stage,3.97*s,-.565,.12);book.rotation.z=-s*.017;
    box(book,0,-.31,0,8.12,.21,9.39,0x532332,.1);
    box(book,0,-.20,0,8.02,.06,9.24,gold,.025);
    box(book,0,.075,0,7.98,.55,9.17,0xf4c47a,.085);
    for(let j=0;j<8;j++)box(book,0,-.13+j*.06,0,7.987,.012,9.18,j%3?0xc99559:cream);
    box(book,0,.38,0,7.96,.085,9.2,cream,.04);
    for(const z of [-4.6,4.6])box(book,s*3.75,-.29,z,.62,.22,.26,gold,.04);
    box(book,0,.441,4.49,7.6,.02,.036,gold);
  }
  cyl(stage,0,-.54,.1,.405,9.48,0x69273c,'z');
  for(const z of [4.86,-4.66])cyl(stage,0,-.54,z,.34,.05,gold,'z');
  wire(stage,[[.08,-.1,4],[.16,-.05,4.74],[.06,-.58,5.1],[-.23,-.93,5.36]],.09,red);
  for(const s of [-1,1]){
    box(stage,7.57*s,.03,0,.64,.19,9.16,dark,.06);box(stage,7.29*s,.14,0,.065,.06,9.1,gold);
  }
  box(stage,0,-.035,4.43,14.9,.19,.12,brass,.04);
  // A perspective-matched relief for the painted set. Its quays meet a horizontal,
  // independently shaded water surface exactly at the artwork's shoreline.
  const image=new T.TextureLoader().load('stage.webp');image.colorSpace=T.SRGBColorSpace;image.anisotropy=4;
  const W=14.214,H=8,eye=2.1;
  function shore(u){return .766+.033*Math.exp(-((u-.17)**2)/.016)-.058*Math.exp(-((u-.46)**2)/.0022)-.031*Math.exp(-((u-.73)**2)/.025)}
  function depth(u,t){
    const bank=shore(u),base=eye/(.8*(bank-.5));
    const relief=10.4+.82*Math.exp(-((u-.505)**2)/.006)+Math.max(0,.36-t)*1.2;
    const f=T.MathUtils.smoothstep(t,bank-.32,bank);
    return (1-f)*relief+f*base;
  }
  function pos(u,t){const d=depth(u,t);return [(u-.5)*W*d/10,eye+(.5-t)*H*d/10,10-d]}
  const paper=new T.PlaneGeometry(1,1,144,88),vertices=paper.attributes.position,uv=paper.attributes.uv;
  for(let i=0;i<uv.count;i++){
    const u=uv.getX(i),t=(1-uv.getY(i))*shore(u);
    vertices.setXYZ(i,...pos(u,t));uv.setXY(i,u,1-t);
  }
  const mural=new T.MeshBasicMaterial({map:image,side:T.DoubleSide});
  const relief=mesh(stage,paper,mural,0,0,0);pickables.push(relief);
  wire(stage,Array.from({length:49},(_,i)=>pos(i/48,0)),.043,gold);
  // Moving brass parts sit on the relief at the illustrated hubs.
  function mount(u,t,i){
    const [x,y,z]=pos(u,t),p=tag(group(stage,x,y,z+.054),i);
    const horizontal=v(...pos(u+.001,t)).sub(v(...pos(u-.001,t)));
    const vertical=v(...pos(u,t-.001)).sub(v(...pos(u,t+.001)));
    p.quaternion.setFromUnitVectors(v(0,0,1),horizontal.cross(vertical).normalize());
    return p;
  }
  const reels=[.655,.695].map((u,i)=>{
    const p=mount(u,i?.47:.462,5);
    cyl(p,0,0,0,.263,.068,brass,'z');cyl(p,0,0,.039,.24,.023,cream,'z');
    ring(p,0,0,.052,.234,.016,gold);
    for(let j=0;j<5;j++){
      const a=j*Math.PI*.4,x=.147*Math.cos(a),y=.147*Math.sin(a);
      cyl(p,x,y,.054,.064,.012,dark,'z');ring(p,x,y,.061,.061,.006,brass);
    }
    cyl(p,0,0,.072,.054,.062,gold,'z');batch(p);return p;
  });
  const clockFace=mount(.344,.162,2);
  cyl(clockFace,0,0,.01,.222,.034,hot,'z');ring(clockFace,0,0,.035,.225,.019,brass);
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6;
    box(clockFace,.18*Math.sin(a),.18*Math.cos(a),.04,.012,.046,.009,oak).rotation.z=-a;
  }
  const minute=group(clockFace),hour=group(clockFace);
  box(minute,0,.078,.055,.014,.18,.014,dark);box(hour,0,.04,.061,.023,.126,.019,dark);
  ball(clockFace,0,0,.075,.025,.025,.02,brass);batch(clockFace);
  const waterMat=new T.ShaderMaterial({uniforms:{photo:{value:image},clock:{value:0},dusk:{value:0},boat:{value:new T.Vector3()}},
    vertexShader:`varying vec3 point; void main(){vec4 p=modelMatrix*vec4(position,1.);point=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`uniform sampler2D photo;uniform float clock,dusk;uniform vec3 boat;varying vec3 point;
      void main(){float d=10.-point.z;vec2 uv=vec2(.5+point.x/(1.4214*d),.5-2.1/(.8*d));
      float x=point.x;float z=point.z;float a=sin(8.*z+1.7*clock+sin(4.*x-clock))+.65*sin(18.*z-2.2*clock+1.8*x)+.3*sin(30.*z+9.*x+clock);
      uv.y+=a*.0035;uv.x+=.002*sin(z*11.+x*5.+clock);uv=clamp(uv,vec2(.015),vec2(.985));
      vec3 col=texture2D(photo,uv).rgb;float border=smoothstep(.345,.49,abs(uv.x-.5));
      col=mix(col,vec3(.012,.095,.098),border*.84);col+=vec3(.68,.51,.22)*pow(max(0.,a*.5),11.);
      vec2 delta=point.xz-boat.xy;float ca=cos(boat.z),sa=sin(boat.z);
      vec2 hull=mat2(ca,sa,-sa,ca)*delta;hull.x+=.065*a;
      float dist=length(hull*vec2(.55,1.42));col*=.36+.64*smoothstep(.75,1.27,dist);
      float sheen=exp(-4.*abs(hull.y-.6))*(1.-smoothstep(1.15,1.65,abs(hull.x)));
      col+=sheen*vec3(.38,.09,.026)*(.8+.23*a);
      gl_FragColor=vec4(col*mix(vec3(1.),vec3(.28,.48,.73),dusk),1.);
      #include <colorspace_fragment>
      }`});
  const water=mesh(stage,new T.PlaneGeometry(14.8,11.2),waterMat,0,-.012,-1.19);water.rotation.x=-Math.PI/2;
  // Theatre wings and distant lamplit library.
  const shelves=group(scene,0,0,-9);
  const covers=[0x236664,0x7c3037,0x374558,0xb0652c,0x4c6340,0x63384b];
  let seed=137;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  box(scene,0,-1.16,0,65,.16,49,0x2b1918).receiveShadow=true;shade(scene,0,-1.071,.5,29,21);
  box(shelves,0,5,-.8,60,20,.6,0x27141c);
  for(let j=0;j<6;j++){
    box(shelves,0,2.6*j-.2,0,54,.19,1.55,dark);
    for(let x=-23;x<23;x+=.54){
      const h=1.5+rand()*.87;box(shelves,x,h/2+2.6*j-.1,0,.5,h,1,covers[Math.floor(rand()*6)]);
      box(shelves,x,h+2.6*j-.44,.51,.45,.045,.025,gold);
    }
  }
  const haze=new T.MeshBasicMaterial({color:0x150e1d,transparent:true,opacity:.56,depthWrite:false});
  plate(scene,0,6,-7.4,56,23,haze);
  for(const s of [-1,1]){
    for(let j=0;j<4;j++){
      const h=5.5+j%3*.8,x=s*(7.67+j*.46);box(stage,x,h/2,-1.5,.57,h,2.9,covers[(j+(s+1))%6],.08);
      for(const y of [.23,.42,h-.32,h-.51])box(stage,x,y,-.025,.56,.055,.06,gold,.02);
      plate(stage,x,h*.66,-.014,.43,.43,print(['git','python','rust','linux'][j]));
    }
    lamp(stage,7.09*s,.1,1.1,2.6);
  }
  // Batches keep all the small pieces of static joinery to a few draw calls.
  function batch(parent){
    const batches=new Map();
    for(const o of parent.children){
      if(!o.isMesh||o.isInstancedMesh||o.material.transparent||o.userData.stop!==undefined)continue;
      const key=o.geometry.id+'-'+o.material.id;
      if(!batches.has(key))batches.set(key,[]);batches.get(key).push(o);
    }
    for(const parts of batches.values()){
      if(parts.length<3)continue;
      const m=new T.InstancedMesh(parts[0].geometry,parts[0].material,parts.length);
      parts.forEach((part,i)=>{part.updateMatrix();m.setMatrixAt(i,part.matrix);parent.remove(part)});parent.add(m);
    }
  }
  batch(shelves);
  const windows=[];
  for(const [u,t] of [[.055,.279],[.11,.273],[.164,.27],[.34,.155],[.351,.37],[.441,.475],[.49,.467],[.544,.478],[.855,.365],[.902,.367],[.65,.513],[.806,.536],[.45,.299]]){
    const [x,y,z]=pos(u,t);windows.push(light(stage,x,y,z+.12,.74));
  }
  // The two front piers hold independent, solid exhibits.
  function pier(s){
    const p=group(stage,5.94*s,.055,2.61);p.rotation.y=-s*.24;
    for(let i=0;i<11;i++)box(p,-1.22+i*.244,0,0,.232,.18,2.52,i%2?0x91482a:0xa65d34,.022);
    for(const a of [-1,1])for(const b of [-1,1]){cyl(p,1.24*a,.055,1.21*b,.115,.58,oak);cyl(p,1.24*a,.33,1.21*b,.124,.055,gold)}
    box(p,0,-.03,1.25,2.61,.23,.11,dark,.04);shade(p,0,.095,0,3.4,2.75);lamp(p,s*1.08,.1,-.86,1.68);
    return p;
  }
  function volume(p,y,w,d,c,text,turn){
    const b=group(p,0,y,0);b.rotation.y=turn;
    for(const a of [-1,1])box(b,0,a*.134,0,w,.05,d,c,.023);
    box(b,0,0,0,w-.08,.245,d-.09,cream);box(b,0,0,d/2-.037,w,.3,.105,c,.045);
    for(const a of [-1,1])box(b,a*(w/2-.13),0,d/2+.017,.034,.29,.018,gold);
    plate(b,0,0,d/2+.019,w*.72,.22,print(text,'#361f21'));return b;
  }
  const radio=tag(pier(-1),8);
  volume(radio,.25,2.13,1.47,red,'WHISPER',-.09);volume(radio,.575,2.02,1.4,teal,'CSOUND',.06);
  box(radio,0,1.31,0,1.84,1.15,1,oak,.17);box(radio,0,1.31,.484,1.69,1.02,.125,gold,.06);box(radio,0,1.31,.534,1.6,.95,.09,teal,.044);
  cyl(radio,-.305,1.31,.59,.403,.07,navy,'z');ring(radio,-.305,1.31,.628,.39,.033,gold);
  for(let i=-4;i<=4;i++)box(radio,-.305,1.31+i*.079,.645,Math.sqrt(.14-i*i*.00624)*2,.023,.03,gold);
  box(radio,.445,1.5,.61,.54,.25,.04,hot,.02);
  for(let i=0;i<=12;i++)box(radio,.214+i*.038,1.56,.632,.012,i%3?.05:.09,.012,oak);
  const needle=box(radio,.38,1.48,.644,.022,.19,.012,red);
  for(const x of [.29,.59]){cyl(radio,x,1.08,.64,.125,.115,gold,'z');cyl(radio,x,1.08,.71,.09,.036,navy,'z')}
  wire(radio,[[-.48,1.85,0],[-.41,2.08,0],[.41,2.08,0],[.48,1.85,0]],.049,brass);
  wire(radio,[[-.65,1.8,-.18],[-.99,2.67,-.18]],.021,gold);ball(radio,-.99,2.67,-.18,.057,.057,.057,gold);
  const game=tag(pier(1),7);
  box(game,0,1.19,0,1.55,2.19,1.26,teal,.11);
  for(const s of [-1,1]){box(game,s*.758,1.19,.04,.115,2.24,1.46,red,.055);box(game,s*.758,1.19,.768,.098,2.14,.036,gold)}
  box(game,0,2.09,.699,1.45,.42,.25,gold,.05);plate(game,0,2.09,.83,1.32,.34,print('ARCADE','#7c2423'));
  box(game,0,1.4,.64,1.35,.88,.11,navy,.05);
  plate(game,0,1.4,.707,1.18,.77,print('godotengine','#132339','#6ce5ea'));
  box(game,0,.874,.855,1.55,.149,.63,red,.05);
  cyl(game,-.39,1,.9,.035,.36,gold);ball(game,-.39,1.2,.9,.107,.107,.107,red);
  for(const x of [.2,.43])cyl(game,x,.97,1,.086,.078,x>.3?gold:teal);
  plate(game,0,.482,.638,.44,.44,print('steam'));batch(radio);batch(game);
  // Brass planters and painted leaves at the two outer pier corners.
  for(const s of [-1,1]){
    const plant=group(stage,s*7,.13,3.94);
    cyl(plant,0,.147,0,.16,.31,oak,'y',1.32);cyl(plant,0,.292,0,.225,.047,gold);
    for(let i=0;i<17;i++){
      const a=i*2.4,h=.32+rand()*.27;
      const leaf=ball(plant,.19*Math.cos(a),.42,.19*Math.sin(a),.078,h*.57,.064,[0x37835c,0x72a648,0x236e54][i%3]);
      leaf.rotation.z=-.91*Math.cos(a);leaf.rotation.x=.83*Math.sin(a);
      if(i%4===0)ball(plant,.17*Math.cos(a),.61,.17*Math.sin(a),.075,.059,.076,0xf8b557);
    }
    batch(plant);
  }

  // A little brass packet steamer carries a different consignment each crossing.
  const ferry=tag(group(scene),4);
  const hullShape=new T.Shape();hullShape.moveTo(-1.51,-.46);hullShape.lineTo(.8,-.46);
  hullShape.quadraticCurveTo(1.4,-.4,1.76,0);hullShape.quadraticCurveTo(1.4,.4,.8,.46);
  hullShape.lineTo(-1.51,.46);hullShape.quadraticCurveTo(-1.82,0,-1.51,-.46);
  function hull(y,h,c,k){
    const o=mesh(ferry,new T.ExtrudeGeometry(hullShape,{depth:h,bevelSegments:3,bevelSize:.048,bevelThickness:.04}),c,0,y,0);
    o.rotation.x=-Math.PI/2;o.scale.set(k,k,1);
  }
  hull(-.135,.3,navy,.94);hull(.16,.093,red,.98);hull(.266,.058,gold,1);hull(.335,.032,oak,1.02);
  for(const s of [-1,1]){
    for(let j=0;j<5;j++){
      cyl(ferry,-1.3+j*.485,.12,.482*s,.062,.033,gold,'z');
      cyl(ferry,-1.3+j*.485,.12,.502*s,.039,.015,hot,'z');
    }
    box(ferry,-.83,.63,s*.37,1.12,.052,.048,gold);
    for(const x of [-1.36,-.32])cyl(ferry,x,.53,s*.37,.023,.28,brass);
  }
  box(ferry,-.91,.75,0,.71,.72,.66,teal,.07);
  for(const s of [-1,1]){
    for(const x of [-1.06,-.778]){box(ferry,x,.862,s*.34,.23,.295,.037,brass,.018);box(ferry,x,.862,s*.365,.186,.25,.025,hot,.011)}
  }
  box(ferry,-.91,1.125,0,.97,.108,.88,red,.045);
  cyl(ferry,-1.17,1.36,0,.118,.44,navy);cyl(ferry,-1.17,1.48,0,.134,.065,gold);cyl(ferry,-1.17,1.58,0,.159,.103,red,'y',1.12);
  cyl(ferry,-1.17,1.635,0,.128,.012,navy);
  const skipper=group(ferry,-.53,1.16,0);
  ball(skipper,0,.12,0,.185,.236,.171,0xe29336);box(skipper,0,.393,0,.5,.408,.38,cream,.112);
  box(skipper,.018,.393,.173,.437,.29,.088,navy,.044);
  const eyes=[];
  for(const s of [-1,1]){
    eyes.push(ball(skipper,s*.094+.036,.4,.222,.029,.062,.016,hot));
    cyl(skipper,s*.25,.405,0,.096,.075,brass,'x');
  }
  cyl(skipper,0,.635,0,.018,.158,brass);ball(skipper,0,.73,0,.055,.055,.055,red);
  const consignment=[['react','javascript','typescript'],['python','pytorch','huggingface'],['blender','ffmpeg','youtube'],['github','git','rust'],['android','swift','linux'],['docker','tailscale','cloudflare'],['bun','nodedotjs','sqlite'],['steam','lua','godotengine'],['obsstudio','audacity','plex'],['markdown','libreoffice','numpy']];
  const crates=[];
  for(let i=0;i<3;i++){
    const boxcar=group(ferry,-.29+i*.596,.698,.03);
    box(boxcar,0,0,0,.556,.556,.56,oak,.033);
    for(const a of [-1,1])for(const b of [-1,1]){
      box(boxcar,.26*a,.26*b,0,.051,.051,.59,gold);
      box(boxcar,.26*a,0,.26*b,.051,.59,.051,gold);
      box(boxcar,0,.26*a,.26*b,.59,.051,.051,gold);
    }
    const first=plate(boxcar,0,0,.284,.477,.477,navy),second=plate(boxcar,0,0,-.284,.477,.477,navy);second.rotation.y=Math.PI;
    crates.push([first,second]);batch(boxcar);
  }
  let delivery=-1;
  function loadCargo(n){
    if(delivery===n)return;delivery=n;
    consignment[n].forEach((id,i)=>{
      const hex=T.icons[id][1],darkInk=['javascript','huggingface','android','react','bun','cloudflare'].includes(id);
      const logo=print(id,['github','steam','bun','markdown'].includes(id)?'#11202f':'#'+hex,darkInk&&id!=='bun'?'#201a26':'#fff5df');
      crates[i].forEach(o=>o.material=logo);
    });
  }
  batch(ferry);
  const wake=group(scene);shade(wake,0,.009,0,5,1.9);
  const foam=new T.MeshBasicMaterial({color:0xc8f9eb,transparent:true,opacity:.43,depthWrite:false});
  for(const s of [-1,1])for(let j=0;j<3;j++)wire(wake,[[1.61-j*.14,0,s*.04],[1-j*.24,0,s*(.46+j*.064)],[-.9-j*.19,0,s*(.53+j*.087)],[-2.14-j*.14,0,s*(.52+j*.154)]],.009,foam);
  const steam=[];
  for(let i=0;i<8;i++)steam.push(put(scene,new T.Sprite(new T.SpriteMaterial({map:glowMap,transparent:true,color:0xffead5,depthWrite:false})),0,0,0));
  const petals=[];
  for(let i=0;i<63;i++){
    const size=.017+rand()*.034;
    const o=ball(scene,0,0,0,size,size*.29,size*1.56,[0xff9856,0xffc399,0xffbe62,0xf77237][i%4]);
    petals.push([o,rand()*13-6.5,rand()*7,rand()*4.3-.48]);
  }
  // A string of bulbs and enamel technology pendants crosses the theatre.
  const rail=[];
  for(let i=0;i<=32;i++){
    const x=-7.6+i*.475,y=5.9+.013*x*x-.45*Math.cos(x*.71),z=-.12+.17*Math.cos(x*.81);
    rail.push([x,y,z]);ball(stage,x,y-.093,z,.058,.084,.058,hot);cyl(stage,x,y-.023,z,.033,.086,brass);
    if(!(i%2))light(stage,x,y-.099,z+.06,.38);
  }
  wire(stage,rail,.016,dark);
  const pendants=[];
  for(const [j,id,i] of [[4,'github',0],[7,'opencode',0],[12,'tailscale',4],[16,'wechat',4],[20,'pytorch',3],[26,'ffmpeg',5],[29,'android',6]]){
    const p=tag(group(stage,...rail[j]),i);cyl(p,0,-.145,0,.016,.29,gold);
    cyl(p,0,-.452,0,.235,.075,brass,'z');ring(p,0,-.452,.04,.215,.021,gold);
    cyl(p,0,-.452,.047,.205,.016,navy,'z');plate(p,0,-.452,.059,.277,.277,print(id,'#132638'));
    pendants.push(p);
  }
  // Real bookcase surrounds the stage; distant recesses are deliberately dim.
  scene.fog=new T.FogExp2(0x211626,.018);
  batch(stage);
  for(const root of [stage,ferry])root.traverse(o=>{
    if(o.isMesh&&o.material.isMeshStandardMaterial){o.castShadow=true;o.receiveShadow=true}
  });
  const hover=new T.Raycaster(),ndc=new T.Vector2();
  function pick(e){
    ndc.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);hover.setFromCamera(ndc,camera);
    const hit=hover.intersectObjects(pickables,true)[0];if(!hit)return -1;
    if(hit.object===relief){
      const u=hit.uv.x,t=1-hit.uv.y;
      if(u<.4)return t>.575?1:t<.276&&u>.272?2:0;
      if(u<.605)return 4;
      if(t<.23)return 3;
      return u<.73?5:6;
    }
    for(let o=hit.object;o;o=o.parent)if(o.userData.stop!==undefined)return o.userData.stop;
    return -1;
  }
  // Each shot specifies the focus, lens distance, yaw and elevation in radians.
  const views=[
    [...pos(.211,.421),5.95,.13,.085], [...pos(.226,.603),5.6,.32,.32],
    [...pos(.341,.247),6.4,-.07,.045], [...pos(.81,.24),6.2,-.21,.067],
    [0,1.92,.9,9.4,.025,.115], [...pos(.691,.465),5.8,-.16,.15],
    [...pos(.8,.521),5.85,-.26,.23], [5.49,1.24,2.64,5.35,.07,.22],[-5.44,1.2,2.66,5.4,-.08,.24]
  ];
  const view=[0,2.3,0,13.7,-.085,.185];
  const clamp=T.MathUtils.clamp;
  function resize(){
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.75,Math.sqrt(2800000/(innerWidth*innerHeight))));
    renderer.setSize(innerWidth,innerHeight,false);
  }
  window.addEventListener('resize',resize);resize();
  function stopCamera(){manual=true;playing=false;caption()}
  function zoom(factor){stopCamera();view[3]=clamp(view[3]*factor,3.6,31)}
  $('zoomIn').onclick=()=>zoom(.82);$('zoomOut').onclick=()=>zoom(1.22);
  $('time').onclick=()=>{
    night=!night;$('time').setAttribute('aria-label',night?'Switch to day':'Switch to night');
    $('time').querySelector('path').setAttribute('d',night?'M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1':'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z');
  };
  const pointers=new Map();let drag=false;
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.001))};
  canvas.onpointerdown=e=>{if(!pointers.size)drag=false;pointers.set(e.pointerId,e);canvas.setPointerCapture(e.pointerId);tip.hidden=true};
  canvas.onpointermove=e=>{
    const old=pointers.get(e.pointerId);
    if(!old){
      if(e.pointerType!=='mouse')return;
      const i=pick(e);tip.hidden=i<0;canvas.style.cursor=i<0?'grab':'pointer';
      if(i>=0){tip.textContent=stops[i].name;tip.style.left=clamp(e.clientX,96,innerWidth-96)+'px';tip.style.top=Math.max(54,e.clientY)+'px'}return;
    }
    const dx=e.clientX-old.clientX,dy=e.clientY-old.clientY;
    if(!drag&&Math.hypot(dx,dy)<5)return;
    if(!drag)stopCamera();drag=true;
    if(pointers.size===2){
      const other=[...pointers.values()].find(p=>p.pointerId!==e.pointerId);
      const distance=p=>Math.max(2,Math.hypot(p.clientX-other.clientX,p.clientY-other.clientY));
      view[3]=clamp(view[3]*distance(old)/distance(e),3.6,31);
    }else{
      view[4]=clamp(view[4]-dx*.005,-.68,.68);view[5]=clamp(view[5]+dy*.004,-.12,.71);
    }
    pointers.set(e.pointerId,e);
  };
  canvas.onpointerup=e=>{pointers.delete(e.pointerId);if(!drag){const i=pick(e);if(i>=0)select(i)}};
  canvas.onlostpointercapture=canvas.onpointercancel=e=>pointers.delete(e.pointerId);
  canvas.onpointerleave=()=>tip.hidden=true;
  document.addEventListener('keydown',e=>{
    if($('guide').open||$('index').open||e.metaKey||e.ctrlKey)return;
    if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1);if(e.key==='Home')select(-1);
    if(e.code==='Space'&&e.target===document.body){e.preventDefault();motion.click()}
  });
  let then=performance.now(),dusk=0,lastFrame='';
  function tick(now){
    const dt=Math.min(.08,(now-then)/1000);then=now;
    const running=playing&&!$('guide').open&&!$('index').open;
    if(running){
      elapsed+=dt;shotTime+=dt;
      if(shotTime>8.6)select(selected===8?-1:selected+1,true);
    }
    const t=elapsed;
    if(!manual){
      const wide=selected===-1;
      const goal=wide?[0,2.24,.22,playing?10.8+2.4*Math.cos(Math.min(1,shotTime/7)*Math.PI/2):17,playing?-.095+.024*shotTime:-.12,playing?.174-.012*shotTime:.29]:[...views[selected]];
      if(!wide&&playing){goal[4]+=.095*Math.sin(shotTime*.47-.96);goal[3]*=1.05-.016*shotTime}
      const portrait=camera.aspect<.84;
      if(wide&&portrait&&playing){goal[3]=12.1;goal[0]=2.87*Math.sin(t*.205-.44);goal[4]*=.4}
      else if(selected===4&&playing){
        const follow=Math.sin(Math.PI*shotTime/8.6);
        goal[0]=2.88*Math.sin(t*.205-.44)*follow;goal[1]-=.93*follow;
        goal[2]+=1.24*follow;goal[3]-=3.5*follow;goal[5]+=.048*follow;
      }
      else goal[3]*=Math.min(wide?2.65:1.68,Math.max(1,(wide?1.43:.9)/camera.aspect));
      if($('guide').open&&innerWidth>940)goal[0]+=goal[3]*.125;
      const speed=reduced&&!playing?1:1-Math.exp(-dt*1.72);
      for(let j=0;j<6;j++)view[j]+=(goal[j]-view[j])*speed;
    }
    const [x,y,z,d,a,b]=view;
    camera.position.set(x+d*Math.sin(a)*Math.cos(b),y+d*Math.sin(b),z+d*Math.cos(a)*Math.cos(b));camera.lookAt(x,y,z);
    dusk+=((night?1:0)-dusk)*(reduced?1:1-Math.exp(-dt*4));
    const nightfall=dusk*(.91+.09*Math.sin(t*.7));
    mural.color.setRGB(1-.68*nightfall,1-.53*nightfall,1-.24*nightfall);
    sun.intensity=2.4-1.97*dusk;sky.intensity=.75-.43*dusk;glowing.opacity=.47+.35*dusk;
    waterMat.uniforms.clock.value=t;waterMat.uniforms.dusk.value=dusk;
    const turn=t*.205-.44,dir=Math.cos(turn);
    ferry.position.set(2.88*Math.sin(turn),.028+.025*Math.sin(t*2),2.25+.46*dir);
    ferry.rotation.set(.025*Math.sin(t*1.5),Math.atan2(.19*Math.sin(turn),dir),.028*Math.cos(t*1.92));
    waterMat.uniforms.boat.value.set(ferry.position.x,ferry.position.z,ferry.rotation.y);
    wake.position.set(ferry.position.x,.01,ferry.position.z);wake.rotation.y=ferry.rotation.y;
    loadCargo(Math.floor((turn+Math.PI/2)/Math.PI)%consignment.length);
    skipper.rotation.y=.38*Math.sin(t*1.6);eyes.forEach(o=>o.scale.y=(t%4.6)>4.45?.007:.062);
    steam.forEach((p,i)=>{
      const f=(t*.48+i/8)%1;p.position.copy(ferry.position);p.position.x-=(1.17+f*.64)*Math.cos(ferry.rotation.y);p.position.y+=1.64+f*1.2;p.position.z+=1.17*Math.sin(ferry.rotation.y);
      p.scale.setScalar(.17+.6*f);p.material.opacity=.68*(1-f);
    });
    petals.forEach(([o,x,y,z],i)=>{o.position.set(x+.49*Math.sin(i+t*.72),7-(y+t*(.36+i%4*.045))%7,z+.23*Math.cos(i+t));o.rotation.set(t+i,t*1.4+i,i+t*.76)});
    windows.forEach((w,i)=>w.scale.setScalar(.72+.14*Math.sin(t*2+i)+nightfall*.42));
    pendants.forEach((p,i)=>p.rotation.z=.09*Math.sin(t*1.74+i));needle.position.x=.45+.19*Math.sin(t*.92);
    for(const reel of reels)reel.rotation.z=-t*1.7;
    minute.rotation.z=-.54-t*.28;hour.rotation.z=1.04-t*.28/12;
    if(!running){
      const signature=[...view.map(n=>n.toFixed(4)),dusk.toFixed(3),innerWidth,innerHeight,image.version].join();
      if(signature===lastFrame){requestAnimationFrame(tick);return}
      lastFrame=signature;
    }else lastFrame='';
    renderer.render(scene,camera);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);return api;
}
