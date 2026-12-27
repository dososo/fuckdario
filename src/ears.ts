type Ctx=CanvasRenderingContext2D
const ink='#2c0b2e'
const edge=new Path2D('M288 472C293 525 309 571 313 620C213 605 151 515 92 545C44 576 17 513 36 440C53 385 60 304 111 304C188 304 266 389 288 472Z')
const fold=new Path2D('M287 475C250 414 209 401 169 435C133 467 152 525 84 550L-10 590V265H240Z')
function paint(c:Ctx,d:Path2D|string,fill:string|CanvasGradient,width=0,color=ink){
 const p=typeof d==='string'?new Path2D(d):d
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(width){c.lineWidth=width;c.strokeStyle=color;c.stroke(p)}
}
function band(c:Ctx,x:number,y:number,u:number,v:number,colors:string[]){
 const g=c.createLinearGradient(x,y,u,v)
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
 return g
}
function jewel(c:Ctx,lit:boolean){
 c.lineJoin='round';c.lineCap='round'
 const gold=band(c,-24,-26,21,31,['#fffccb','#ffb414','#fffa72','#ea7200','#ffcd22'])
 paint(c,'M-7 -50Q0 -58 7 -50L8 -28H-8Z',gold,5)
 const coin=new Path2D()
 coin.arc(0,0,36,0,2*Math.PI)
 paint(c,coin,gold,7)
 const bezel=new Path2D()
 bezel.arc(0,0,24,0,2*Math.PI)
 paint(c,bezel,lit?'#fff788':'#8d1b36',4,'#a64d0b')
 paint(c,'M0 -21L6 -7L22 -6L10 5L13 19L0 11L-13 19L-10 5L-22 -6L-6 -7Z',lit?'#fff':'#ffdc32',2,lit?'#ffae00':'#4e0c1e')
 paint(c,'M-30 -7Q-27 -27 -8 -29M-30 0L-29 3','',5,'#fffbe5')
 if(lit){
  for(const [x,y,r] of [[28,-26,1],[-29,22,.73],[-44,-24,.42]]){
   c.save();c.translate(x,y);c.scale(r,r)
   paint(c,'M0 -32Q3 -5 24 0Q3 3 0 32Q-4 3 -24 0Q-4 -5 0 -32Z','#fff',4,'#ffb313')
   c.restore()
  }
 }
}
// 两耳共用一张本地绘制的底图。网点仅栅格化一次，摆动时不重画数千个圆。
let skin:HTMLCanvasElement
function drawSkin(){
 const el=document.createElement('canvas')
 el.width=444;el.height=492
 const c=el.getContext('2d')!
 c.scale(1.5,1.5);c.translate(-24,-298);c.lineJoin='round';c.lineCap='round'
 const dots=new Path2D()
 for(let y=339;y<610;y+=7)for(let x=31+y%2*3.5;x<310;x+=7){
  const r=1.7+Math.sin(x*.017+y*.024)*.85
  dots.moveTo(x+r,y);dots.arc(x,y,r,0,Math.PI*2)
 }
 c.save();c.clip(edge)
 paint(c,edge,band(c,210,430,276,591,['#7a1737','#fd644c','#ffbf89','#d23d51']))
 paint(c,'M87 527C151 488 171 336 239 395Q277 436 292 580C211 516 193 529 158 520Q135 512 87 527Z',
  band(c,172,409,236,517,['#361026','#8c173b','#d72648','#ff7353']),5,'#771431')
 paint(c,'M144 494C178 457 230 410 256 484Q237 458 226 476Q213 500 189 495Q170 483 144 494Z','#631031')
 paint(c,'M197 510C248 514 205 415 265 496Q243 483 238 513Q231 528 197 510Z','#ff8e83')
 paint(c,'M156 517C229 515 234 541 253 558Q217 538 156 517Z','#ffd28f')
 paint(c,'M234 514Q255 495 268 533Q276 555 289 567Q232 553 241 534Q253 511 234 514Z','#ffb67a')
 paint(c,'M126 534Q219 545 306 609L316 638H101Z','#912041')
 paint(c,dots,'#5108223a')
 paint(c,fold,band(c,110,323,186,500,['#ffcc87','#ff9d86','#ff6992','#ea315d','#ac1136']),7,'#620c32')
 c.save();c.clip(fold)
 paint(c,'M27 499Q65 560 108 503C152 383 182 344 258 425C221 397 178 418 176 446L98 578L18 559Z','#e93756')
 paint(c,'M33 479Q59 318 91 321Q64 361 58 452L54 425Z','#ffed95')
 paint(c,'M43 513C85 567 116 466 130 445Q95 561 43 513Z','#ffb47e')
 paint(c,'M118 468Q145 355 246 416Q155 331 118 468Z','#d63c63')
 paint(c,dots,'#8e15351f')
 paint(c,'M66 418Q71 308 130 325Q101 332 91 381L90 364Z','#fff9ca')
 paint(c,'M73 395Q87 399 80 411Q73 420 71 409ZM138 328Q148 325 161 339Q132 336 138 328Z','#ffe6bd')
 c.restore();paint(c,edge,'',16)
 c.restore()
 return el
}
export function pigEar(c:Ctx,side:number,level:number,wobble:number,lit:boolean,face:DOMMatrix):Path2D{
 const hit=new Path2D()
 if(!level)return hit
 // 耳根不动，越靠近耳尖，摆幅和下垂量越大。
 const dir=side?-1:1,width=[0,.37,.59,.8,1][level]*(1+.046*wobble)
 const sy=[0,.49,.69,.86,1][level],swing=[0,.23,.19,.11,0][level]+width*wobble*.29
 // 甩头时按耳根到屏边的实际余量收拢外侧耳廓。画面与判定共用收拢后的矩阵。
 const root=side?736:288
 const room=(y:number)=>dir*(face.a*root+face.c*y+face.e-(side?1024:0))
 const limit=(Math.min(room(508-210*sy-264*Math.max(0,swing)),room(508+118*sy-264*Math.min(0,swing)))-8)/face.a
 const sx=Math.min(width,Math.max(.25,Math.min(limit/264,(limit-60)/208)))
 const mat=new DOMMatrix([dir*sx,swing,0,sy,side?736+288*sx:288-288*sx,508*(1-sy)-288*swing])
 hit.addPath(edge,mat)
 c.save();c.transform(mat.a,mat.b,mat.c,mat.d,mat.e,mat.f)
 c.drawImage(skin??=drawSkin(),24,298,296,328)
 c.restore()
 if(level>=4){
  // 耳坠绕穿孔转动，不随软骨切变。实心星章也属于可点击的耳环。
  const pin=mat.transformPoint({x:80,y:499})
  const charm=new DOMMatrix().translate(pin.x,pin.y).scale(dir,1).rotate(wobble*21).translate(0,52)
  const ring=new Path2D();ring.arc(0,0,39.5,0,2*Math.PI);hit.addPath(ring,charm)
  c.save();c.transform(charm.a,charm.b,charm.c,charm.d,charm.e,charm.f);jewel(c,lit);c.restore()
 }
 return hit
}
