import {privacy} from './privacy'
import {countryCode,flagUrl} from './region'
import {lang,languages,onLanguage,preference,useLanguage} from './i18n'
import {gameText} from './game-text'
import {guides} from './guide-text'
import './style.css'
import {initChat} from './chat'
import {initRank} from './rank'
import {audio} from './audio'
import {Challenge,items,Score,type Item,type Mark,type PigCue} from './model'
import {play} from './game'
import {shoe} from './shoe'
import {boot} from './boot'
import {artwork,loadImage,local,surface} from './role'
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const copy=()=>gameText[lang]||gameText.en
const nameFor=(item:Item)=>copy().tools[items.indexOf(item)]
const prefs=$<HTMLDialogElement>('prefs'),stage=$('game'),score=new Score()
const picker=$<HTMLDialogElement>('languages')
let current:Item='egg',pause=false
const settings={mute:false,effects:true,voice:true,reduce:matchMedia('(prefers-reduced-motion:reduce)').matches,subs:false}
try{Object.assign(settings,JSON.parse(localStorage.getItem('arcade.prefs')||'{}'))}catch{}
function apply(){
 document.documentElement.classList.toggle('reduce',settings.reduce)
 $('mute').setAttribute('aria-pressed',String(settings.mute))
 audio.set(settings.mute,settings.effects,settings.voice)
 try{localStorage.setItem('arcade.prefs',JSON.stringify(settings))}catch{}
}
const switches=['effects','voice','reduce','subs'] as const
for(const key of switches){
 const box=document.createElement('label'),input=document.createElement('input')
 const k=key as keyof typeof settings
 box.append(document.createTextNode(copy()[key]));input.type='checkbox';input.checked=settings[k];input.id=k
 input.onchange=()=>{settings[k]=input.checked;apply()};box.append(input);$('checks').append(box)
}
apply()
$('settings').onclick=()=>{if(stage.dataset.ready){cancel();closeExtra()}showPanel(prefs)}
$('mute').onclick=()=>{settings.mute=!settings.mute;apply()}
const world=document.createElement('button')
world.id='world';world.hidden=true;world.onclick=()=>$('history').click()
$('social').append(world)
let countries:string[]=[]
function showWorld(){
 const text=copy().world,labels=new Intl.DisplayNames(lang,{type:'region'})
 const title=document.createElement('span');title.textContent=text
 world.hidden=!countries.length
 world.replaceChildren(title)
 const flags=new Map<string,string>()
 for(const code of countries){
  const url=flagUrl(code),name=labels.of(code)||code
  flags.set(url,flags.has(url)?flags.get(url)+' · '+name:name)
 }
 const shown=[...flags].slice(0,5)
 for(const [url,name] of shown){
  const img=new Image()
  img.src=url;img.alt=img.title=name
  img.onerror=()=>{img.hidden=true}
  world.append(img)
 }
 world.setAttribute('aria-label',[text,...shown.map(([,name])=>name)].join(' · '))
}
function regions(data:Record<string,number>){
 const next=Object.keys(data).filter(k=>k.startsWith('@')&&data[k]>0).map(r=>countryCode(r.slice(1))).filter(Boolean).sort()
 if(countries.join()===next.join())return
 countries=next;showWorld()
}
initChat({session:(region,joined)=>rank.session(region,joined),world:regions,sound:()=>audio.ui(),onOpen:open=>{pause=open;if(stage.dataset.ready){cancel();closeExtra()}}})
const rank=initRank(panel=>{if(!stage.dataset.ready)return;cancel();closeExtra();showPanel(panel)},()=>{
 showPanel(prefs);$('chatName').focus()
})
document.documentElement.style.setProperty('--court','url('+artwork+'court.webp)')
document.documentElement.classList.toggle('private',local)
let message=0
let pigCues:PigCue[]=[]
function say(s:string,ms=1300,kind=''){
 $('caption').className=kind
 clearTimeout(message);$('caption').firstElementChild!.textContent=s
 $('caption').hidden=false
 message=window.setTimeout(()=>{
  if(pigCues.length)showPig()
  else $('caption').hidden=true
 },ms)
}
function hitCaption(s:string,ms:number,kind='chain'){
 $('tip').hidden=true
 say(s,pigCues.length?700:ms,kind)
}
function showPig(){
 const key=pigCues.shift()!
 const bonus=key==='gold'||key==='sneeze'
 hitCaption(copy().pig[key],bonus||key==='ears'||key==='puff'?1550:3000,bonus?'chain pig':key==='ready'?'pig ready':'pig')
}
function hud(){
 const combo=$('combo'),streak=$('streak'),value=String(score.chain)
 if(streak.textContent!==value){
  if(value.length!==streak.textContent?.length){
   combo.classList.toggle('hundreds',value.length>=3)
   combo.classList.toggle('long',value.length>=4)
   combo.style.setProperty('--digits',String(value.length))
  }
  streak.textContent=value
 }
 $('factor').textContent='×'+score.factor
}
const challenge=new Challenge()
let prompted=false,timeout=0,highlight=0
let partner:Item|undefined
const pairs:Partial<Record<Item,Item>>={egg:'flour',slap:'banana',leaf:'ink',pie:'tomato'}
function suggest(){
 const target=partner&&document.querySelector<HTMLElement>('[data-tool="'+partner+'"]')
 document.querySelectorAll('.pair').forEach(el=>el.classList.remove('pair'))
 if(!target||partner===current)return
 target.classList.add('pair')
 if(target.parentElement?.id==='extra')$('more').classList.add('pair')
}
function hit(m:Mark,restored=false){
 challenge.check(m,score);hud()
 if(restored)return
 partner=m.item==='slap'&&m.layer==='coat'?undefined:pairs[m.item];suggest()
 clearTimeout(highlight)
 if(partner)highlight=window.setTimeout(()=>{partner=undefined;suggest()},4100)
 if(!settings.reduce){
  $('streak').getAnimations().forEach(a=>a.cancel())
  $('streak').animate([{transform:score.chain>99?'scale(1.09) rotate(-2deg)':'scale(1.22) rotate(-5deg)'},{transform:'scale(.97)'},{transform:'none'}],{duration:190,easing:'ease-out'})
 }
 const text=copy(),caption=$('caption')
 // 同一击先报原连招，再给耳鼻提示。连续命中只保留最新一步。
 if(m.pig){
  const repeat=m.pig==='sneeze'&&(pigCues.includes('ready')||caption.matches('.ready:not([hidden])'))
  pigCues=repeat?[m.pig,'ready']:[m.pig]
 }
 if(caption.classList.contains('charged'))caption.hidden=true
 if(m.combo){
  prompted=true
  hitCaption(text.combos[['paste','print','dessert','tilt'].indexOf(m.combo)]+'  +50',1450)
 }else if(m.low)hitCaption(text.ouch,1060)
 else if(m.dizzy)hitCaption(text.dizzy,1250)
 else if(m.hint)hitCaption(text.sweep,2400,'')
 else if(m.item==='kick'&&(m.power||0)>=.85)hitCaption(text.powerKick,1100,'chain charged')
 else if(m.pig||pigCues.length&&caption.hidden)showPig()
 else if(!pigCues.length&&(caption.hidden||!caption.classList.contains('pig'))){
  if(m.item==='egg'&&!prompted&&!challenge.ends){
   $('tip').textContent=text.hint;$('tip').hidden=false
   clearTimeout(timeout);timeout=window.setTimeout(()=>$('tip').hidden=true,4800);prompted=true
  }
  const milestone=score.count===4?0:score.count===10?1:score.count===20?2:score.count%10===0?3:-1
  if(milestone>=0){$('tip').hidden=true;say(text.reactions[milestone],1460,'quip')}
  else if(settings.subs){$('tip').hidden=true;say(text.lines[items.indexOf(m.item)],610)}
 }
}
const reloadText:Record<string,string>={'zh-CN':'重新加载','zh-TW':'重新載入',en:'Reload',ja:'再読み込み',ko:'다시 로드',fr:'Recharger',de:'Neu laden',it:'Ricarica',ru:'Перезагрузить',ar:'إعادة التحميل',hi:'फिर लोड करें',pt:'Recarregar',es:'Recargar',th:'โหลดใหม่'}
$('loadRetry').textContent='↻ '+reloadText[lang]
$('loadRetry').setAttribute('aria-label',reloadText[lang])
const run=await play(score,hit,()=>settings.reduce,()=>copy().stamp)
const tasks=$('tasks'),start=$('challenge')
let rendered=''
function tick(){
 if(score.chain&&run.time()-score.last>1500){score.chain=0;hud();rank.save()}
 if(!challenge.ends)return
 const seconds=Math.ceil((challenge.ends-run.time())/1000)
 if(seconds<=0){
  say(copy().over+'  '+score.points+' '+copy().score+' · '+copy().done+' '+challenge.cards.filter(x=>x.done).length+'/3',3200,'chain result')
  tasks.hidden=true;challenge.ends=0;score.endRound();hud();start.querySelector('b')!.textContent='30 '+copy().sec;return
 }
 const html='<strong>'+score.points+' '+copy().score+'</strong>'+challenge.cards.map(c=>'<span class="'+(c.done?'done':'')+'">'+(c.done?'✓ ':'◇ ')+copy().goals[c.name]+'</span>').join('')
 if(rendered!==html){tasks.innerHTML=html;rendered=html}
 start.querySelector('b')!.textContent=seconds+' '+copy().sec
}
start.onclick=()=>{
 closeExtra()
 pigCues=[]
 $('tip').hidden=$('caption').hidden=true
 challenge.start(run.time());score.startRound();hud();tasks.hidden=false;tick()
}
setInterval(tick,80)
const strip=$('tools'),extra=$('extra'),pin=$<HTMLSelectElement>('pin')
const shortcuts='1234567890K'
const fixed:Item[]=['egg','slap','tomato','kick']
const slots:Item[]=['shoe',...items.filter(it=>it!=='shoe'&&!fixed.includes(it))]
for(const item of slots)pin.add(new Option('',item))
try{
 const saved=localStorage.getItem('arcade.pin') as Item
 if(slots.includes(saved))pin.value=saved
}catch{}
function iconFor(b:HTMLElement,i:number){
 const icon=b.querySelector('i')!
 if(items[i]==='shoe'||items[i]==='kick'){
  const c=surface(192,192)
  if(items[i]==='shoe'){c.translate(96,96);c.rotate(.54);shoe(c,183)}
  else{c.translate(116,67);c.rotate(1.34);boot(c,142)}
  icon.style.background='none';icon.append(c.canvas)
 }
 else{icon.style.setProperty('--sx',i%3*50+'%');icon.style.setProperty('--sy',Math.floor(i/3)*50+'%')}
}
const narrow=matchMedia('(max-aspect-ratio:6/5),(max-width:520px),(max-height:279px)')
function select(i:number){
 if(current!=='kick'&&items[i]==='kick'){$('tip').hidden=true;say(copy().holdKick,2600)}
 else if(current==='kick'&&items[i]!=='kick'&&!$('caption').className)$('caption').hidden=true
 current=items[i];suggest()
 document.querySelectorAll<HTMLElement>('[data-tool]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.tool===current)))
 const more=$('more')
 if(more){
  const custom=extra.querySelector('[data-tool="'+current+'"]')
  more.classList.toggle('marked',!!custom)
  more.innerHTML=custom?'<i></i><span>'+nameFor(current)+'</span>':'<b>•••</b><span>'+copy().more+'</span>'
  more.setAttribute('aria-label',custom?copy().more+' · '+nameFor(current):copy().more)
  if(custom)iconFor(more,i)
  fitTools()
 }
}
function closeExtra(){extra.hidden=true;$('more')?.setAttribute('aria-expanded','false')}
function buttons(){
 strip.replaceChildren();extra.replaceChildren();extra.hidden=true
 const list:Item[]=[...fixed,pin.value as Item]
 const order=narrow.matches?[...list,...items.filter(it=>!list.includes(it))]:items
 for(const item of order){
  const i=items.indexOf(item)
  const b=document.createElement('button');b.dataset.tool=item;b.className='tool'
  const key=shortcuts[i]
  b.innerHTML='<i></i><span>'+nameFor(item)+'</span><kbd>'+key+'</kbd>'
  b.setAttribute('aria-keyshortcuts',key);iconFor(b,i)
  b.setAttribute('aria-label',nameFor(item))
  b.onclick=e=>{
   // 指针按下时已选中。按住途中换了道具，松开时不能再抢回旧选择。
   if(e.detail&&current!==item)return
   if(!e.detail)select(i)
   closeExtra();if(!narrow.matches||!e.detail)stage.focus({preventScroll:true})
  }
  ;(!narrow.matches||list.includes(item)?strip:extra).append(b)
 }
 if(narrow.matches){
  const more=document.createElement('button');more.id='more';more.className='tool';more.setAttribute('aria-controls','extra');more.setAttribute('aria-expanded','false')
  more.onclick=()=>{extra.hidden=!extra.hidden;fitTools();more.setAttribute('aria-expanded',String(!extra.hidden))};strip.append(more)
 }
 select(items.indexOf(current))
 fitTools()
}
function fitTools(){
 requestAnimationFrame(()=>{
  for(const el of document.querySelectorAll<HTMLElement>('.tool span')){
   if(!el.offsetWidth)continue
   const cell=el.parentElement!,icon=!narrow.matches&&cell.querySelector('canvas')
   const w=cell.clientWidth-2-(icon?icon.offsetWidth+4:0)
   el.style.setProperty('--fit',String(Math.min(1,w/el.offsetWidth)))
  }
 })
}
window.addEventListener('resize',fitTools)
narrow.addEventListener('change',buttons)
pin.onchange=()=>{try{localStorage.setItem('arcade.pin',pin.value)}catch{}buttons()}
let down:{id:number,x:number,y:number,tool:boolean}|undefined,aim={x:418,y:544}
function point(e:PointerEvent){
 const r=stage.getBoundingClientRect()
 return {x:(e.clientX-r.x)/r.width*1024,y:(e.clientY-r.y)/r.height*1536}
}
function cancel(){if(down&&current==='kick')run.charge(false);down=undefined;run?.aim(null,true)}
const restore=$<HTMLButtonElement>('restore')
restore.disabled=false
restore.onclick=()=>{
 cancel();closeExtra();run.restore()
 pigCues=[];clearTimeout(timeout);clearTimeout(highlight)
 partner=undefined;suggest();$('tip').hidden=true
 const caption=$('caption')
 if(!caption.classList.contains('result')){
  clearTimeout(message);caption.hidden=true;caption.className=''
  caption.firstElementChild!.textContent=''
 }
}
function shoot(p:typeof aim,trusted:boolean,dx=0,dy=0){
 if(p.x<0||p.y<0||p.x>1024||p.y>1536)return
 if(!$('caption').className)$('caption').hidden=true;run.fire(p,current,dx,dy,trusted?rank.launch(items.indexOf(current),settings.reduce):undefined)
}
function blocked(){return pause||!!document.querySelector('dialog[open]')}
document.addEventListener('pointerdown',e=>{
 const el=e.target as Element,btn=el.closest<HTMLElement>('[data-tool]')
 if(!e.isPrimary||e.button!==0||blocked()||down||(!stage.contains(el)&&!btn))return
 if(btn)select(items.indexOf(btn.dataset.tool as Item))
 down={id:e.pointerId,x:e.clientX,y:e.clientY,tool:!!btn}
 ;(btn||stage).setPointerCapture(e.pointerId)
 if(current==='kick')run.charge(true)
 run.aim(null)
 if(!btn){if(!$('caption').className)$('caption').hidden=true;run.aim(point(e),true)}
})
document.addEventListener('pointermove',e=>{if(down?.id===e.pointerId)run.aim(point(e),true)})
document.addEventListener('pointerup',e=>{
 if(down?.id!==e.pointerId)return
 const dx=e.clientX-down.x,dy=e.clientY-down.y,valid=!down.tool||Math.hypot(dx,dy)>12
 const p=point(e)
 if((current==='slap'||current==='shoe')&&Math.abs(dx)>24&&Math.abs(dx)>Math.abs(dy)&&!down.tool){
  p.x=(p.x+point({clientX:down.x,clientY:down.y} as PointerEvent).x)/2
 }
 if(valid&&!blocked()){closeExtra();shoot(p,e.isTrusted,dx,dy)}
 cancel()
})
for(const name of ['pointercancel','lostpointercapture'])document.addEventListener(name,e=>{if(down?.id===(e as PointerEvent).pointerId)cancel()})
window.addEventListener('blur',cancel)
document.addEventListener('keydown',e=>{
 if(e.isComposing||e.metaKey||e.ctrlKey||e.altKey||blocked()||(e.target as Element).closest('input,textarea,select,[contenteditable]'))return
 audio.unlock()
 if(e.key.toLowerCase()==='m'&&!e.repeat)$('mute').click()
 else if(shortcuts.includes(e.key.toUpperCase())){cancel();select(shortcuts.indexOf(e.key.toUpperCase()));closeExtra();stage.focus()}
 else if(e.key.startsWith('Arrow')){
  e.preventDefault();stage.focus()
  aim.x=Math.min(999,Math.max(25,aim.x+(e.key==='ArrowLeft'?-36:e.key==='ArrowRight'?36:0)))
  aim.y=Math.min(1500,Math.max(25,aim.y+(e.key==='ArrowUp'?-36:e.key==='ArrowDown'?36:0)))
  run.aim(aim)
 }else if(e.code==='Space'&&!(e.target as Element).closest('button')){e.preventDefault();if(!e.repeat&&!down)shoot(aim,e.isTrusted)}
 else if(e.key==='Escape'){closeExtra();cancel();run.aim(null)}
})
if(local)$('export').hidden=true

else $('export').onclick=async()=>{
 const c=surface(),bg=await loadImage(artwork+'court.webp'),w=1536*bg.width/bg.height
 c.drawImage(bg,(1024-w)/2,0,w,1536);c.drawImage(run.canvas(),0,0,c.canvas.width,c.canvas.height)
 c.fillStyle='#2e103e';c.fillRect(732,1447,267,68)
 c.font='bold 33px sans-serif';c.fillStyle='#ffd767';c.textAlign='center';c.fillText(copy().satire,865,1493,245)
 const a=document.createElement('a');a.download=copy().title+'.png';a.href=c.canvas.toDataURL();a.click()
}

const guide=$<HTMLDialogElement>('guide'),guideButton=$<HTMLButtonElement>('guideButton')
const tabs=[...guide.querySelectorAll<HTMLButtonElement>('[role=tab]')]
const symbols=[['🐼','💥','🤡','🎭'],['👋','🐷','🤧','💰'],['💫','🥾','🥚','🍌']]
function guidePage(index:number){
 const page=$('guidePage')
 tabs.forEach((tab,i)=>{
  tab.tabIndex=i===index?0:-1
  tab.setAttribute('aria-selected',String(i===index))
 })
 page.setAttribute('aria-labelledby',tabs[index].id)
 page.replaceChildren(...guides[lang].pages[index].map(([title,body],i)=>{
  const row=document.createElement('article'),icon=document.createElement('span')
  const h=document.createElement('h3'),p=document.createElement('p')
  icon.setAttribute('aria-hidden','true');icon.textContent=symbols[index][i]
  h.textContent=title;p.textContent=body
  row.append(icon,h,p)
  return row
 }))
 page.scrollTop=0
}
tabs.forEach((tab,i)=>{
 tab.onclick=()=>guidePage(i)
 tab.onkeydown=e=>{
  const next=lang==='ar'?-1:1
  const dest=e.key==='Home'?0:e.key==='End'?2:e.key==='ArrowRight'?i+next:e.key==='ArrowLeft'?i-next:null
  if(dest===null)return
  e.preventDefault()
  const index=(dest+tabs.length)%tabs.length
  guidePage(index);tabs[index].focus()
 }
})
guideButton.disabled=false
guideButton.onclick=()=>{cancel();closeExtra();showPanel(guide)}
const pickerButton=$('langButton')
function showPanel(panel:HTMLDialogElement){
 if(history.state?.panel!==panel.id)history.pushState({...history.state,panel:panel.id},'','#'+panel.id)
 if(panel===guide)guidePage(0)
 panel.showModal()
 if(panel===rank.panel)rank.refresh()
 if(panel===picker)picker.querySelector<HTMLButtonElement>('[aria-current=true]')?.focus()
}
function closePanel(panel:HTMLDialogElement){
 if(!panel.open)return
 panel.close()
 if(history.state?.panel===panel.id)history.back()
}
// 从吐槽记录进入昵称设置时保留底层抽屉。每次返回只收起一层。
for(const panel of [prefs,picker,rank.panel,guide]){
 const dismiss=(e:Event)=>{e.preventDefault();closePanel(panel)}
 panel.oncancel=dismiss;panel.querySelector('form')!.onsubmit=dismiss
 window.addEventListener('popstate',()=>{
  if(history.state?.panel===panel.id){if(!panel.open)showPanel(panel)}
  else if(panel.open)panel.close()
 })
}
pickerButton.onclick=()=>{cancel();closeExtra();showPanel(picker)}
$('autoLanguage').onclick=()=>{useLanguage('');closePanel(picker)}
for(const [tag,label] of Object.entries(languages)){
 const b=document.createElement('button')
 b.lang=tag;b.dir=tag==='ar'?'rtl':'ltr';b.textContent=label;b.dataset.lang=tag
 b.onclick=()=>{useLanguage(tag);closePanel(picker)}
 $('langList').append(b)
}
function translate(){
 const text=copy()
 const help=guides[lang]
 guideButton.title=$('guideTitle').textContent=help.title
 guideButton.setAttribute('aria-label',help.title)
 guideButton.querySelector('span')!.textContent=help.button
 guide.querySelector('.close')!.setAttribute('aria-label',help.close)
 tabs.forEach((tab,i)=>tab.textContent=help.tabs[i])
 if(guide.open)guidePage(tabs.findIndex(tab=>tab.tabIndex===0))
 document.title=text.title
 $('logo').setAttribute('alt',text.title)
 $('game').setAttribute('aria-label',text.stage)
 $('rack').setAttribute('aria-label',text.pin)
 $('streakLabel').textContent=text.streak
 for(const [id,title] of [['restore',text.restore],['mute',text.mute],['settings',text.settings],['langButton',text.language]]){
  $(id).title=title;$(id).setAttribute('aria-label',title)
 }
 restore.querySelector('span')!.textContent=text.restore
 $('mute').title+=' (M)'
 $('languageTitle').textContent=text.language
 $('autoLanguage').textContent=text.auto
 $('autoLanguage').setAttribute('aria-pressed',String(!preference))
 pickerButton.querySelector('span')!.textContent=languages[lang]
 picker.querySelectorAll('button.close').forEach(b=>b.setAttribute('aria-label',text.close))
 for(const b of picker.querySelectorAll<HTMLElement>('[data-lang]'))b.setAttribute('aria-current',String(b.dataset.lang===lang))
 prefs.querySelector('h2')!.textContent=text.settings
 prefs.querySelector('.close')!.setAttribute('aria-label',text.close)
 $('pinLabel').textContent=text.pin
 for(const [i,it] of slots.entries())pin.options[i].text=nameFor(it)+(it==='shoe'?' · '+text.defaultPin:'')
 for(const key of switches)$(key).parentElement!.firstChild!.textContent=text[key]
 prefs.querySelector('p')!.textContent=text.keys
 $('export').textContent=text.save
 $('disclaimer').textContent=text.satire
 $('rights').textContent=text.rights
 privacy()
 start.querySelector('span')!.textContent=text.challenge;start.title=text.startTitle
 if(!challenge.ends)start.querySelector('b')!.textContent='30 '+text.sec
 if(score.count===0)$('caption').firstElementChild!.textContent=text.first
 else $('caption').hidden=true
 $('tip').textContent=text.hint
 rendered='';tick();buttons();showWorld()
}
onLanguage(translate)
translate()
