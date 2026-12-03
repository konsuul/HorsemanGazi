/* The yard animates the current roster without advancing incubation or writing the save. */
const PfertRanchYard=(()=>{
 const width=400,height=214,centerX=200,centerY=133;
 const wood=['#504860','#816072','#b58178','#e3aa8d','#ffdbad'];
 const grass=['#7ea789','#94b48b','#a9c497','#bed1a0'];
 const flowers=['#fcd5b7','#ffdf9c','#f8bad1','#ded4f4'];
 const puddles=[[38,126],[170,105],[358,124],[292,167],[98,167],[217,195]];
 const isRain=time=>time%48>=30;
 const ellipse=(ctx,x,y,rx,ry,color)=>{
  ctx.fillStyle=color;
  for(let dy=-ry;dy<=ry;dy++){
   const dx=Math.round(rx*Math.sqrt(1-(dy/ry)**2));
   ctx.fillRect(x-dx,y+dy,2*dx+1,1);
  }
 };
 function block(ctx,color,x,y,w,h){
  ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h);
 }
 function steps(ctx,color,x,y,toX,toY,size=1){
  const count=Math.max(Math.abs(toX-x),Math.abs(toY-y));
  for(let i=0;i<=count;i++){
   const t=count?i/count:0;
   block(ctx,color,x+(toX-x)*t,y+(toY-y)*t,size,size);
  }
 }
 function cloud(ctx,x,y,size,rain){
  const base=rain?'#969ab5':'#efc4cf',light=rain?'#c3bfd0':'#fff0df';
  ellipse(ctx,x+size,y+2,size+8,5,base);
  ellipse(ctx,x+size-4,y,Math.round(size*.65),6,light);
  ellipse(ctx,x+size+5,y+1,9,4,light);
  block(ctx,base,x+8,y+5,size+15,2);
 }
 const fencePoint=(angle,rx,ry,x=centerX,y=centerY)=>[
  Math.round(x+Math.cos(angle)*rx),Math.round(y+Math.sin(angle)*ry)
 ];
 function fence(ctx,start,end,segments,rx,ry,x,y){
  const posts=Array.from({length:segments+1},(_,i)=>fencePoint(start+(end-start)*i/segments,rx,ry,x,y));
  for(let i=1;i<posts.length;i++){
   const [a,b]=posts[i-1],[c,d]=posts[i];
   for(const rail of [5,11]){
    steps(ctx,wood[0],a,b-rail,c,d-rail,3);
    steps(ctx,wood[3],a,b-rail,c,d-rail);
   }
  }
  for(const [px,py] of posts){
   block(ctx,'#536b71',px-1,py,7,2);
   block(ctx,wood[0],px-2,py-16,5,17);
   block(ctx,wood[2],px-2,py-16,3,15);
   block(ctx,wood[4],px-2,py-16,4,1);
  }
 }
 function hay(ctx,x,y){
  ellipse(ctx,x+14,y+17,17,3,'#798175');
  block(ctx,'#835b59',x+2,y,27,17);
  block(ctx,'#d19a63',x+2,y+1,23,15);
  block(ctx,'#f2cf86',x+2,y+1,22,5);
  block(ctx,'#c18759',x+3,y+12,21,3);
  ellipse(ctx,x+25,y+8,5,8,'#875d5b');
  ellipse(ctx,x+24,y+7,4,6,'#efbe71');
  for(let i=0;i<9;i++)block(ctx,i%2?'#ffe0a0':'#ad7354',x+3+(i*7)%17,y+2+(i*3)%12,3+i%4,1);
  for(const dx of [6,17]){
   block(ctx,'#95615e',x+dx,y,2,16);
   block(ctx,'#eed7a7',x+dx,y+1,1,13);
  }
 }
 function shelter(ctx,x,y){
  ellipse(ctx,x+46,y+51,48,8,'#7c8d83');
  block(ctx,wood[0],x+6,y+16,74,34);
  block(ctx,'#5c536b',x+10,y+22,54,25);
  block(ctx,'#737082',x+10,y+23,24,21);
  for(let i=0;i<6;i++)block(ctx,'#51475d',x+11,y+25+i*3,52,1);
  block(ctx,'#716077',x+66,y+18,15,30);
  block(ctx,wood[2],x+68,y+21,12,24);
  for(let i=0;i<8;i++)block(ctx,wood[1],x+68,y+23+i*3,12,1);
  for(const dx of [6,33,63]){
   block(ctx,wood[0],x+dx,y+17,5,34);
   block(ctx,wood[3],x+dx,y+19,2,30);
   block(ctx,wood[4],x+dx,y+44,2,2);
  }
  for(let row=0;row<21;row++){
   const left=x+16-Math.floor(row*.8),right=x+66+Math.floor(row*.92);
   block(ctx,row===20?'#4e435e':'#9787ad',left,y+row,right-left,1);
   block(ctx,row%4===0?'#d8b6cb':row%4===3?'#77678d':'#b39bbe',left+1,y+row,Math.max(1,x+68-left),1);
   if(row%4===1)for(let col=left+6;col<x+64;col+=9)block(ctx,'#c6a8c5',col,y+row,4,1);
   if(row%4===2)for(let col=left+3;col<x+64;col+=9)block(ctx,'#8c769a',col,y+row,2,1);
  }
  block(ctx,'#f2c9cb',x+17,y,48,2);
  block(ctx,'#554960',x,y+20,85,3);
  block(ctx,'#d599aa',x,y+20,68,1);
  for(const dx of [11,37,61])block(ctx,'#e3c483',x+dx,y+22,2,2);
 }
 function tree(ctx,x,y,size){
  ellipse(ctx,x+4,y,Math.round(size*.8),3,'#78978a');
  block(ctx,'#796476',x-2,y-size,5,size);
  block(ctx,'#c0938b',x-2,y-size,2,size-1);
  ellipse(ctx,x,y-size,size,Math.round(size*.65),'#729082');
  ellipse(ctx,x-2,y-size-3,size-2,Math.round(size*.53),'#a8bc92');
  ellipse(ctx,x-5,y-size-5,Math.round(size*.61),Math.round(size*.42),'#c3cda0');
  for(let i=0;i<7;i++){
   const dx=(i*7)%size-Math.floor(size/2),dy=(i*5)%9-4;
   block(ctx,flowers[i%flowers.length],x+dx,y-size+dy,2+i%2,1);
  }
 }
 function paintGround(ctx,rain){
  const sky=rain?['#a9acc6','#bebbd0','#d3c3d0']:['#abc7dd','#bed4df','#e2d8df'];
  sky.forEach((color,i)=>block(ctx,color,0,i*12,width,i===2?height-24:12));
  if(!rain){
   ellipse(ctx,326,18,13,12,'#ffe5a8');
   ellipse(ctx,324,16,10,9,'#fff1c6');
  }
  for(let x=0;x<width;x++){
   const hills=Math.round(34+7*Math.sin(x/28)+4*Math.cos(x/12));
   const field=Math.round(45+5*Math.cos(x/26)+3*Math.sin(x/10));
   block(ctx,rain?'#969bad':'#a6abbc',x,hills,1,height-hills);
   block(ctx,rain?'#839a9a':'#90b09c',x,field,1,height-field);
  }
  block(ctx,'#9ab699',0,66,width,height-66);
  const pastures=rain?['#81999a','#a6aaa1','#9bad91','#a4b899']:['#8ba896','#e1c49e','#b0c499','#becf9d'];
  ellipse(ctx,centerX+3,centerY+4,187,75,pastures[0]);
  ellipse(ctx,centerX,centerY+2,181,73,pastures[1]);
  ellipse(ctx,centerX,centerY,166,64,pastures[2]);
  ellipse(ctx,centerX-3,centerY-2,159,59,pastures[3]);
  for(let i=0;i<880;i++){
   const x=(i*173+Math.floor(i/37)*39)%width,y=52+(i*71+Math.floor(i/9)*7)%162;
   const d=((x-centerX)/181)**2+((y-centerY-2)/73)**2;
   const color=d>.82&&d<1.03?pastures[2]:grass[(i*11+i%7)%grass.length];
   block(ctx,color,x,y,1+i%4,1);
   if(i%9===0&&!(d>.82&&d<1.03)){
    block(ctx,'#819a80',x+1,y-1,1,3);
    block(ctx,flowers[(i/9)%flowers.length],x,y-2,2,1);
   }
  }
  for(const [x,y,size] of [[8,76,19],[36,67,15],[58,58,11],[202,56,13],[223,59,15],[374,67,20],[397,79,18],[5,188,16],[392,190,17]]){
   tree(ctx,x,y,size);
  }
  fence(ctx,Math.PI,2*Math.PI,18,170,65);
  ellipse(ctx,104,92,51,25,'#9ca489');
  ellipse(ctx,104,91,47,22,'#d2c291');
  fence(ctx,Math.PI,2*Math.PI,7,49,24,104,92);
  for(let i=0;i<6;i++){
   const x=77+i%3*26,y=86+Math.floor(i/3)*17;
   ellipse(ctx,x,y,10,4,'#ae8e71');
   ellipse(ctx,x-1,y-1,8,3,'#ebcc94');
  }
  hay(ctx,158,71);hay(ctx,171,65);hay(ctx,251,84);
  shelter(ctx,293,41);
  hay(ctx,309,74);
  if(rain)for(const [x,y] of puddles){
   ellipse(ctx,x,y,11,3,'#839ba0');
   block(ctx,'#adc4cb',x-4,y-1,8,1);
  }
 }
 function layer(w,h){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  return canvas.getContext('2d');
 }
 const grounds=[];
 let foreground;
 const sprites=new Map();
 function sprite(actor){
  const {item,hatched,pose,facing}=actor;
  const key=[item.tier,item.variantId,hatched,pose,facing].join('/');
  if(!sprites.has(key)){
   const ctx=layer(32,24);
   PfertRanchArt.draw(ctx,item,16,12,1,hatched,pose,facing);
   sprites.set(key,ctx.canvas);
  }
  return sprites.get(key);
 }
 const lanes=[
  [204,37,123],[287,40,136],[115,29,142],[234,26,164],[156,24,162],[272,34,110],
  [181,24,143],[193,25,102],[146,19,117],[300,27,157],[72,23,135]
 ];
 const slots=Array.from({length:7},(_,row)=>Array.from({length:23},(_,col)=>[37+col*14,7,108+row*12]))
  .flat().filter(([x,,y])=>((x-centerX)/163)**2+((y-130)/65)**2<.95);
 function actorsAt(data,time,still){
  const foals=data.foals.filter(foal=>!data.missions?.[foal.id]||PfertRanch.availableFoal(data,foal.id));
  const actors=foals.map((item,i)=>{
   const [home,spread,y]=foals.length<=lanes.length?lanes[i]:slots[(i*47)%slots.length];
   const phase=item.id%31*.47+(still?0:time*Math.PI*2/(5+i%6)),move=still?0:Math.sin(phase);
   const stride=still||Math.abs(move)>.92?0:Math.floor(time*9+item.id%13)%6;
   const lift=stride===0||stride===5?0:stride===1||stride===4?3:6;
   return {item,hatched:true,x:Math.round(home+spread*move),y:y+Math.round(move*3),lift,
    pose:lift?1+Number(stride>2):0,facing:Math.cos(phase)<0?-1:1};
  });
  data.eggs.forEach((item,i)=>{
   const tick=still||PfertRanch.isReady(item)?0:Math.floor((time+(item.id%8)*.65)*8)%48;
   actors.push({item,hatched:false,x:77+i%3*26+(tick===1?1:tick===3?-1:0),
    y:86+Math.floor(i/3)*17,lift:tick===2?2:0,pose:0,facing:-1});
  });
  return actors.sort((a,b)=>a.y-b.y);
 }
 function crack(ctx,actor,time,still){
  const {item,x,y}=actor,phase=still?0:(time+item.id*.17)%1.6;
  const long=still||phase<.7||item.clicks>0;
  const top=y-15;
  steps(ctx,'#49344f',x+1,top,x-1,top+5);
  steps(ctx,'#fff2cb',x+2,top,x,top+5);
  if(long){
   steps(ctx,'#49344f',x-1,top+5,x+2,top+7);
   steps(ctx,'#49344f',x+2,top+7,x,top+11);
   steps(ctx,'#fff2cb',x+3,top+7,x+1,top+11);
  }
  if(item.clicks>1)steps(ctx,'#49344f',x-1,top+5,x-6,top+8);
  if(still||phase<.56){
   const drift=still?0:Math.floor(phase*8);
   for(const [dx,dy] of [[-10,-12],[10,-14],[8,-5]]){
    const side=dx<0?-1:1;
    block(ctx,'#a77a79',x+dx+side*drift,y+dy-drift,2,2);
    block(ctx,'#fff1b4',x+dx+side*drift,y+dy-drift,2,1);
   }
  }
 }
 function flightThought(ctx,actor){
  const {x,y,lift,facing}=actor;
  const cx=x+facing*12,cy=y-lift-31;
  const ink='#49405a',paper='#fff5df';
  ellipse(ctx,cx,cy,11,8,ink);
  ellipse(ctx,cx,cy,10,7,paper);
  block(ctx,ink,cx-facing*6,cy+7,4,4);
  block(ctx,paper,cx-facing*6+1,cy+8,2,2);
  block(ctx,ink,cx-facing*9,cy+12,2,2);
  steps(ctx,ink,cx-3,cy+3,cx+3,cy-4,2);
  steps(ctx,'#779eb4',cx-1,cy+1,cx+3,cy-4);
  steps(ctx,'#e3eef4',cx,cy+1,cx+4,cy-4);
  steps(ctx,ink,cx-4,cy,cx-1,cy+3,2);
  steps(ctx,'#ba8348',cx-4,cy,cx-1,cy+3);
 }
 function draw(ctx,data,time,still,selected){
  const rain=isRain(time),index=Number(rain);
  if(!grounds[index]){
   const ground=layer(width,height);
   paintGround(ground,rain);grounds[index]=ground.canvas;
  }
  if(!foreground){
   const front=layer(width,height);
   fence(front,0,Math.PI,19,170,65);
   fence(front,.42,Math.PI,7,49,24,104,92);
   foreground=front.canvas;
  }
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(grounds[index],0,0);
  for(let i=0;i<3;i++){
   const x=still?37+i*130:((37+i*130+time*(rain?5:2))%(width+72))-30;
   cloud(ctx,Math.round(x),10+i%2*9,14+i*4,rain);
  }
  const actors=actorsAt(data,time,still);
  for(const actor of actors){
   const {item,hatched,x,y,lift}=actor,chosen=item.id===selected;
   if(chosen)ellipse(ctx,x,y,hatched?17:11,5,'#ffefb8');
   ellipse(ctx,x+1,y,hatched?12:7,3,lift?'#72847b':'#617871');
   ctx.drawImage(sprite(actor),x-16,y-(hatched?8:9)-12-lift);
  }
  ctx.drawImage(foreground,0,0);
  for(const actor of actors)if(!actor.hatched&&PfertRanch.isReady(actor.item))crack(ctx,actor,time,still);
  if(rain){
   const tick=still?0:Math.floor(time*24);
   block(ctx,'#555b8b1a',0,0,width,height);
   for(let i=0;i<74;i++){
    const x=((i*59-tick*2)%width+width)%width,y=30+(i*43+tick*5)%(height-30);
    steps(ctx,i%3===0?'#f1eef5a1':'#64799885',x,y,x-2,y+4);
   }
   for(const [i,[x,y]] of puddles.entries()){
    const size=2+Math.floor((tick+i*7)%20/4);
    block(ctx,'#c0d4d5',x-size,y,2*size,1);
   }
  }
  const flightIds=new Set(PfertRanch.selectedFoals(data).map(item=>item.id));
  for(const actor of actors)if(actor.hatched&&flightIds.has(actor.item.id))flightThought(ctx,actor);
  return {actors,rain};
 }
 function hit(actors,x,y){
  return actors.findLast(actor=>{
   const half=actor.hatched?15:9,bottom=actor.y-actor.lift;
   return Math.abs(x-actor.x)<=half&&y>=bottom-(actor.hatched?19:18)&&y<=bottom+1;
  });
 }
 return {width,height,isRain,draw,hit};
})();
