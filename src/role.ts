declare global {const __PRIVATE_ROLE__:boolean}
export type Ctx=CanvasRenderingContext2D
export function surface(w=1024,h=1536){
 const c=document.createElement('canvas');c.width=w;c.height=h
 return c.getContext('2d')!
}
export async function loadImage(url:string){
 const img=new Image()
 img.src=url
 try{await img.decode()}catch{
  // 首次预加载遇到网络中断时，只重取一次，不重复创建舞台。
  await new Promise(resolve=>setTimeout(resolve,450))
  img.src=url+'?retry=1'
  await img.decode()
 }
 return img
}
export const local=__PRIVATE_ROLE__
export const artwork=local?'/pack/':'/art/'
const path=(d:string)=>new Path2D(d)
export const lens=path(local?
 'M329 528Q418 497 497 541C505 590 473 633 405 624Q330 618 329 528ZM551 540Q625 501 712 513Q718 606 633 619Q549 623 551 540Z':
 'M168 460 Q205 405 417 435 Q485 469 447 567 Q420 653 239 627 Q161 625 168 460ZM565 458 Q617 407 825 438 Q880 475 837 587 Q824 662 623 621 Q545 612 565 458Z')
// 镜框挖孔、镜片判定和玻璃裁剪共用同一条内沿。
export const panes=(local?[
 'M345 541C354 513 466 528 487 551C500 583 459 632 388 613Q344 603 345 541Z',
 'M561 549C570 529 691 503 700 525Q708 590 652 606C592 625 553 584 561 549Z'
]:[
 'M191 470Q223 411 412 447Q481 470 437 570Q398 653 235 622Q181 615 191 470Z',
 'M579 476Q614 420 807 446Q860 467 833 570Q809 649 636 619Q567 605 579 476Z'
]).map(path)
const frame=path(local?
 'M287 461L321 513Q425 501 498 533L544 533Q631 498 725 499L741 462L733 524L721 531C718 636 557 670 542 563Q520 545 508 566C490 669 319 645 316 543L304 526Z':
 'M109 465L147 458Q164 396 377 412Q474 410 479 482Q512 470 549 483Q560 388 815 416Q870 419 884 459L920 463L920 523L880 527Q866 667 734 654Q568 670 549 530Q518 494 480 526Q461 667 311 657Q158 670 153 525L108 520Z')
for(const pane of panes)frame.addPath(pane)
const head=path(local?
 'M189 50H840V469L785 491C784 533 751 616 726 618C701 749 622 820 508 825Q360 820 309 621Q257 610 242 508L189 495Z':
 'M20 414L89 393C-75 222 128 8 281 143Q248 49 343 30Q260 178 421 52C556 -39 664 72 624 130Q700 108 718 164C886 -18 1080 202 942 397L989 405L966 437L1017 491L979 508L1009 532L965 546L1020 590L976 621L1008 696L975 668Q954 810 698 838L484 844Q105 848 50 675L16 697L46 608L4 589L56 550L16 536L48 502L3 489L49 432Z')
const coat=path(local?
 'M344 622C224 672 226 834 327 941Q309 982 311 1031L274 1096L291 1140L268 1158Q284 1182 508 1181Q736 1184 729 1159L709 1139L727 1099L683 1015L674 939C763 827 787 692 668 620Z':
 'M342 792L248 932Q240 1002 327 1053L243 1188Q268 1250 512 1246Q751 1239 743 1174L666 1050Q736 1029 743 939L640 803Z')
const base=path(local?
 'M177 1175C175 1104 816 1103 822 1171L825 1266C815 1339 171 1330 176 1264Z':
 'M152 1234Q158 1176 412 1174L683 1170Q839 1181 836 1261L862 1345Q836 1444 455 1424Q116 1414 126 1340Z')
export function cut(c:Ctx,mask:Path2D,source:CanvasImageSource,rule:CanvasFillRule='nonzero'){
 c.save();c.clip(mask,rule);c.drawImage(source,0,0,1024,1536);c.restore()
}
export function rig(source:HTMLImageElement){
 let clip=head
 const fringe=surface(1024,376),skull=surface(1024,880),body=surface(),stone=surface(),rim=surface(1024,700)
 cut(fringe,path(local?'M333 231Q411 119 510 152Q621 130 673 211L649 269L607 283L559 259L522 307L467 299L424 292L384 266Z':'M298 158Q459 19 604 101L653 211L572 229L531 368L452 366L401 322L302 239Z'),source)
 cut(skull,head,source);cut(body,coat,source);cut(stone,base,source);cut(rim,frame,source,'evenodd')
 if(local){
  // 黄色月面与头发墨线分离，只在初始化读一次。脸和耳廓不参与抠色。
  const f=skull.getImageData(0,0,1024,498)
  for(let i=0;i<f.data.length;i+=4){
   const x=i/4%1024,y=Math.floor(i/4096)
   if(y>245&&x>302&&x<719||y>456&&x>245&&x<780)continue
   const r=f.data[i],g=f.data[i+1],b=f.data[i+2]
   if(r>199&&g>126&&g>b*1.75 || y<300&&b>64&&b>g*1.2 || y<220&&r>205&&g<136&&b>46 || y<168&&(x<260||x>739) || y<328&&x<211)f.data[i+3]=0
  }
  // 去掉没有连到卷发的月缘散点。
  const seen=new Uint8Array(1024*498),stack=new Int32Array(seen.length)
  let end=1;stack[0]=400*1024+512;seen[stack[0]]=1
  for(let i=0;i<end;i++)for(const n of [stack[i]-1,stack[i]+1,stack[i]-1024,stack[i]+1024]){
   if(!seen[n]&&f.data[n*4+3]>90){seen[n]=1;stack[end++]=n}
  }
  for(let i=0;i<seen.length;i++)if(!seen[i])f.data[i*4+3]=0
  // 取实际发梢和耳廓的左右边缘，避免密集泼墨越过月面。
  clip=new Path2D()
  const right:number[][]=[]
  for(let y=56;y<498;y+=3){
   const row=seen.subarray(y*1024,(y+1)*1024),first=row.indexOf(1)
   if(first===-1)continue
   clip.lineTo(first,y);right.push([row.lastIndexOf(1),y])
  }
  clip.bezierCurveTo(257,610,303,620,309,621)
  clip.quadraticCurveTo(360,820,508,825)
  clip.bezierCurveTo(622,820,701,749,726,618)
  clip.bezierCurveTo(751,616,784,533,785,491)
  for(const [x,y] of right.reverse())clip.lineTo(x,y)
  clip.closePath()
  skull.putImageData(f,0,0)
 }
 // 衣领被下巴挡住的部分沿交领补齐；膝盖和石台固定在同一条线上。
 body.save();body.clip(coat);const lapel=body.createLinearGradient(320,715,710,727)
 lapel.addColorStop(0,'#142c2d');lapel.addColorStop(.25,'#1f4b35');lapel.addColorStop(.5,'#091821');lapel.addColorStop(1,'#1e4639')
 body.fillStyle=lapel;body.fill(head)
 body.strokeStyle='#e4a526';body.lineWidth=11;body.stroke(path('M306 694Q308 638 371 618M670 625Q714 674 713 710'))
 body.strokeStyle='#da9f30';body.lineWidth=13;body.stroke(path('M345 675L516 833L679 685'))
 body.strokeStyle='#eee0bc';body.lineWidth=18;body.stroke(path('M370 665L511 800L670 664'));body.restore()
 // 沿镜架法线取两侧肤色补底，在鼻梁支点旋转时露出。
 const mask=surface(1024,700);mask.fill(frame,'evenodd');mask.lineWidth=4;mask.stroke(frame)
 const m=mask.getImageData(0,0,1024,700).data,d=skull.getImageData(0,0,1024,700),original=d.data.slice()
 for(let y=395;y<679;y++)for(let x=96;x<936;x++){
  const i=(y*1024+x)*4;if(m[i+3]<80)continue
  let a=0,b=0
  for(let j=1;j<80&&!a;j++)for(const delta of [4096,4,4100,4092]){
    const l=i-delta*j,h=i+delta*j
    if(!m[l+3]&&!m[h+3]){a=l;b=h;break}
  }
  if(a)for(let j=0;j<3;j++)d.data[i+j]=(original[a+j]+original[b+j])*.5
 }
 skull.putImageData(d,0,0)
 return {fringe:fringe.canvas,skull:skull.canvas,body:body.canvas,stone:stone.canvas,rim:rim.canvas,head:clip,coat,base}
}
export type Rig=ReturnType<typeof rig>
export function faceAct(c:Ctx,blink:number,peek:number,strength:number,sweat:number,flinch=0,cry=0,closed:number[]=[]){
 c.save()
 const eyes=local?[[419,555,54,19],[615,554,46,12]]:[[338,524,108,53],[670,516,94,50]]
 for(const [i,[x,y,w,h]] of eyes.entries()){
  if(closed[i])continue
  c.save();c.translate(x,y);c.rotate(i?-.07:.07)
  const lid=blink*(flinch&&(i===0?1:-1)===flinch?.28:1)
  if(lid>.02){
   c.beginPath();c.ellipse(0,0,w+4,h+6,0,0,Math.PI*2);c.clip()
   const g=c.createLinearGradient(0,-h,0,h);g.addColorStop(0,local?'#743325':'#b43e24');g.addColorStop(1,local?'#f89b68':'#ff9940')
   c.fillStyle=g;c.fillRect(-w-6,-h-6,2*w+12,(2*h+12)*lid)
   const line=-h+lid*(h+3)
   c.strokeStyle='#39121c';c.lineWidth=5
   c.beginPath();c.moveTo(-w,line-5);c.quadraticCurveTo(0,line+11,w,line-3);c.stroke()
   c.strokeStyle='#8f4336';c.lineWidth=2.5
   c.beginPath();c.moveTo(-w*.88,line-11);c.quadraticCurveTo(-7,line-3,w*.85,line-12);c.stroke()
  }else if(peek>.01){
   c.beginPath();c.ellipse(0,0,w*.82,h*.76,0,0,Math.PI*2);c.clip()
   const sclera=c.createLinearGradient(0,-h,0,h)
   sclera.addColorStop(0,'#632f23');sclera.addColorStop(.43,'#d09a78');sclera.addColorStop(1,'#ffe4ce')
   c.fillStyle=sclera;c.fillRect(-w,-h,w*2,h*2)
   c.translate((-0.57+peek*.88)*w,0);c.fillStyle='#371319';c.beginPath();c.arc(0,0,h*.9,0,Math.PI*2);c.fill()
   c.fillStyle='#100b18';c.beginPath();c.arc(0,0,h*.58,0,Math.PI*2);c.fill();c.fillStyle='white';c.beginPath();c.arc(-4,-4,3,0,Math.PI*2);c.fill()
  }
  c.restore()
 }
 if(cry>.045){
  c.save();c.translate(local?520:516,local?727:669);c.rotate(-.06)
  c.scale(.98+.17*cry,.22+cry)
  const mouth=path('M-68 0C-52 -37 -22 -26 0 -31Q57 -42 67 -6C73 31 29 42 0 41Q-67 45 -68 0Z')
  const shade=c.createLinearGradient(0,-27,0,38)
  shade.addColorStop(0,'#1e0918');shade.addColorStop(1,'#71202c')
  c.fillStyle=shade;c.strokeStyle='#611e23';c.lineWidth=6
  c.fill(mouth);c.stroke(mouth);c.clip(mouth)
  c.fillStyle='#fff5d9';c.fill(path('M-66 -45H70V-23Q30 -7 -9 -15Q-40 -12 -66 -10Z'))
  c.fillStyle='#dd5360';c.fill(path('M-48 49Q-36 12 -6 24Q24 10 51 42Z'))
  c.fillStyle='#ff9b89';c.fill(path('M-33 32Q-28 22 -12 26Q-26 27 -33 32Z'))
  c.restore()
 }else if(strength>.15){
  c.save();c.translate(local?554:536,local?731:670);c.rotate(-.17)
  const open=Math.min(1.3,strength-.15)
  c.scale(.62+.4*open,open)
  c.fillStyle='#39101b';c.strokeStyle='#782820';c.lineWidth=2.5
  const lip=path('M-33 1Q-10 -6 1 -5C14 -4 17 -13 29 -6Q34 0 22 8Q6 15 -11 6Z')
  c.fill(lip);c.stroke(lip);c.clip(lip)
  c.fillStyle='#d96156';c.fill(path('M-14 10Q3 0 19 8L24 16L-14 16Z'));c.restore()
 }
 for(let n=0;n<Math.max(sweat,cry>.28?3:0);n++){
  c.save();c.translate(336+310*(n%2)+n*6,392+41*n);c.scale(.82,.82);c.fillStyle='#e6ffff';c.strokeStyle='#471b47';c.lineWidth=4
  const drop=path('M0 -30C0 -18 -23 13 0 17C18 15 5 2 0 -30Z');c.fill(drop);c.stroke(drop);c.restore()
 }
 c.restore()
}
