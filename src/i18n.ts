export const languages:Record<string,string>={
 'zh-CN':'简体中文','zh-TW':'繁體中文',en:'English',ja:'日本語',ko:'한국어',fr:'Français',de:'Deutsch',
 it:'Italiano',ru:'Русский',ar:'العربية',hi:'हिन्दी',pt:'Português',es:'Español',th:'ไทย'
}
export function negotiate(tags:readonly string[]){
 for(const tag of tags){
  try{
   const {language,region,script}=new Intl.Locale(tag)
   if(language==='zh')return script==='Hant'||(!script&&['TW','HK','MO'].includes(region||''))?'zh-TW':'zh-CN'
   if(Object.hasOwn(languages,language))return language
  }catch{ /* 忽略浏览器中的无效语言标记 */ }
 }
 return 'en'
}
const key='arcade.language'
function saved(){
 try{
  const value=localStorage.getItem(key)||''
  return Object.hasOwn(languages,value)?value:''
 }catch{return ''}
}
export let preference=saved()
export let lang:string=preference||negotiate(navigator.languages?.length?navigator.languages:[navigator.language])
export const locale=()=>lang
const subscribers=new Set<()=>void>()
export function onLanguage(fn:()=>void){subscribers.add(fn)}
function apply(){
 document.documentElement.lang=lang
 document.documentElement.dir=lang==='ar'?'rtl':'ltr'
}
export function useLanguage(tag:string){
 preference=Object.hasOwn(languages,tag)?tag:''
 try{if(preference)localStorage.setItem(key,preference);else localStorage.removeItem(key)}catch{}
 lang=preference||negotiate(navigator.languages?.length?navigator.languages:[navigator.language])
 apply();subscribers.forEach(fn=>fn())
}
if(typeof document!=='undefined'){
 apply()
 window.addEventListener('languagechange',()=>{if(!preference)useLanguage('')})
}
