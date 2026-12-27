export {countryCode} from '../server/region'
// 仅映射显示图片。地区名称、语言、发言和历史筛选继续使用原地区码。
export function flagUrl(code:string){
 const key=code.toLowerCase()
 return '/flags/'+(key==='tw'?'cn':key)+'.svg'
}
