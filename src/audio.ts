import type {PigCue} from './model'
import duo from './pig.pcm?url&inline'
import thud from './kick.pcm?url&inline'
import rubber from './shoe.pcm?url&inline'
import ouch from './ouch.pcm?url&inline'
import glass from './glass.pcm?url&inline'
import onsets from './onsets.pcm?url&inline'

const voices = ['grunt0', 'grunt1', 'grunt2', 'yelp', 'sneeze']
const groups = ['miss', 'base', 'egg', 'slap', 'leaf', 'tomato', 'ink', 'pie', 'flour', 'banana', 'stamp']
const keys = [...voices, 'ui', 'rim', ...groups]

function setup() {
  if (!window.AudioContext) return
  let ctx: AudioContext
  try { ctx = new AudioContext({latencyHint:'interactive'}) } catch { return }
  const bus = ctx.createDynamicsCompressor()
  bus.threshold.value = -9
  bus.knee.value = 4
  bus.ratio.value = 17
  bus.attack.value = .002
  bus.release.value = .082
  bus.connect(ctx.destination)
  function side(amount:number) {
    if (!ctx.createStereoPanner) return bus
    const node = ctx.createStereoPanner()
    node.pan.value = amount
    node.connect(bus)
    return node
  }
  // 14 段原音的前 120 毫秒随游戏脚本到达。网络、解码未完成也能立即出声。
  function decode(data:string, rate:number) {
    const raw = atob(data.split(',')[1])
    const buffer = ctx.createBuffer(1, raw.length, rate)
    const pcm = buffer.getChannelData(0)
    for (let i=0; i<raw.length; i++) {
      const byte = raw.charCodeAt(i)
      const value = (byte < 128 ? byte : byte - 256) / 127
      pcm[i] = value * Math.abs(value)
    }
    return buffer
  }
  const quick = decode(onsets,16000), broken = decode(glass,24000)
  return {ctx,bus,quick,broken,pig:decode(duo,16000),kick:decode(thud,16000),shoe:decode(rubber,16000),ouch:decode(ouch,16000),left:side(-.18),right:side(.18)}
}
const mixer = setup()
let pack: AudioBuffer | undefined
async function load() {
  if (!mixer) return
  const res = await fetch('/sfx/arcade.flac')
  if (!res.ok) throw Error()
  const buffer = await mixer.ctx.decodeAudioData(await res.arrayBuffer())
  if (buffer.duration < 19.19) throw Error('音效包不完整')
  pack = buffer
}
void load().catch(() => window.setTimeout(() => void load().catch(() => {}), 800))

let muted = false, effects = true, voice = true
let lastHit = -Infinity, lastVoice = -Infinity, lastYelp = -Infinity, lastWake = -Infinity
let reaction: AudioBufferSourceNode | undefined, uiSound: AudioBufferSourceNode | undefined, accent: AudioBufferSourceNode | undefined
let currentVoice = 0, lastRim = -Infinity, lastOuch = -Infinity, lastCrack = -Infinity
let coins:AudioBufferSourceNode|undefined
let wakingHit: {time:number, play:()=>void} | undefined
const shots: AudioBufferSourceNode[] = []
const variant = new Map<string, number>()

function play(key:string, volume:number, at:number, x=.5, index=0, power=0) {
  const {ctx,bus,quick,broken,ouch,shoe,kick,pig,left,right} = mixer!
  const slot = keys.indexOf(key)
  const source = ctx.createBufferSource(), gain = ctx.createGain()
  const special = key === 'crack' || key === 'ouch'
  const gag=key==='snort'||key==='coin'||key==='jackpot'
  source.buffer = gag ? pig : special ? ouch : key === 'glass' ? broken : key === 'shoe' ? shoe : key === 'kick' ? kick : pack || quick
  source.playbackRate.value = key==='snort' ? 1+index*.14 : special ? 1 : key==='kick' ? 1.17-.36*power : .966 + Math.random() * .068
  gain.gain.value = volume * (.94 + Math.random() * .06)
  source.connect(gain)
  gain.connect(x < .46 ? left : x > .54 ? right : bus)
  source.onended = () => { source.disconnect(); gain.disconnect() }
  // 蛋壳和叫声共用一段内嵌短音，分轨响应音效和人声开关。
  if (key==='snort') source.start(at,0,.46)
  else if (key==='coin'||key==='jackpot') source.start(at,.46,key==='coin'?.19:.84)
  else if (key === 'crack') source.start(at,0,.4)
  else if (key === 'ouch') source.start(at,.4)
  else if (key === 'glass' || key === 'shoe' || key === 'kick') source.start(at)
  else if (pack) source.start(at, (slot + index * groups.length) * .48, .476)
  // 备用包将五种角色反应合用一段，其余依次为界面、镜框和十一种接触声。
  else source.start(at, Math.max(0,slot - voices.length + 1) * .12, .12)
  return source
}

function stopEffects() {
  for (const shot of shots) shot.stop()
  shots.length = 0
  uiSound?.stop()
  coins?.stop()
  accent?.stop()
}
function stop() {
  wakingHit = undefined
  stopEffects()
  reaction?.stop()
  lastWake = lastHit = lastVoice = lastCrack = lastOuch = -Infinity
}
function unlock() {
  if (!mixer || muted || document.hidden || (!effects && !voice)) return
  const {ctx} = mixer
  const now = performance.now()
  if (ctx.state !== 'running') void ctx.resume().catch(() => {})
  if (now - lastWake > 1500) {
    const warm = ctx.createBufferSource()
    warm.buffer = ctx.createBuffer(1, 128, ctx.sampleRate)
    warm.connect(ctx.destination)
    warm.onended = () => warm.disconnect()
    warm.start()
  }
  lastWake = now
}
// 触屏浏览器可能要到手指抬起才允许恢复音频。
for (const event of ['pointerdown','pointerup','touchend','click']) {
  document.addEventListener(event,unlock,{capture:true,passive:true})
}
mixer?.ctx.addEventListener('statechange', () => {
  if (mixer.ctx.state !== 'running') { stop(); return }
  const recent = wakingHit
  wakingHit = undefined
  if (recent && performance.now() - recent.time <= 90) recent.play()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stop()
    void mixer?.ctx.suspend().catch(() => {})
  } else unlock()
})

let capture: MediaStreamAudioDestinationNode | undefined
export const audio = {
  unlock, stop,
  capture() {
    if (!mixer || !mixer.ctx.createMediaStreamDestination) return null
    if (!capture) {
      capture = mixer.ctx.createMediaStreamDestination()
      mixer.bus.connect(capture)
    }
    return capture.stream
  },
  set(m: boolean, fx: boolean, vocal: boolean) {
    wakingHit = undefined
    const wake = muted && !m
    muted = m
    effects = fx
    voice = vocal
    if (muted || !effects) { stopEffects(); lastCrack = -Infinity }
    if (muted || !voice) { reaction?.stop(); lastOuch = -Infinity }
    if (wake) unlock()
  },
  ui() {
    if (muted || !effects || document.hidden || performance.now()-lastHit < 175 || mixer?.ctx.state !== 'running') return
    uiSound?.stop()
    uiSound = play('ui',.17,mixer.ctx.currentTime)
  },
  hit(tool: string, part: string, x: number, level: number, shattered=false, low=false, power=0, cue?:PigCue, toot=0) {
    wakingHit = undefined
    if (!mixer || muted || document.hidden || (!effects && !voice)) return
    const now = performance.now()
    // 减弱动态时可能在音频唤醒前落地。只允许最近一次仍同步的命中，不向挂起的音频线程排队。
    if (mixer.ctx.state !== 'running') {
      wakingHit = {time:now,play:()=>audio.hit(tool,part,x,level,shattered,low,power,cue,toot)}
      unlock()
      return
    }
    const at = mixer.ctx.currentTime
    const ground = part === 'miss' || part === 'base'
    const name = ground ? part : tool
    const index = ((variant.get(name) ?? -1) + 1) % 3
    variant.set(name, index)
    if (effects) {
      const dense = now - lastHit < 100
      if (shots.length >= 3) shots.shift()?.stop()
      shots.push(play(name, ground ? .43 : dense ? .60 : name==='kick' ? .67+.22*power : .78, at, x, index,power))
      if(cue==='gold'||cue==='other'||cue==='bank'){
        coins?.stop()
        coins=play(cue==='gold'?'jackpot':'coin',cue==='gold'?.72:.46,at+.045,x)
      }
      const crack = low && now - lastCrack >= 220
      const ring = !low && !ground && !dense && (tool === 'slap' || part === 'glasses')
      if (shattered || crack || ring || at < lastRim) accent?.stop()
      if (crack) {
        lastCrack = now
        lastRim = at
        accent = play('crack', .83, at, x)
      } else if (shattered) {
        lastRim = at
        accent = play('glass', .58, at, x)
      } else if (ring) {
        lastRim = at + .115
        accent = play('rim', .22, lastRim, x)
      }
    }
    lastHit = now
    if (!voice || ground || cue==='other' || cue==='bank' || now - lastOuch < 1450) return
    if (low) {
      lastOuch = lastVoice = now
      reaction?.stop()
      reaction = play('ouch', .61, at + .04)
      return
    }
    if(cue==='sneeze'||cue==='snout'||cue==='ready'||toot||cue==='gold'){
      if(now-lastVoice<170&&cue!=='sneeze'&&cue!=='gold')return
      lastVoice=now;reaction?.stop()
      reaction=cue==='sneeze'&&pack?play('sneeze',.51,at+.12):play('snort',.55,at+.058,x,toot)
      return
    }
    if (now - lastVoice < 600) return
    lastVoice = now
    const strong = level >= 3 && now - lastYelp >= 4000 && Math.random() < .35
    if (strong) lastYelp = now
    const sound = strong ? 'yelp' : tool === 'flour' ? 'sneeze' : voices[currentVoice++ % 3]
    reaction?.stop()
    reaction = play(sound, .38, at + .128)
  }
}
