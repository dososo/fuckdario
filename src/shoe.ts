type Ctx=CanvasRenderingContext2D
const ink='#300d28'
const outline='M0 -95C33 -95 49 -74 49 -45C49 -13 36 5 36 31C36 54 43 95 0 95C-43 95 -36 54 -36 31C-36 5 -49 -13 -49 -45C-49 -74 -33 -95 0 -95Z'
const star='M0 -14L4 -5L15 -4L7 3L9 14L0 8L-9 14L-7 3L-15 -4L-4 -5Z'
function line(c:Ctx,p:Path2D,color:string,w:number){
 c.strokeStyle=color;c.lineWidth=w;c.stroke(p)
}
function tread(c:Ctx,print:boolean){
 const blocks=new Path2D()
 for(const y of [-88,-69,-50,-31,21,40,59]){
  for(const side of [-1,1])blocks.addPath(new Path2D('M3 13L48 -6V7L3 26Z'),{a:side,f:y})
 }
 blocks.addPath(new Path2D(star),{f:10})
 c.save();c.scale(.84,.92)
 const edge=new Path2D(outline)
 line(c,edge,print?'#8e0935b0':'#ffce54',6)
 c.clip(edge)
 if(!print){c.save();c.translate(0,3);line(c,blocks,'#550b28',5);c.restore()}
 c.fillStyle=print?'#860d30c9':'#ff9132';c.fill(blocks)
 if(!print)line(c,blocks,'#ffed87',2)
 c.restore()
}

export function sole(c:Ctx,size:number){
 c.save();c.scale(size/200,size/200);c.lineJoin='round'
 c.fillStyle='#b70a341f';c.fill(new Path2D(outline))
 tread(c,true);c.restore()
}

// 鞋底两面绕长轴翻转，鞋带沿弧线抬高，侧视时仍保留厚度。
export function shoe(c:Ctx,size:number,flip=0){
 const angle=.22+Math.max(0,Math.min(1,flip))*(Math.PI-.30)
 const x=Math.cos(angle),z=Math.sin(angle),depth=12*z,w=Math.abs(x)
 const base=new Path2D(outline)
 c.save();c.scale(size/200,size/200);c.lineCap='round';c.lineJoin='round'
 function band(){
  const path=new Path2D()
  path.moveTo(depth-37*x,18);path.bezierCurveTo(43*z-39*x,-15,34*z-10*x,-29,14*z,-49)
  path.bezierCurveTo(34*z+10*x,-29,43*z+39*x,-15,depth+37*x,18)
  if(x>0){
   c.save();c.translate(depth,0);c.scale(w,1);c.clip(base)
   line(c,new Path2D('M-37 25Q-29 -15 2 -39Q32 -12 39 30'),'#7d052bae',31)
   c.restore()
  }
  line(c,path,ink,26);line(c,path,'#ffae22',19);line(c,path,'#ffed86',16)
  line(c,path,'#00524d',13);line(c,path,'#03c9ac',9)
  c.save();c.translate(-2,-2);line(c,path,'#a2ffdf',3);c.restore()
  if(x>0)for(const side of [-1,1]){
   c.save();c.translate(depth+37*x*side,18);c.scale(Math.min(1,x*3),1)
   const rivet=new Path2D()
   rivet.arc(0,0,7,0,Math.PI*2)
   line(c,rivet,'#6e2b1e',4);c.fillStyle='#ffc533';c.fill(rivet)
   c.translate(-2,-2);c.fillStyle='#fffda2';c.scale(.5,.5);c.fill(rivet);c.restore()
  }
 }
 if(x<0)band()
 const wall=new Path2D()
 for(const side of [-1,1])wall.addPath(base,{a:w,e:side*depth})
 wall.roundRect(-depth,-95,2*depth,190,5*z)
 line(c,wall,ink,7);c.fillStyle='#ae0c33';c.fill(wall)
 c.save();c.clip(wall)
 const stripe=new Path2D()
 stripe.addPath(new Path2D('M0 -95C-33 -95 -49 -74 -49 -45C-49 -13 -36 5 -36 31C-36 54 -43 95 0 95'),{a:x,e:3*z})
 c.fillStyle='#5d0d28'
 for(let y=-80;y<=80;y+=16)c.fillRect(-60,y,120,4)
 line(c,stripe,'#750522',14*z);line(c,stripe,'#ffb51d',9*z);line(c,stripe,'#ffef93',3*z)
 c.restore()
 if(w>.012){
  c.save();c.translate(x>0?depth:-depth,0);c.scale(w,1)
  const rubber=c.createLinearGradient(-26,-92,28,82)
  rubber.addColorStop(0,x>0?'#ff6d27':'#e12b2f')
  rubber.addColorStop(.43,x>0?'#ff282e':'#9c1034')
  rubber.addColorStop(1,x>0?'#ae0737':'#630d2f')
  c.fillStyle=rubber;c.fill(base);line(c,base,ink,5)
  if(x>0){
   c.scale(.86,.93);line(c,base,'#8b112d',9);line(c,base,'#ffc33a',5)
   line(c,new Path2D('M-40 -70Q-31 -92 -5 -93M6 -93L14 -92'),'#fff5b4',6)
   c.fillStyle='#fb4429'
   c.fill(new Path2D('M-21 -8Q12 9 18 62L23 51Q26 87 -15 81Q-35 70 -26 38L-23 45Z'))
   c.fillStyle='#ff8843'
   c.fill(new Path2D('M-41 -46Q-41 -86 1 -84Q-21 -81 -27 -63L-13 -69Z'))
   line(c,new Path2D('M-31 -73L-24 -79M-16 -81L-15 -81M-21 60Q-19 70 -10 73'),'#fffed1',5)
   c.translate(0,48)
   const badge=new Path2D(star)
   line(c,badge,'#790e2a',6);c.fillStyle='#ffbc26';c.fill(badge)
   line(c,badge,'#fff49a',2)
  }else tread(c,false)
  c.restore()
 }
 if(x>=0)band()
 c.restore()
}
