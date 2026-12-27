type Ctx=CanvasRenderingContext2D
const ink='#4a1427',g=4700
const flash=new Path2D('M0 -28Q3 -4 21 0Q3 3 0 28Q-3 3 -21 0Q-3 -4 0 -28Z')
const unit=(n:number)=>Math.max(0,Math.min(1,n))
// 喷出时差、初速、落点距中轴、半径。远景先绘制。
const jets=[
 [78,890,276,25],[334,1220,257,27],[186,1520,290,30],
 [400,935,376,33],[140,1140,432,38],[253,1640,385,42],[0,1910,438,46]
]
function sparkle(c:Ctx,x:number,y:number,s:number){
 c.save();c.translate(x,y);c.scale(s,s)
 c.lineWidth=5;c.strokeStyle='#ff9f15';c.stroke(flash);c.fillStyle='#fffeca';c.fill(flash);c.restore()
}
// 两面的浮雕相同，只缓存一张。边缘厚度随旋转投影变化。
let face:HTMLCanvasElement
function mint(){
 face=document.createElement('canvas');face.width=face.height=128
 const c=face.getContext('2d')!
 c.translate(64,64);c.lineJoin=c.lineCap='round'
 function gold(top:string,bottom:string){
  const paint=c.createLinearGradient(-30,-46,24,51)
  paint.addColorStop(0,top);paint.addColorStop(.34,'#fff98b');paint.addColorStop(.42,'#ffcf14');paint.addColorStop(1,bottom)
  return paint
 }
 c.beginPath();c.arc(0,0,58,0,Math.PI*2)
 c.fillStyle=gold('#ffa105','#ff7413');c.fill();c.lineWidth=5;c.strokeStyle='#81270b';c.stroke()
 c.beginPath();c.arc(0,0,44,0,Math.PI*2)
 c.fillStyle='#e27508';c.fill();c.strokeStyle='#ad4807';c.lineWidth=4;c.stroke()
 c.beginPath();c.arc(0,0,53,3.58,4.95);c.strokeStyle='#fffdd0';c.lineWidth=6;c.stroke()
 const star=new Path2D('M0 -38L11 -14L37 -12L18 7L24 31L0 19L-24 31L-18 7L-37 -12L-11 -14Z')
 c.translate(0,4);c.strokeStyle='#8c3408';c.lineWidth=6;c.stroke(star)
 c.translate(0,-6);c.fillStyle=gold('#fffdeb','#ffa108');c.fill(star)
 c.strokeStyle='#fff28a';c.lineWidth=3;c.stroke(star)
 c.fillStyle='#fffbd3';c.fill(new Path2D('M0 -36L0 0L-10 -14ZM0 0L35 -11L11 -13Z'))
}
function coin(c:Ctx,x:number,y:number,r:number,a:number,lean:number){
 if(!face)mint()
 const turn=Math.sin(a),w=Math.abs(Math.cos(a))*60,d=11*Math.abs(turn)
 c.save();c.translate(x,y);c.rotate(lean);c.scale(r/60,r/60)
 c.beginPath();c.ellipse(d,0,w,60,0,-Math.PI/2,Math.PI/2)
 c.ellipse(-d,0,w,60,0,Math.PI/2,Math.PI*1.5);c.closePath()
 c.strokeStyle=ink;c.lineWidth=9;c.stroke();c.fillStyle='#bd4b0a';c.fill()
 if(d>1){
  c.clip();c.fillStyle='#ffbc0d';c.fillRect(-72,-41,144,59)
  c.fillStyle='#ffff93';c.fillRect(-72,-28,144,13)
  c.fillStyle='#a8430b';for(let i=-50;i<60;i+=14)c.fillRect(-72,i,144,4)
 }
 if(w>1){
  c.translate(Math.sign(Math.sin(2*a))*d,0);c.scale(w/60,1);c.drawImage(face,-64,-64)
 }
 c.restore()
}
export function jackpot(c:Ctx,x:number,y:number,ms:number,motion:boolean){
 if(ms<0||ms>=1850)return
 c.save()
 if(motion)c.globalAlpha*=unit((1850-ms)/204)
 for(const side of [-1,1]){
  if(!motion){
   coin(c,512+side*365,y-125,35,.83,-side*.44)
   coin(c,512+side*312,y+50,47,.25,side*.36)
   sparkle(c,512+side*275,y+7,.94);sparkle(c,512+side*409,y-75,.66)
   continue
  }
  for(const [i,[delay,speed,lane,r]] of jets.entries()){
   const age=ms-delay*(1+side*.042)
   if(age<0)continue
   const t=age*.001-.13,v=speed+side*(i%2?79:-71)
   const reach=512+side*lane-x,lip=side*202
   const floor=(lane<300?1164:1310+1.5*r)-r
   const landing=(v+Math.sqrt(v*v+2*g*(floor-y)))/g
   // 鼻翼下方的弧线与抛物线在出口处位置、速度连续。
   const px=(s:number)=>s>=0?reach+(lip-reach)*Math.exp(-2.8*s):
    lip-(lip-side*75)*(s/.13)**2+(reach-lip)*2.8*s*(1+s/.13)
   const py=(s:number)=>s>=0?y-v*s+.5*g*s*s:y-v*s*(1+s/.13)**2
   const cx=x+px(t)
   let cy=py(t),drop=t-landing,up=(g*landing-v)*.39
   if(drop>=0){
    if(drop>2*up/g){drop-=2*up/g;up*=.4}
    cy=floor-Math.max(0,up*drop-.5*g*drop*drop)
   }
   // 接触地面后旋转逐渐衰减，按倾斜轴补偿投影高度，避免侧立时悬空。
   const spin=Math.min(t,landing)+.28*(1-Math.exp(-Math.max(0,t-landing)/.28))
   const a=(spin+.13)*(9+i*.72+side*.82)+2*i+side*.28
   const lean=side*(.35+.37*Math.sin(a*.36)),tilt=Math.abs(Math.sin(a)*Math.sin(lean))
   if(cy>floor-160){
    const close=unit(1-(floor-cy)/160)
    cy+=r*(1-Math.sqrt(1-tilt*tilt)-.18*tilt)*close
    c.save();c.translate(cx,floor+r);c.scale(1,.23)
    c.globalAlpha*=close
    c.beginPath();c.arc(0,0,r*1.12,0,Math.PI*2);c.fillStyle='#3008318f';c.fill();c.restore()
   }
   if(t<.31){
    c.save();c.lineCap='round';c.globalAlpha*=unit((.31-t)*8)*.72
    c.beginPath();c.moveTo(cx,cy)
    for(let j=1;j<=5;j++){const s=Math.max(-.13,t-j*.016);c.lineTo(x+px(s),py(s))}
    c.lineWidth=r*.48;c.strokeStyle='#ff9200';c.stroke()
    c.lineWidth=r*.21;c.strokeStyle='#fff793';c.stroke();c.restore()
   }
   coin(c,cx,cy,r*(.3+.7*unit(age/125)),a,lean)
   const shine=Math.max(0,Math.cos(a*2))**3
   if(shine>.15&&age>100)sparkle(c,cx-r*.56,cy-r*.63,shine*r/47)
   if(drop>=0&&drop<.13)sparkle(c,cx-side*r,floor+r*.47,Math.sin(drop*24)*r/46)
  }
  if(ms<545)sparkle(c,x+side*88,y+7,(.58+.32*Math.sin(ms*.034))*unit((545-ms)/92))
 }
 c.restore()
}
