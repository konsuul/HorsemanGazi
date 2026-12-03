/* Ranch sprites share the flight artwork's upper-left light and cool contact shadows. */
const PfertRanchArt=(()=>{
 const ink='#222336',contact='#262438',mane='#64414c',maneLight='#a97261';
 const shells=[
  {left:[8,6,5,4,3,2,2,1,1,1,1,1,2,2,3,4,6,8],right:[10,12,13,14,15,16,16,17,17,17,17,17,16,16,15,14,12,10]},
  {left:[6,5,4,3,2,2,1,1,0,0,0,1,1,2,2,3,5,7],right:[11,12,13,14,15,15,16,16,17,17,17,16,16,15,15,14,12,10]},
  {left:[8,6,4,3,3,2,1,0,0,0,0,0,1,1,2,3,5,7],right:[10,12,14,14,15,15,16,17,17,17,17,17,16,16,15,14,12,10]},
  {left:[7,7,5,4,3,2,1,1,0,0,0,1,1,2,3,4,6,7],right:[11,11,13,14,15,16,16,17,17,17,17,17,16,15,15,14,12,11]}
 ];
 const foal=[
  '.......##.....................',
  '......#ll#....................',
  '..##..#lm#....................',
  '.#ll###mmw#...................',
  '.#lmmssmmwv#..................',
  '.#lssksmmwwv#.............###.',
  '.#lmmssmmqww#...........##vv#.',
  '#llmmsssmqqww#........##vwvw#.',
  '#lmdmsssmqqww##.######mvwvww#.',
  '.##dqqsmmqqwww##lmmmmssmwvw#..',
  '...##qssmlqwwvlmmmmmmmmssww#..',
  '.....#qsmmlwvmmssmmssmmsmm#...',
  '.....#qsmmlmmssssssmssmmms#...',
  '......#qmmmmssssssssssmmqq#...',
  '......#qqmmsssssssssmmqqqd#...',
  '......##dqqmmmmmmmqqqqqd##....',
  '........################......'
 ];
 const legs=[
  [['#dq#','#dq#','#wm#','####'],['#dq#','#dq#','#wm#','####']],
  [['#dq#.','.#dq#','..#wm','..###'],['..#dq','.#dq#','#wm#.','####.']],
  [['..#dq','.#dq#','#wm#.','####.'],['#dq#.','.#dq#','..#wm','..###']]
 ];
 const flightLegs=[
  [['#dq#','.##.','..##'],['#dq#','##..','###.']],
  [['#dq#','..##','.##.'],['#dq#','.##.','...#']],
  [['#dq#','.###','##..'],['#dq#','##..','.##.']]
 ];
 const flightFrames=new Map();
 const markings=[
  ['.hh.','hmmq','hmmq','.qq.'],
  ['hhhq','h..q','h..q','mqqq'],
  ['..h..','.h.q.','h.m.q','.m.q.','..q..'],
  ['..h..','..h..','hhmqq','..q..','..q..']
 ];
 const collars=['#b89269','#8da8aa','#b78ea9','#ddbb7e'];
 function mix(a,b,ratio){
  const channel=shift=>Math.round(((parseInt(a.slice(1),16)>>shift)&255)*(1-ratio)+((parseInt(b.slice(1),16)>>shift)&255)*ratio);
  return '#'+[16,8,0].map(shift=>channel(shift).toString(16).padStart(2,'0')).join('');
 }
 function pixels(ctx,rows,x,y,palette){
  for(let row=0;row<rows.length;row++)for(let col=0;col<rows[row].length;col++){
   const color=palette[rows[row][col]];
   if(color){ctx.fillStyle=color;ctx.fillRect(x+col,y+row,1,1)}
  }
 }
 function egg(ctx,rarity,colors){
  const {left,right}=shells[rarity];
  const rim=mix(ink,colors.shade,.62),penumbra=mix(colors.shade,colors.shell,.43);
  for(let y=0;y<18;y++){
   const a=left[y],b=right[y],w=b-a+1;
   ctx.fillStyle=ink;ctx.fillRect(a,y,w,1);
   if(y===0||y===17||w<4)continue;
   ctx.fillStyle=rim;ctx.fillRect(a+1,y,w-2,1);
   if(w>=5&&y<16){
    const start=Math.max(a+2,left[y-1]+1),end=Math.min(b-2,right[y-1]-1);
    if(end<start)continue;
    ctx.fillStyle=y<12?colors.shell:penumbra;ctx.fillRect(start,y,end-start+1,1);
    if(y<9){ctx.fillStyle=colors.light;ctx.fillRect(start,y,y<5?Math.min(4,end-start+1):1,1)}
    if(y>4){ctx.fillStyle=y>12?colors.shade:penumbra;ctx.fillRect(end,y,1,1)}
   }
  }
  ctx.fillStyle=colors.light;ctx.fillRect(rarity===1?6:7,3,3,1);
  ctx.fillStyle=mix(colors.light,colors.shell,.36);ctx.fillRect(5,6,2,2);
  ctx.fillStyle=collars[rarity];ctx.fillRect(7,16,3+rarity,1);
 }
 function draw(ctx,item,x,y,scale=1,hatched=false,pose=0,facing=-1){
  const {palette,pattern}=PfertRanch.traits(item),colors=PfertRanch.palettes[palette];
  const rarity=(PfertRanch.tierOf(item.tier)?.glyph||1)-1;
  const mid=mix(colors.light,colors.shell,.49),deep=mix(colors.shade,ink,.47);
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(scale,scale);
  if(hatched){
   ctx.scale(-facing,1);
   const fur={'#':ink,l:colors.light,m:mid,s:colors.shell,q:colors.shade,d:deep,w:mane,v:maneLight,k:'#322537'};
   const far={...fur,d:ink,q:deep,w:deep,m:colors.shade};
   pixels(ctx,legs[pose][1],-5,4,far);
   pixels(ctx,legs[pose][0],7,4,far);
   pixels(ctx,legs[pose][0],-9,5,fur);
   pixels(ctx,legs[pose][1],5,5,fur);
   pixels(ctx,foal,-15,-11,fur);
   pixels(ctx,['.ll.','lmm.','..m.'],0,-1,fur);
   pixels(ctx,['..v','vw.','.w.'],-5,-6,fur);
   ctx.fillStyle='#ffeed4';ctx.fillRect(-10,-6,1,1);
   pixels(ctx,markings[pattern],2,0,{h:colors.shade,m:mix(colors.shade,colors.shell,.37),q:deep});
  }else{
   ctx.translate(-9,-9);
   egg(ctx,rarity,colors);
   pixels(ctx,markings[pattern],7,8,{h:colors.shade,m:mix(colors.shade,colors.shell,.34),q:deep});
   ctx.fillStyle=contact;ctx.fillRect(6,17,7,1);
  }
  ctx.restore();
 }
 function flightPixels(ctx,colors,pattern,pose){
  const mid=mix(colors.light,colors.shell,.49),deep=mix(colors.shade,ink,.47);
  const fur={'#':ink,l:colors.light,m:mid,s:colors.shell,q:colors.shade,d:deep,w:mane,v:maneLight,k:'#322537'};
  const far={...fur,d:ink,q:deep,w:deep,m:colors.shade};
  ctx.save();ctx.scale(-1,1);
  pixels(ctx,flightLegs[pose][1],-5,4,far);
  pixels(ctx,flightLegs[pose][0],8,4,far);
  pixels(ctx,flightLegs[pose][0],-9,5,fur);
  pixels(ctx,flightLegs[pose][1],5,5,fur);
  pixels(ctx,foal,-15,-11,fur);
  pixels(ctx,markings[pattern],2,0,{h:colors.shade,m:mix(colors.shade,colors.shell,.37),q:deep});
  pixels(ctx,['..v','vw.','.w.'],-5,-6,fur);
  ctx.fillStyle='#ffeed4';ctx.fillRect(-10,-6,1,1);
  ctx.restore();
 }
 function drawFlight(ctx,item,x,y,pose=0,scale=1){
  const {palette,pattern}=PfertRanch.traits(item),colors=PfertRanch.palettes[palette];
  const frame=Number.isInteger(pose)&&pose>=0&&pose<3?pose:0;
  const key=`${palette}:${pattern}:${frame}`;
  let sprite=flightFrames.get(key);
  if(!sprite&&typeof document!=='undefined'&&typeof ctx.drawImage==='function'){
   const canvas=document.createElement('canvas');canvas.width=32;canvas.height=24;
   const paint=canvas.getContext?.('2d');
   if(paint?.fillRect){paint.translate(16,12);flightPixels(paint,colors,pattern,frame);sprite=canvas;flightFrames.set(key,sprite);}
  }
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(scale,scale);
  if(sprite){ctx.imageSmoothingEnabled=false;ctx.drawImage(sprite,-16,-12);}
  else flightPixels(ctx,colors,pattern,frame);
  ctx.restore();
 }
 const shotFrames=new Map();
 const shotPixels={
  pearl:['...###...','..#sss#..','.#sslls#.','.#sslls#.','.#sssss#.','..#sss#..','...###...'],
  bolt:['.............','..#########..','##ssssssss##.','#ssslllllsss#','##ssssssss##.','..#########..','.............'],
  diamond:['....##....','...#ss#...','..#slls#..','.#slllls#.','..#ssss#..','...#ss#...','....##....'],
  cross:['...####...','...#ss#...','.###ss###.','#sssllsss#','#sssllsss#','.###ss###.','...#ss#...','...####...']
 };
 function drawFlightShot(ctx,shot){
  const rows=shotPixels[shot.foalShot],{shell,light}=shot.colors;
  const x=Math.round(shot.x-rows[0].length/2),y=Math.round(shot.y-rows.length/2);
  const key=shot.foalShot+shell;
  let sprite=shotFrames.get(key);
  if(!sprite&&typeof document!=='undefined'&&typeof ctx.drawImage==='function'){
   const canvas=document.createElement('canvas');
   canvas.width=rows[0].length;canvas.height=rows.length;
   const paint=canvas.getContext?.('2d');
   if(paint?.fillRect){
    pixels(paint,rows,0,0,{'#':ink,s:shell,l:light});
    sprite=canvas;shotFrames.set(key,sprite);
   }
  }
  if(sprite)ctx.drawImage(sprite,x,y);
  else pixels(ctx,rows,x,y,{'#':ink,s:shell,l:light});
 }
 function carrierGlow(ctx,enemy){
  const x=Math.round(enemy.x),y=Math.round(enemy.y);
  for(const [reach,color] of [[15,'#ffc56e42'],[10,'#ffd48266'],[5,'#ffecab99']]){
   const rx=Math.ceil(enemy.w/2)+reach,ry=Math.ceil(enemy.h/2)+reach;
   ctx.fillStyle=color;
   for(let dy=-ry;dy<=ry;dy+=3){
    const dx=Math.round(rx*Math.sqrt(1-(dy/ry)**2));
    ctx.fillRect(x-dx,y+dy,dx*2+1,Math.min(3,ry-dy+1));
   }
  }
 }
 function collectedBadge(ctx,item){
  ctx.fillStyle='#806358';ctx.fillRect(316,17,27,29);
  ctx.fillStyle='#253449';ctx.fillRect(317,18,25,27);
  draw(ctx,item,329,31);
  ctx.fillStyle='#d5ecaa';
  ctx.fillRect(332,40,2,2);ctx.fillRect(334,42,2,2);
  ctx.fillRect(336,40,2,2);ctx.fillRect(338,38,2,2);
 }
 return {draw,drawFlight,drawFlightShot,carrierGlow,collectedBadge};
})();
