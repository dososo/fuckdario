import {defineConfig} from 'vite'
import {readFileSync} from 'node:fs'
// 默认打包原创示例木偶。自备的角色包只在显式指定目录时使用。
const pack=process.env.LOCAL_PACK || 'artwork'
export default defineConfig({
 define:{__PRIVATE_ROLE__:'true'},
 plugins:[{name:'game-layers',generateBundle(){
  for(const name of ['actor.webp','court.webp'])this.emitFile({
   type:'asset',fileName:'pack/'+name,source:readFileSync(pack+'/'+name)
  })
 }}],
 build:{sourcemap:false,chunkSizeWarningLimit:1650,rollupOptions:{output:{manualChunks:{phaser:['phaser']}}}}
})
