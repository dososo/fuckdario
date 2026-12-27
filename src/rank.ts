import {createRankView,type RankState} from './rank-view'
import {onLanguage} from './i18n'
import {countryCode} from './region'

type Board=Pick<RankState,'me'|'rows'> & {region:string}

export function initRank(open:(panel:HTMLDialogElement)=>void,settings:()=>void) {
 const name=document.getElementById('chatName') as HTMLInputElement
 const share=document.getElementById('chatRegionVisible') as HTMLInputElement
 const state:RankState={rows:[],me:null,profile:{nickname:'',region:''},loading:false,error:'',status:'idle'}
 let enrolled=false,region='',socket:WebSocket|undefined,ticket='',seq=0,base=0,dirty=false
 let retry=0,attempt=0,revision=0,saved=0
 const view=createRankView({
  open:()=>open(view.panel),refresh:()=>refresh(),settings,
  join:()=>request({action:state.me?'update':'join',nickname:name.value.trim(),showRegion:share.checked&&!!region}),
  leave:()=>request({action:'leave'})
 })
 function render(){
  state.profile={nickname:name.value.trim(),region:share.checked?region:''}
  view.render(state)
 }
 function status(value:RankState['status']){
  state.status=value
  if(view.panel.open)render()
  else document.getElementById('rankButton')!.dataset.status=value
 }
 function stop(){
  clearTimeout(retry);retry=0
  const last=socket
  socket=undefined;ticket='';dirty=false
  last?.close()
 }
 function retryLater(limited=false){
  status(limited?'limited':'offline')
  if(navigator.onLine&&!document.hidden&&enrolled)
   retry=window.setTimeout(connect,limited?61000:Math.min(60000,5000*2**Math.min(4,attempt++)))
 }
 function connect(){
  if(!enrolled||socket||document.hidden||!navigator.onLine)return
  clearTimeout(retry);retry=0
  status('connecting')
  const url=new URL('/api/rank-live',location.href)
  url.protocol=location.protocol==='https:'?'wss:':'ws:'
  let ws:WebSocket
  try{ws=socket=new WebSocket(url)}catch{retryLater();return}
  ws.onmessage=({data})=>{
   if(socket!==ws)return
   const msg=JSON.parse(data)
   if(msg.ticket){
    ticket=msg.ticket;seq=0;base=performance.now();attempt=0
    status('ready')
   }else if(typeof msg.best==='number'){
    saved=msg.best
    if(view.panel.open&&saved>(state.me?.best||0)&&!state.loading)void request()
   }
  }
  ws.onclose=e=>{
   if(socket!==ws)return
   stop()
   if(e.code===4001){
    enrolled=false;saved=0;state.me=null;status('idle')
    if(view.panel.open&&!state.loading)void request()
   }else retryLater(e.code===4003)
  }
 }
 function enable(on:boolean){
  enrolled=on
  if(!on){stop();saved=0;attempt=0;state.status='idle'}
  else if(!socket&&!retry)connect()
 }

 async function request(body?:object){
  const id=++revision
  state.loading=true;state.error='';render()
  try{
   const response=await fetch('/api/leaderboard',{
    cache:'no-store',signal:AbortSignal.timeout(8000),
    ...(body&&{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
   })
   if(!response.ok)throw response.status
   const data:Board=await response.json()
   if(id!==revision)return
   region=countryCode(data.region)
   state.rows=data.rows;state.me=data.me
   enable(!!data.me)
   if(data.me?.region&&!share.checked){void request({action:'hide'});return}
   if(data.me&&saved>data.me.best){saved=0;void request();return}
  }catch(error){
   if(id!==revision)return
   state.error=error===429?'slow':error===422||error===400?'safety':typeof error==='number'&&error<500?'denied':'offline'
  }finally{
   if(id===revision){state.loading=false;render()}
  }
 }
 function session(code:string,joined:boolean){
  region=countryCode(code)
  if(!state.loading)enable(joined)
  if(joined&&!share.checked&&!state.loading)void request({action:'hide'})
  else if(view.panel.open)render()
 }
 function change(){
  if(!share.checked&&enrolled)void request({action:'hide'})
  else if(view.panel.open)render()
 }
 share.addEventListener('change',change)
 window.addEventListener('storage',e=>{if(e.key==='chat.share')change()})
 document.getElementById('prefs')!.addEventListener('close',()=>{if(view.panel.open)render()})
 onLanguage(render)
 function reconnect(){
  if(document.hidden||!navigator.onLine){
   stop()
   if(enrolled)status('offline')
  }else if(enrolled){
   if(!share.checked)void request({action:'hide'})
   else connect()
  }
 }
 document.addEventListener('visibilitychange',reconnect)
 window.addEventListener('offline',reconnect)
 window.addEventListener('online',reconnect)
 window.addEventListener('pagehide',stop)
 window.addEventListener('pageshow',e=>{if(e.persisted)reconnect()})

 // 只在报名且服务器发出本次凭据后跟踪真实输入。断线的操作不排队补发。
 function send(...fields:unknown[]){
  if(!ticket||socket?.readyState!==1)return
  if(socket.bufferedAmount>8192){socket.close();return}
  try{socket.send(JSON.stringify([ticket,++seq,Math.round(performance.now()-base),...fields]))}catch{socket.close();return}
  return seq
 }
 function launch(tool:number,reduced:boolean){
  const ws=socket,id=send('fire',tool,reduced)
  if(!id)return
  return (result:'miss'|'first'|'hit',flight:number)=>{
   if(ws!==socket)return
   if(send('land',id,result,flight)&&result!=='miss')dirty=true
  }
 }
 function save(){
  if(dirty&&send('save'))dirty=false
 }
 function refresh(){
  if(dirty)send('save')
  void request()
 }
 render()
 return {panel:view.panel,session,launch,save,refresh}
}
