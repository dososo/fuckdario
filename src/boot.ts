type Ctx=CanvasRenderingContext2D
const ink='#200c32'
const sole='M0 -97C45 -97 66 -73 66 -37L56 55Q53 92 25 96L-32 96Q-62 91 -62 55L-57 32L-68 -25C-72 -69 -53 -97 0 -97Z'
const upper='M0 -88C41 -88 58 -67 58 -37L48 11L54 56Q55 79 25 81H-23Q-49 81 -52 55L-47 21L-59 -31Q-62 -88 0 -88Z'
function paint(c:Ctx,d:string,color:string,width=0,edge=ink){
 const p=new Path2D(d)
 c.fillStyle=color;c.fill(p)
 if(width){c.strokeStyle=edge;c.lineWidth=width;c.stroke(p)}
}

export function boot(c:Ctx,size:number,k=0){
 // 脚背随踢腿转正，足尖、后跟、小腿绕脚踝的投影各有偏移。
 const turn=(1-k)*1.15,s=Math.sin(turn),w=.68+.32*Math.cos(turn)
 const a=49*s,h=123+1677*(1-(1-k)**4)
 c.save();c.scale(size/200,size/200);c.lineCap='round';c.lineJoin='round'
 c.save();c.transform(w,0,-.03*s,1,-21*s,0)
 paint(c,sole,'#fff4b9',7)
 paint(c,'M-56 -69Q-16 -109 39 -80L49 1L45 78L24 92H-25Q-58 88 -58 54L-37 67L-47 23Q-70 -42 -56 -69Z','#f7a02c')
 paint(c,'M-56 -60Q-50 -86 -11 -89L24 -78L16 53L-34 59L-43 23L-54 -8Z','#44248e',4)
 paint(c,'M-42 -59L-21 -61L-30 -24L-4 -31L-42 17L-34 -12L-48 -6Z','#ffc335',4)
 paint(c,'M-65 -40L-56 -46L-59 -33L-65 -29ZM-64 -21L-55 -26L-53 -16L-63 -11ZM-61 -5L-53 -8L-50 1L-59 6ZM-54 37L-45 44L-48 53L-60 46ZM-60 57L-45 64L-43 73L-57 68Z',ink)
 c.restore()
 c.save();c.transform(w,0,.15*s,1,20*s,-3)
 paint(c,upper,'#3f3dd8',5)
 paint(c,'M-25 -25L-56 -36L-43 26L-46 56L1 57Z','#311773')
 paint(c,'M47 -42L44 33L23 57L16 18L34 -16Z','#8364ff')
 paint(c,'M-57 -41Q-23 -87 56 -41L47 -23Q-4 -58 -50 -24Z','#191539',4)
 paint(c,'M-58 -45C-57 -102 55 -103 57 -46L46 -31Q0 -53 -47 -32Z','#ffb622',5)
 paint(c,'M-49 -50Q-37 -88 21 -79L4 -72L20 -70L-17 -63Z','#fff28a')
 paint(c,'M-38 -64L-31 -70M-20 -74L-18 -74','#fff',5,'#fff')
 paint(c,'M-29 -38Q0 -48 28 -38L37 23Q0 36 -36 22Z','#271452',4)
 paint(c,'M-50 -24L-35 -32L-21 -14L-34 -16L-22 19L-49 -6L-37 -4ZM36 -33L47 -25L37 -2L46 -6L26 14Z','#ffbb24',3)
 for(let i=0;i<3;i++){
  c.save();c.translate(0,i*19-28);c.scale(1+i*.08,1)
  paint(c,'M-26 -8L22 2Q32 6 23 13L-26 3Q-31 -3 -26 -8Z','#aaa4ff',3)
  paint(c,'M-24 4L22 -10Q30 -8 26 0L-20 14Q-31 14 -24 4Z','#fffae9',3)
  c.restore()
 }
 c.restore()
 c.save();c.translate(a,44)
 paint(c,`M${-47-13*s} -3Q${-75-28*s} 39 -35 39L-17 35L-8 6Z`,'#4230a3',5)
 paint(c,'M-55 -12Q-45 -30 2 -29Q40 -28 55 -10L53 13Q49 40 5 41Q-53 40 -56 19Z','#ffad19',6)
 paint(c,'M-51 8Q-7 30 48 8L43 20Q0 50 -47 21Z','#ac331d')
 paint(c,'M-48 -12Q-23 -30 17 -23L-18 -18L-11 -15Z','#fff298')
 paint(c,'M-47 -4Q0 -28 46 -6L37 22H-38Z','#240c36',4)
 c.transform(1,0,.39*s,1,0,0)
 // 近大远小的裤腿从屏幕下方接入，图标末端收成速度线。
 paint(c,`M-36 3Q0 -20 36 3L43 28L37 43L${35+h*.14} ${h-19}L${11+h*.08} ${h-39}L7 ${h}L-5 ${h-27}L${-19-h*.13} ${h-1}L${-37-h*.14} ${h-40}L-38 38L-44 21Z`,'#342779',7)
 paint(c,`M-31 10L23 1L38 24L7 36L23 39L-11 62L4 ${h-30}L${-18-h*.11} ${h-17}L-32 42L-8 24L-34 25Z`,'#4b4ac6')
 paint(c,`M18 5L31 8L36 27L27 40L${28+h*.13} ${h-50}L${15+h*.09} ${h-62}L14 45L29 27Z`,'#ffb429')
 paint(c,'M-27 14L9 1L-3 13L14 13L-32 23ZM-28 39L-11 31L-25 65Z','#9886ff')
 c.restore();c.restore()
}
