import {locale} from './i18n'
import {rankText} from './rank-text'
import {countryCode,flagUrl} from './region'
import './rank.css'

export type RankRow={rank:number,nickname:string,region:string,best:number,mine:boolean}
export type RankState={
 rows:RankRow[],me:RankRow|null,profile:{nickname:string,region:string},loading:boolean,
 error:''|'offline'|'safety'|'slow'|'denied',status:'idle'|'connecting'|'ready'|'offline'|'limited'
}
type Actions={open:()=>void,refresh:()=>void,join:()=>void,leave:()=>void,settings:()=>void}

const trophy=`<svg class="rk-cup" viewBox="0 0 40 40" aria-hidden="true">
 <path fill="none" stroke="#ffb83c" stroke-width="3.5" d="M11 8H3Q4 21 15 20M29 8H37Q36 21 25 20"/>
 <path fill="#ffa32a" stroke="#ffdc6b" d="M18 22v4q0 5-7 6v3h18v-3q-7-1-7-6v-4Z"/>
 <path fill="#ffdb54" stroke="#fff3a2" d="M9 5h22q0 20-11 20T9 5Z"/>
 <path fill="#b24a22" stroke="none" d="m20 8 2 4 4.5.6-3.3 3.1.8 4.4-4-2-4 2 .8-4.4-3.3-3.1L18 12Z"/>
 <path stroke="#fff6a7" stroke-width="3" d="M8 5h24M10 35h20"/>
</svg>`
const globe='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg>'

export function createRankView(actions:Actions){
 const combo=document.getElementById('combo')!
 const entry=document.createElement('button')
 entry.id='rankButton'
 entry.setAttribute('aria-haspopup','dialog')
 entry.setAttribute('aria-controls','rankDialog')
 entry.setAttribute('aria-describedby','streak streakLabel factor')
 entry.innerHTML=trophy
 entry.append(...Array.from(combo.children))
 combo.append(entry)
 entry.onclick=actions.open

 const panel=document.createElement('dialog')
 panel.id='rankDialog'
 panel.setAttribute('aria-labelledby','rankTitle')
 panel.innerHTML=`
  <form method="dialog">
   ${trophy}<div><small id="rankTop"></small><h2 id="rankTitle"></h2></div>
   <button type="button" id="rankRefresh"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10A8 8 0 1 0 19.4 15M20 4v6h-6"/></svg></button>
   <button id="rankClose" autofocus><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button>
  </form>
  <div class="rk-overview">
   <div class="rk-self">
    <div><small id="rankMeLabel"></small><strong id="rankMe"></strong></div>
    <button id="rankSettings" aria-describedby="rankProfile"><span class="rk-player" id="rankProfile"></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 16 12-12 4 4L8 20l-5 1Z M13 7l4 4"/></svg></button>
    <div><small id="rankBestLabel"></small><strong id="rankBest"></strong></div>
   </div>
   <p id="rankStatus" role="status"></p>
  </div>
  <div class="rk-board" tabindex="0">
   <table aria-labelledby="rankTop">
    <thead><tr><th scope="col" id="rankPlace"></th><th scope="col" id="rankPlayer"></th><th scope="col" id="rankScore"></th></tr></thead>
    <tbody id="rankRows"></tbody>
   </table>
   <div id="rankEmpty">${trophy}<span id="rankEmptyLabel"></span></div>
  </div>
  <footer>
   <div id="rankNotes"><p id="rankRule"></p><p id="rankPrivacy"></p></div>
   <div id="rankChanges" class="rk-player"></div>
   <div id="rankActions"><button id="rankLeave"></button><button id="rankJoin" class="rk-primary"></button></div>
   <div id="rankDelete" hidden><p id="rankRemove"></p><div><button id="rankCancel"></button><button id="rankConfirm"></button></div></div>
  </footer>`
 document.body.append(panel)
 const el=(id:string)=>panel.querySelector<HTMLElement>('#rank'+id)!
 const button=(id:string)=>el(id) as HTMLButtonElement
 function label(b:HTMLButtonElement,text:string){
  b.title=text;b.setAttribute('aria-label',text)
 }
 button('Refresh').onclick=actions.refresh
 button('Settings').onclick=actions.settings
 button('Join').onclick=actions.join
 button('Confirm').onclick=actions.leave
 function confirmLeave(show:boolean){
  el('Delete').hidden=!show
  el('Actions').hidden=show
  if(panel.open)button(show?'Cancel':button('Leave').hidden?'Join':'Leave').focus()
 }
 button('Leave').onclick=()=>confirmLeave(true)
 button('Cancel').onclick=()=>confirmLeave(false)
 panel.addEventListener('close',()=>{
  confirmLeave(false)
  panel.scrollTop=el('Notes').scrollTop=panel.querySelector('.rk-board')!.scrollTop=0
 })

 function render(state:RankState){
  const t=rankText(),{me,profile,rows,error,status,loading}=state
  const num=new Intl.NumberFormat(locale(),{useGrouping:false})
  const places=new Intl.DisplayNames(locale(),{type:'region'})
  const changed=me&&(me.nickname!==profile.nickname||me.region!==profile.region)
  function player(host:HTMLElement,item:typeof profile){
   const flag=document.createElement('span'),name=document.createElement('bdi')
   const code=countryCode(item.region)
   flag.innerHTML=globe
   flag.setAttribute('role','img')
   flag.title=(code&&places.of(code))||t.hidden
   flag.setAttribute('aria-label',flag.title)
   if(code){
    const img=new Image()
    img.alt='';img.src=flagUrl(code)
    img.onerror=()=>{flag.innerHTML=globe}
    flag.replaceChildren(img)
   }
   name.textContent=item.nickname
   host.replaceChildren(flag,name)
  }

  label(entry,t.open)
  entry.dataset.status=me?status:'idle'
  label(button('Refresh'),t.refresh)
  label(button('Close'),t.close)
  label(button('Settings'),t.settings)
  for(const [id,text] of Object.entries({
   Title:t.title,Top:t.top,MeLabel:t.me,BestLabel:t.best,Place:t.rank,Player:t.player,Score:t.best,
   Me:me?.rank?num.format(me.rank):t.unranked, Best:me?.best?num.format(me.best):'—',
   Rule:t.rule,Privacy:t.privacy,Join:me?t.sync:t.join,Leave:t.leave,Remove:t.remove,Cancel:t.cancel,Confirm:t.confirm
  }))el(id).textContent=text
  player(el('Profile'),me||profile)
  el('Me').classList.toggle('rk-none',!me?.rank)
  el('Changes').hidden=!changed
  if(changed)player(el('Changes'),profile)
  else el('Changes').replaceChildren()
  el('Join').hidden=!!me&&!changed
  el('Leave').hidden=!me
  el('Privacy').hidden=!!me
  if(!me&&!el('Delete').hidden)confirmLeave(false)
  for(const id of ['Join','Leave','Confirm','Cancel','Refresh'])button(id).disabled=loading
  const message=error?t[error]:loading?t.loading:status!=='idle'?t[status]:''
  el('Status').textContent=message+(me&&!me.rank&&status==='ready'&&!error&&!loading?' '+t.first:'')
  el('Status').classList.toggle('rk-error',!!error||status==='limited'||status==='offline')
  el('Empty').hidden=!!rows.length||loading||!!error
  el('EmptyLabel').textContent=t.empty
  el('Rows').replaceChildren(...rows.map(item=>{
   const row=document.createElement('tr'),rank=document.createElement('span'),who=document.createElement('span')
   if(item.mine)row.setAttribute('aria-current','true')
   if(item.rank<=3)rank.className='rk-podium rk-place-'+item.rank
   rank.textContent=num.format(item.rank)
   row.insertCell().append(rank)
   who.className='rk-player'
   player(who,item)
   row.insertCell().append(who)
   row.insertCell().textContent=num.format(item.best)
   return row
  }))
 }
 return {panel,render}
}
