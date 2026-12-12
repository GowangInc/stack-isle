// A hand-placed pixel landscape. All coordinates are in map pixels.
function drawIsland(canvas) {
  const c = canvas.getContext('2d');
  const ink = '#203955', deep = '#214c5b', cream = '#fff1c1', white = '#fffbea',
    gold = '#ffb83e', red = '#ed5045', clay = '#a53745', wood = '#995337',
    sand = '#fadd90', grass = '#a1d755', shade = '#54af62', pine = '#18755a';
  let seed = 39;
  const rand = n => Math.floor(n * ((seed = seed * 16807 % 2147483647) / 2147483647));
  function box(x,y,w,h,color) {
    c.fillStyle=color;
    c.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function frame(x,y,w,h,color,b=ink) {
    box(x,y,w,h,b);box(x+1,y+1,w-2,h-2,color);
  }
  function line(x,y,X,Y,color,w=1) {
    const n=Math.max(Math.abs(X-x),Math.abs(Y-y),1);
    for(let i=0;i<=n;i++) box(x+(X-x)*i/n,y+(Y-y)*i/n,w,w,color);
  }
  function oval(x,y,w,h,color) {
    for(let j=-h;j<=h;j++) {
      const r=Math.round(w*Math.sqrt(1-(j/(h+.5))**2));
      box(x-r,y+j,2*r+1,1,color);
    }
  }
  // Integer scan lines keep the shore and roof silhouettes crisp at every zoom.
  function poly(points,color) {
    const ys=points.map(p=>p[1]);
    for(let y=Math.min(...ys);y<Math.max(...ys);y++) {
      const edges=[];
      points.forEach(([x1,y1],i)=>{
        const [x2,y2]=points[(i+1)%points.length];
        if((y1>y)!=(y2>y)) edges.push(Math.round(x1+(y-y1)*(x2-x1)/(y2-y1)));
      });
      edges.sort((a,b)=>a-b);
      for(let i=0;i<edges.length;i+=2) box(edges[i],y,edges[i+1]-edges[i]+1,1,color);
    }
  }
  function at(x,y,draw) {c.save();c.translate(Math.round(x),Math.round(y));draw();c.restore()}
  const skyline=[[65,203],[75,183],[94,176],[103,157],[121,149],[127,132],[150,119],[158,103],[190,99],[209,86],[248,85],[257,76],[281,76],[289,62],[310,57],[341,60],[354,72],[362,85],[409,91],[421,101],[451,101],[480,112],[488,133],[509,140],[516,157],[551,173],[550,188],[570,200],[569,214],[585,231],[578,252],[547,267],[541,282],[514,293],[492,315],[466,319],[451,335],[418,344],[375,340],[363,332],[327,335],[301,349],[262,352],[237,343],[199,344],[183,333],[159,329],[140,312],[119,305],[112,283],[80,275],[78,257],[56,243],[53,225],[64,218]];
  const ridge=[[108,184],[125,160],[138,153],[141,133],[166,118],[176,108],[217,101],[230,93],[273,94],[285,84],[304,79],[350,83],[361,96],[407,102],[432,109],[473,115],[483,141],[507,152],[515,173],[486,185],[452,179],[427,170],[399,170],[374,159],[345,158],[321,167],[291,155],[255,157],[234,170],[206,169],[181,183],[149,178],[132,188]];
  function shift(points,dx,dy){return points.map(([x,y])=>[x+dx,y+dy])}
  function coast(points,drop) {
    for(let y=drop;y>=0;y--)poly(shift(points,0,y),y===drop?'#684848':y>drop*.67?'#a05c44':y>5?'#d18a4c':'#f6c45f');
    points.forEach(([x,y],i)=>{
      const [X,Y]=points[(i+1)%points.length];
      if(X>=x)return;
      for(let t=0;t<x-X;t+=2+rand(6)){
        const z=y+(Y-y)*t/(x-X);
        box(x-t,z+3,2,drop-5-rand(3),['#bd7244','#935047','#f2ad59'][rand(3)]);
        box(x-t,z+drop-3,2,1,'#ffcb70');
      }
    });
    poly(shift(points,0,5),pine);poly(shift(points,0,3),shade);poly(shift(points,0,1),'#d7ed70');poly(points,grass);
  }
  function tree(x,y,h=18) {
    at(x,y,()=>{
      oval(2,0,Math.round(h*.46),3,shade);frame(-2,-9,5,10,wood);
      for(let i=0;i<3;i++){
        const w=Math.round(h*(.42-i*.074)),top=-Math.round(h*(.65+i*.21)),bottom=top+Math.round(h*.53);
        poly([[-w,bottom],[0,top],[w,bottom],[3,bottom+2],[-3,bottom+2]],deep);
        poly([[-w+1,bottom-1],[0,top+1],[w-2,bottom-1],[0,bottom+1]],i===2?'#289657':pine);
        poly([[-w+2,bottom-2],[0,top+1],[1,bottom-4],[-4,bottom-2]],i===2?'#91cf50':'#50b744');
      }
    });
  }
  function shrub(x,y,r) {
    oval(x+1,y,r+1,3,shade);oval(x,y-3,r,5,deep);oval(x,y-4,r-1,4,pine);oval(x-1,y-6,r-2,3,'#74c443');
    box(x-3,y-7,3,1,'#d5ec59');
  }
  function grove(x,y,n,w,h) {
    for(let i=0;i<n;i++){
      const X=x+rand(2*w)-w,Y=y+Math.floor(h*i/n);
      if(rand(4)===0)shrub(X,Y,5+rand(4));else tree(X,Y,15+rand(19));
    }
  }
  function path(points,width) {
    for(const [size,col] of [[width+2,'#80bf54'],[width+1,'#e2af60'],[width,'#ffdf8b']]){
      for(let i=1;i<points.length;i++){
        const [x,y]=points[i-1],[X,Y]=points[i],n=Math.ceil(Math.hypot(X-x,Y-y));
        for(let j=0;j<=n;j++)oval(x+(X-x)*j/n,y+(Y-y)*j/n,size,Math.round(size*.65),col);
      }
    }
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1],[X,Y]=points[i];
      for(let j=0;j<16;j++){
        const t=rand(100)/100;box(x+(X-x)*t+rand(7)-3,y+(Y-y)*t+rand(5)-2,2+rand(3),1,rand(2)?'#e9b567':'#fff0ae');
      }
    }
  }
  function bridge(x,y,w) {
    frame(x,y,w,16,wood);box(x,y+3,w,8,'#fabb68');
    for(let i=2;i<w;i+=5)box(x+i,y+2,1,10,'#af633d');
    for(const j of [-3,9]){
      frame(x,y+j,w,4,'#ffa44e');
      for(let i=0;i<=w-4;i+=8){frame(x+i,y+j-4,4,9,wood);box(x+i+1,y+j-3,2,2,cream)}
    }
  }
  function fence(x,y,n) {
    box(x,y-4,n*8,3,wood);box(x,y-4,n*8,1,cream);
    for(let i=0;i<=n;i++){box(x+i*8,y-6,3,8,wood);box(x+i*8,y-7,2,6,cream)}
  }
  const lights=[];
  function windowAt(x,y,w=7,h=10){
    frame(x,y,w,h,'#4bafbf');box(x+1,y+1,w-2,2,'#99f3dd');box(x+1,y+h-3,w-2,2,'#28708d');
    box(x+Math.floor(w/2),y+1,1,h-2,ink);box(x-1,y+h,w+2,2,wood);
    const m=c.getTransform();lights.push([x+m.e,y+m.f,w,h]);
  }
  function tileRoof(w,y,h,a,b) {
    poly([[-w,y],[-w+9,y-h],[w-9,y-h],[w,y],[w,y+3],[-w,y+3]],ink);
    for(let i=1;i<h;i++){
      const r=w-1-Math.round(9*i/h);
      box(-r,y-i,2*r+1,1,i%4===1?b:a);
      if(i%4===2)for(let j=-r+2;j<r;j+=7)box(j,y-i-1,1,2,b);
    }
    box(-w+10,y-h+1,2*w-19,2,'#ffce73');box(-w+1,y,2*w-1,1,b);
  }
  function house(w,h,color=cream) {
    oval(3,0,w+6,5,shade);frame(-w-2,-4,w*2+5,6,'#987162');frame(-w,-h,w*2+1,h-1,color);
    box(w-5,-h+1,5,h-3,'#e8a75d');box(1-w,-h+1,2*w-1,5,'#d48250');
    frame(-5,-15,11,14,wood);box(-3,-13,6,11,'#bb6841');box(2,-8,2,2,gold);
    windowAt(-w+4,-16);windowAt(w-11,-16);box(-7,-1,15,2,'#efac60');box(-8,1,17,2,cream);
  }
  function flag(x,y){box(x,y-17,2,18,ink);box(x,y-18,2,2,gold);box(x+2,y-16,11,7,red);box(x+3,y-15,8,1,'#ff9461');box(x+12,y-14,4,5,clay)}
  function world(){
    // Reefs, sea foam, exposed sand and the two levels of volcanic rock.
    for(const [scale,dy,col] of [[1.105,12,'#36c5cc'],[1.076,14,'#56dcd0'],[1.048,16,'#9cebd4'],[1.027,16,white],[1.018,15,'#f4bd6b'],[1.014,12,sand]]){
      poly(skyline.map(([x,y])=>[Math.round(320+(x-320)*scale),Math.round(200+dy+(y-200)*scale)]),col);
    }
    coast(skyline,11);coast(ridge,15);
    const terrain=c.getImageData(242,301,530,300).data;
    for(let i=0;i<4200;i++){
      const x=rand(530)+50,y=rand(300)+55;
      const pixel=4*((y-55)*530+x-50);
      if(terrain[pixel]!==161||terrain[pixel+1]!==215)continue;
      box(x,y,rand(3)+1,1,rand(2)?'#87c953':'#b9e25b');
      if(rand(14)===0){box(x,y-1,1,2,pine);box(x-1,y-2,3,2,[white,gold,'#fd7951'][rand(3)]);box(x,y-3,1,1,white)}
    }
    path([[113,240],[137,250],[176,242],[198,226],[264,236],[296,232],[346,225],[404,247],[474,238],[501,255],[530,246]],6);
    path([[214,315],[237,321],[271,293],[291,264],[264,233]],6);
    path([[428,323],[400,319],[386,292],[414,271],[404,244]],6);
    path([[274,290],[331,290],[386,292]],4);
    path([[197,228],[212,196],[191,148],[221,140],[278,136],[319,115],[369,132],[422,155],[461,149],[443,198],[471,237]],5);
    for(const [x,y] of [[205,170],[442,174]])for(let j=0;j<7;j++){box(x,y+j*3,15,3,wood);box(x,y+j*3,15,2,'#ffdc92')}
    // The stream opens out into a broad waterfall at the southern edge.
    const river=[[344,104],[354,119],[341,144],[344,172],[326,203],[343,241],[335,267],[345,291],[325,323],[322,353],[309,365],[287,365],[296,338],[317,290],[313,269],[321,243],[303,201],[324,172],[322,145],[337,120],[332,105]];
    poly(shift(river,-3,0),pine);poly(shift(river,3,0),pine);poly(river,'#42d9dc');
    poly([[345,118],[337,149],[340,172],[321,202],[338,241],[330,267],[340,291],[311,353],[298,353],[322,291],[318,267],[326,242],[308,202],[329,171],[327,144]],'#21a6ce');
    for(const [x,y,w,h] of [[322,156,22,21],[294,340,27,22]]){
      box(x,y,w,h,'#48dfec');box(x,y,w,2,white);
      for(let j=1;j<w;j+=5)box(x+j,y+2,2,h-3,j%2?'#93ffef':'#27a4da');
      oval(x+w/2,y+h,w,4,'#78eee4');oval(x+w/2,y+h,w-4,2,white);
    }
    bridge(305,215,52);bridge(304,283,52);
    grove(260,106,12,27,21);grove(387,115,12,25,20);grove(148,145,10,15,20);
    grove(500,153,8,16,17);grove(81,214,6,9,21);grove(168,190,9,17,28);
    grove(546,213,6,15,21);grove(373,194,8,13,19);grove(113,266,6,16,18);
    grove(481,277,12,22,24);grove(163,278,11,18,30);grove(269,320,8,18,13);
    grove(363,314,6,13,10);grove(235,191,4,7,12);grove(470,197,4,7,15);
    fence(202,157,4);fence(352,149,5);fence(121,258,4);fence(220,242,5);fence(424,254,4);fence(225,332,4);
    // Signal light and keeper's cottage.
    at(318,112,()=>{
      house(18,19);tileRoof(21,-17,11,red,clay);
      poly([[-13,0],[-8,-53],[8,-53],[13,0]],ink);
      for(let i=1;i<51;i++){
        const w=11-Math.floor(i/11),stripe=i%22<10;
        box(-w,-i,2*w+1,1,stripe?red:white);box(w-3,-i,4,1,stripe?clay:'#c9b9a3');
      }
      frame(-12,-52,25,5,'#496280');frame(-8,-64,17,12,gold);box(-5,-63,4,9,white);box(4,-63,2,10,wood);
      poly([[-12,-64],[0,-73],[12,-64]],ink);poly([[-9,-65],[0,-71],[9,-65]],red);box(0,-77,1,7,ink);
      frame(-4,-13,9,13,wood);windowAt(-3,-41,6,8);windowAt(-3,-23,6,7);
    });
    // Telescope, dome, equatorial mount.
    at(190,148,()=>{
      house(22,23,'#e1d5ff');oval(0,-24,24,22,ink);oval(0,-24,22,20,'#7362b5');oval(-4,-26,17,17,'#a594ef');oval(-8,-30,10,11,'#cfbcff');
      box(-21,-23,43,18,'#cbb4e9');frame(-24,-25,49,5,'#615298');frame(-7,-18,15,18,ink);
      windowAt(-18,-17);windowAt(12,-17);line(3,-37,25,-52,ink,10);line(5,-36,25,-49,gold,6);line(6,-36,25,-49,cream,2);
      line(23,-52,30,-42,ink,4);line(24,-51,30,-43,'#72ece4',2);box(-12,-38,5,2,white);box(-10,-40,1,6,white);
    });
    at(454,150,()=>{
      house(27,31,'#ff9961');frame(-27,-39,55,18,clay);frame(-23,-37,47,14,'#332f58');
      for(const x of [-17,-2]){oval(x,-44,9,9,ink);oval(x,-44,8,8,'#e4d8b0');for(const [a,b] of [[0,-4],[-4,0],[4,0],[0,4]])oval(x+a,-44+b,2,2,ink)}
      frame(-24,-38,29,12,ink);poly([[5,-34],[17,-40],[17,-24],[5,-30]],ink);
      frame(-31,-24,63,10,red);box(-28,-22,57,5,cream);for(let i=-28;i<=28;i+=5)box(i,-16,2,2,gold);
      for(let i=-25;i<=25;i+=10)box(i,-22,5,5,gold);
      box(-9,-13,19,13,ink);box(-7,-13,6,12,clay);box(2,-13,6,12,clay);
    });
    at(112,240,()=>{
      house(24,26);tileRoof(28,-23,18,'#1685af','#28548b');frame(-17,-46,35,21,white);box(-15,-44,31,3,'#5986bd');
      for(let i=0;i<3;i++)box(-14+i*3,-43,2,1,[red,gold,cream][i]);
      for(const s of [-1,1]){line(10*s,-34,6*s,-38,ink,2);line(10*s,-34,6*s,-30,ink,2)}line(1,-39,-2,-29,red,2);
      for(let i=-25;i<=23;i+=6)box(i,-21,6,5,(i+25)%12?white:'#5ecfc9');
    });
    at(264,225,()=>{
      house(27,25,'#ffd086');tileRoof(31,-23,15,red,clay);
      frame(-20,-51,41,30,'#c78157');frame(-20,-53,41,29,cream);frame(-17,-50,35,21,'#18455c');box(-15,-48,30,16,'#1b344e');
      line(-11,-45,-6,-40,'#87ffc6',2);line(-6,-40,-11,-35,'#87ffc6',2);box(-1,-36,10,2,'#87ffc6');box(13,-27,4,1,red);
      frame(-22,-23,45,5,'#f2dfad');for(let j=-19;j<19;j+=4)box(j,-21,2,1,wood);
    });
    at(405,237,()=>{
      for(const x of [-22,-9]){frame(x,-49,8,29,clay);frame(x-1,-51,10,5,wood);box(x+2,-45,2,15,red)}
      house(26,26,'#ed9b54');tileRoof(30,-24,14,'#599cb3','#386383');
      for(let i=0;i<8;i++){const a=i*Math.PI/4;frame(8+Math.round(12*Math.cos(a))-3,-30+Math.round(12*Math.sin(a))-3,7,7,gold)}
      for(const [r,col] of [[12,ink],[11,gold],[7,'#dc7431'],[5,ink],[3,'#8fc6c9']])oval(8,-30,r,r,col);
    });
    at(529,246,()=>{
      house(24,25,'#f4b4cf');tileRoof(28,-22,18,'#bc5ca2','#7c447f');
      frame(-17,-42,35,13,ink);for(const x of [-14,14]){oval(x,-33,10,11,ink);oval(x,-33,8,9,white)}
      box(-14,-41,29,14,white);box(-19,-35,11,3,ink);box(-15,-39,3,11,ink);oval(11,-32,2,2,red);oval(17,-36,2,2,'#46ae81');
      frame(-11,-16,23,17,'#65407e');box(-8,-14,17,12,ink);box(-23,-20,47,3,'#ff7c98');
    });
    at(212,319,()=>{
      house(27,27);tileRoof(31,-25,15,red,clay);frame(-10,-43,21,42,cream);frame(-5,-16,11,15,wood);
      poly([[-14,-41],[0,-54],[14,-41]],ink);poly([[-10,-42],[0,-51],[10,-42]],red);
      oval(0,-33,7,7,ink);oval(0,-33,6,6,white);box(0,-37,1,5,ink);box(0,-33,4,1,ink);
      for(const x of [-23,15]){windowAt(x,-21,8,13);box(x,-6,8,2,red)}
      box(-9,-1,19,2,wood);box(-11,1,23,2,sand);
    });
    at(429,323,()=>{
      house(25,25,'#71c8bc');tileRoof(30,-24,15,'#329d82','#19696a');line(-17,-36,-27,-54,ink,2);
      frame(-20,-45,41,24,wood);frame(-19,-44,39,20,'#ffbc56');oval(-8,-34,8,8,ink);oval(-8,-34,6,6,'#54728c');oval(-8,-34,4,4,ink);oval(-8,-34,1,1,cream);
      frame(2,-41,14,6,cream);box(10,-40,1,4,red);for(const x of [5,13]){oval(x,-30,3,3,ink);oval(x,-30,2,2,'#ece5cf')}
    });
    // Landing stages and crates.
    for(const [x,y] of [[456,335],[137,307]])at(x,y,()=>{
      frame(-8,0,17,33,wood);for(let j=1;j<32;j+=4)box(-7,j,15,3,'#d99456');
      for(const a of [-9,6])for(const b of [6,25]){frame(a,b,4,9,wood);box(a+1,b+1,2,2,cream)}
      frame(-5,3,9,9,'#dd7f3c');line(-4,4,2,10,sand);line(-4,10,2,4,sand);
    });
    flag(293,125);flag(487,247);flag(178,320);
    for(const [x,y] of [[244,239],[152,237],[437,204],[372,259],[280,300],[477,229],[181,154],[392,312]]){
      box(x,y-11,2,12,wood);frame(x-5,y-12,13,6,'#d17e41');box(x-2,y-10,6,1,cream);
    }
  }
  function boat(x,y,trim){at(x,y,()=>{
    oval(0,1,19,3,'#188ea8');box(-18,0,36,1,white);poly([[-16,-6],[17,-6],[10,2],[-10,2]],ink);
    box(-12,-5,25,3,trim);box(-15,-6,31,1,cream);box(0,-33,2,27,ink);
    poly([[-14,-9],[-2,-31],[-2,-9]],white);poly([[3,-27],[14,-9],[3,-9]],cream);poly([[2,-33],[12,-31],[2,-29]],trim);
  })}
  function clouds(x,y){at(x,y,()=>{
    for(const [dx,dy,r] of [[-20,0,11],[-9,-4,14],[6,-7,16],[20,0,10],[29,3,6]]){
      oval(dx,dy+5,r,Math.round(r*.7),'#a4e7e7');oval(dx,dy,r,Math.round(r*.7),'#fffef0');
    }
    box(-29,3,62,4,'#dcf8f2');box(-19,7,43,2,'#94dedf');
  })}
  function walker(t,x,y,X,Y,color) {
    const p=(1+Math.sin(t*.34))/2,step=Math.floor(t*5)%2;
    at(x+(X-x)*p,y+(Y-y)*p,()=>{
      oval(0,0,4,1,'#b88b57');
      box(-2,-3,2,3+step,ink);box(1,-3,2,4-step,ink);
      frame(-3,-8+step,7,6,color);frame(-3,-13+step,7,6,'#ffbd81');
      box(-3,-14+step,7,3,ink);box(-4,-12+step,9,2,color);
      box(Math.cos(t*.34)>0?2:-2,-10+step,1,1,ink);
    });
  }
  const layer=document.createElement('canvas');layer.width=canvas.width;layer.height=canvas.height;
  c.translate(192,246);box(-192,-246,1024,900,'#27b6ca');
  for(let i=0;i<4900;i++){
    const x=rand(1024)-192,y=rand(900)-246;
    box(x,y,rand(9)+2,1,['#42c6d1','#25adbf','#1da9be','#57d2d3'][rand(4)]);
    if(i%7===0)box(x+4,y+2,4,1,'#65d6da');
  }
  world();layer.getContext('2d').drawImage(canvas,0,0);
  function render(t,night){
    c.drawImage(layer,-192,-246);
    const wave=Math.round(1.5*Math.sin(t*2));
    walker(t,285,290,379,291,red);walker(t+4,140,249,174,243,'#4882df');
    walker(t+11,227,139,277,136,gold);walker(t+18,439,244,469,239,'#a680dd');
    boat(77+Math.sin(t*.24)*19,129+wave,red);boat(551+Math.cos(t*.26)*17,334-wave,gold);
    boat(238+Math.sin(t*.15)*24,425+wave,'#e9555c');
    for(const [x,y] of [[39,289],[526,94],[380,382],[106,348],[595,165],[225,54],[495,374]]){
      oval(x,y+wave,5,1,white);box(x-2,y-5+wave,5,6,red);box(x-2,y-3+wave,5,2,white);box(x,y-8+wave,1,4,ink);
    }
    for(let i=0;i<290;i++){
      const x=((i*211)%900)-130,y=((i*137)%800)-190;
      if(((x-320)/311)**2+((y-209)/171)**2<1)continue;
      const l=Math.round(3+3*Math.cos(i*33+t*1.6));
      if(l>2)box(x,y,l,1,'#8fe7e0');if(l===6)box(x+3,y-1,1,3,white);
    }
    for(const [x,y,w] of [[323,157,20],[295,340,25]]){
      for(let j=1;j<w;j+=4){box(x+j,y+Math.floor((j*7+t*23)%15),1,5,white);oval(x+j,y+20+Math.round(Math.sin(j+t*5)),4,2,'#ecfff2')}
    }
    for(const x of [387,400])for(let i=0;i<3;i++){
      const s=(t*.39+i/3)%1;c.globalAlpha=.87*(1-s);oval(x+Math.round(14*s*s),182-Math.round(20*s),2+Math.round(3*s),2+Math.round(2*s),white);
    }
    c.globalAlpha=1;
    for(const [x,y] of [[94,59],[565,85],[23,331],[638,291],[488,411],[169,-12],[73,460],[399,-38]])clouds(x+Math.sin(t*.07+y)*17,y);
    if(night){
      box(-192,-246,1024,900,'rgba(19,22,80,.61)');
      for(const [x,y,w,h] of lights){box(x-192+1,y-246+1,w-2,h-2,gold);box(x-192+1,y-246+1,w-2,2,cream)}
      const end=318+Math.cos(t)*147;
      poly([[318,54],[end,33],[end,76]],'rgba(255,239,144,.23)');oval(318,54,6,5,'#ffed99');
      for(let i=0;i<58;i++){
        const x=80+(i*83)%460,y=110+(i*51)%221;
        if(Math.sin(i+t*1.8)>.35)box(x+Math.sin(i+t)*3,y+Math.cos(i+t)*3,1,2,'#fff999');
      }
    }
    for(const [x,y] of [[109,105],[502,80],[237,69],[591,294],[65,317],[495,365]]){
      for(let i=0;i<3;i++){
        const X=Math.round(x+Math.cos(t*.31+y)*16+i*10),Y=Math.round(y+Math.sin(t*.7)*4+i%2*5);
        const wing=Math.round(Math.sin(t*4+i)*2)-1;
        line(X-4,Y+wing,X,Y,white);line(X,Y,X+4,Y+wing,white);box(X-1,Y+1,3,1,deep);
      }
    }
  }
  return render;
}
