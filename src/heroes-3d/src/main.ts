import './style.css'
import * as THREE from 'three'
import { COMBAT } from './config/combat'
import { Cooldown, EnergyMeter, ComboTracker, clamp, damageForAttack, circleOverlap, resolveCircleBounds, frameStats } from './game/logic'
import { FragmentPool, SimplePhysicsAdapter } from './game/physics'
import { createRenderer, type RendererHandle } from './game/renderer'
import { GameAudio } from './game/audio'
import { ULT_IMAGE, BOSS_IMAGE, VICTORY_IMAGE } from './game/assets'

const C: any = COMBAT

/* ---------- DOM ---------- */
const $ = (id: string): HTMLElement => document.getElementById(id)!
const hiddenCls = 'hidden'
const gameRoot = $('game-root')
const hpFill = $('hp-fill') as HTMLElement
const hpText = $('hp-text') as HTMLElement
const energyFill = $('energy-fill') as HTMLElement
const energyText = $('energy-text') as HTMLElement
const timerEl = $('timer') as HTMLElement
const waveEl = $('wave') as HTMLElement
const comboEl = $('combo') as HTMLElement
const scoreEl = $('score') as HTMLElement
const objectiveEl = $('objective') as HTMLElement
const bossBarWrap = $('boss-bar-wrap') as HTMLElement
const bossFill = $('boss-fill') as HTMLElement
const bossName = $('boss-name') as HTMLElement
const startScreen = $('start-screen') as HTMLElement
const startBtn = $('start-btn') as HTMLButtonElement
const shortBtn = $('short-btn') as HTMLButtonElement
const rendererNote = $('renderer-note') as HTMLElement
const resultScreen = $('result-screen') as HTMLElement
const resultTitle = $('result-title') as HTMLElement
const resultStats = $('result-stats') as HTMLElement
const scienceTip = $('science-tip') as HTMLElement
const restartBtn = $('restart-btn') as HTMLButtonElement
const homeLink = $('home-link') as HTMLAnchorElement
const pauseBtn = $('pause-btn') as HTMLButtonElement
const muteBtn = $('mute-btn') as HTMLButtonElement
const qualityBtn = $('quality-btn') as HTMLButtonElement
const touchControls = $('touch-controls')
const hud = $('hud') as HTMLElement
const joystick = $('joystick') as HTMLElement
const joystickKnob = $('joystick-knob') as HTMLElement
const btnAttack = $('btn-attack') as HTMLButtonElement
const btnFire = $('btn-fire') as HTMLButtonElement
const btnIce = $('btn-ice') as HTMLButtonElement
const btnElectric = $('btn-electric') as HTMLButtonElement
const btnDash = $('btn-dash') as HTMLButtonElement
const btnUltimate = $('btn-ultimate') as HTMLButtonElement
const ultOverlay = $('ult-overlay') as HTMLElement
const ultImg = $('ult-img') as HTMLImageElement
const ultCaption = $('ult-caption') as HTMLElement
const toast = $('toast') as HTMLElement
const damageVignette = $('damage-vignette') as HTMLElement
const speedLines = $('speed-lines') as HTMLElement

const scienceTips = [
  '冷凍主要抑制微生物生長，不等於殺菌。',
  '熱加工效果取決於時間、溫度與微生物種類。',
  '電弧是脈衝電場的視覺化表現，實際製程需控制電場與時間。',
  '急速冷凍有助形成較小冰晶，但不保證食品品質完全不受影響。'
]

/* ---------- Preload overlays ---------- */
const preload = [ULT_IMAGE, BOSS_IMAGE, VICTORY_IMAGE]
for (const src of preload) {
  const img = new Image()
  img.src = src
}

/* ---------- Config fallbacks ---------- */
const BOUNDS = COMBAT.player.bounds
const PLAYER_MAX_HP = COMBAT.player.maxHp
const PLAYER_SPEED = COMBAT.player.moveSpeed
const PLAYER_ACCEL = COMBAT.player.acceleration
const PLAYER_RADIUS = COMBAT.player.radius
const PLAYER_ATTACK_RANGE = COMBAT.player.attackRange
const PLAYER_ATTACK_ARC = Math.PI / 1.7
const PLAYER_ATTACK_DAMAGE = COMBAT.player.attackDamage
const PLAYER_ATTACK_INTERVAL = COMBAT.player.attackInterval
const PLAYER_ENERGY_MAX = COMBAT.energy.max
const PLAYER_INVULN = 0.45
const DASH_SPEED = COMBAT.player.dashSpeed
const DASH_DURATION = COMBAT.player.dashDuration
const DASH_COOLDOWN = COMBAT.player.dashCooldown
const ENEMY_HP_BASE = COMBAT.enemy.hp
const ENEMY_SPEED = COMBAT.enemy.speed
const ENEMY_DAMAGE = COMBAT.enemy.damage
const ENEMY_ATTACK_RANGE = COMBAT.enemy.attackRange
const ENEMY_WINDUP = 0.65
const ENEMY_ATTACK_CD = COMBAT.enemy.attackCooldown
const ENEMY_SEPARATION = 3.2
const BOSS_HP = COMBAT.boss.hp
const BOSS_SPEED = COMBAT.boss.speed
const BOSS_DAMAGE = COMBAT.boss.damage
const BOSS_ATTACK_RANGE = 4.5
const WAVES = 5
const SESSION_NORMAL = COMBAT.session.normalSeconds
const SESSION_SHORT = COMBAT.session.shortSeconds
const BOSS_AT_NORMAL = COMBAT.session.bossAtSecondsNormal
const BOSS_AT_SHORT = COMBAT.session.bossAtSecondsShort
const INPUT_BUFFER_MS = COMBAT.player.inputBufferMs
const ICE_RADIUS = 5
const QUALITY_ORDER = ['high', 'medium', 'low'] as const
type Quality = (typeof QUALITY_ORDER)[number]

/* ---------- Renderer init ---------- */
let rendererHandle: RendererHandle | null = null
let renderer: any = null
let rendererKind = '未知'
let renderScale = 1
let shadowsEnabled = true
let particleCap = 900

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
if (reducedMotion) particleCap = Math.floor(particleCap * 0.5)

function applyQuality(q: Quality, notify = true) {
  if (q === 'high') {
    renderScale = 1
    shadowsEnabled = true
    particleCap = reducedMotion ? 450 : 900
  } else if (q === 'medium') {
    renderScale = 0.75
    shadowsEnabled = true
    particleCap = reducedMotion ? 320 : 650
  } else {
    renderScale = 0.55
    shadowsEnabled = false
    particleCap = reducedMotion ? 180 : 380
  }
  if (renderer) {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2) * renderScale)
    renderer.shadowMap.enabled = shadowsEnabled
  }
  if (notify) showToast(`畫質：${q === 'high' ? '高' : q === 'medium' ? '中' : '低'}`, 1200)
}
let currentQuality: Quality = 'high'
let qualityAutoMode = true
let frameTimes: number[] = []
let lastFrameTime = performance.now()

const audio = new GameAudio()
let muted = false
audio.muted = muted

function setQualityFromAuto(avgMs: number) {
  if (!qualityAutoMode) return
  let next: Quality = currentQuality
  if (avgMs > 22 && currentQuality === 'high') next = 'medium'
  else if (avgMs > 26 && currentQuality === 'medium') next = 'low'
  else if (avgMs < 16 && currentQuality === 'low') next = 'medium'
  else if (avgMs < 13 && currentQuality === 'medium') next = 'high'
  if (next !== currentQuality) {
    currentQuality = next
    applyQuality(currentQuality, false)
    showToast(`自動畫質調整至 ${currentQuality === 'high' ? '高' : currentQuality === 'medium' ? '中' : '低'}`, 1200)
  }
}

async function initRenderer() {
  startBtn.disabled = true
  shortBtn.disabled = true
  try {
    rendererHandle = await createRenderer(gameRoot)
    renderer = rendererHandle.renderer
    rendererKind = rendererHandle.kind
    renderer.setSize(window.innerWidth, window.innerHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2) * renderScale)
    renderer.shadowMap.enabled = shadowsEnabled
    if (renderer.shadowMap) renderer.shadowMap.type = THREE.PCFSoftShadowMap
    if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.domElement.addEventListener('contextmenu', (e: Event) => e.preventDefault())
    if (renderer.xr) renderer.xr.enabled = false
    rendererNote.textContent = `渲染器：${rendererKind}`
    startBtn.disabled = false
    shortBtn.disabled = false
  } catch (e) {
    rendererNote.textContent = '無法初始化渲染器，請確認瀏覽器支援 WebGL/WebGPU。'
    showToast('渲染器初始化失敗', 3000)
  }
}

initRenderer()

/* ---------- Scene ---------- */
const scene = new THREE.Scene()
scene.background = new THREE.Color(0x0b1020)
scene.fog = new THREE.Fog(0x0b1020, 12, 90)

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 160)
camera.position.set(0, 8, 14)

const hemi = new THREE.HemisphereLight(0xbfd4ff, 0x08080c, 1.5)
scene.add(hemi)
const sun = new THREE.DirectionalLight(0xffffff, 2.2)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
sun.shadow.camera.left = -45
sun.shadow.camera.right = 45
sun.shadow.camera.top = 45
sun.shadow.camera.bottom = -45
sun.shadow.camera.near = 1
sun.shadow.camera.far = 100
sun.shadow.bias = -0.0004
sun.position.set(18, 30, 14)
scene.add(sun)

/* ---------- Basic procedural textures ---------- */
function makeGridTexture(bg = '#1b2530', line = '#3d5266', gridSize = 64): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = gridSize * 2
  canvas.height = gridSize * 2
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.strokeStyle = line
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(0, gridSize)
  ctx.lineTo(canvas.width, gridSize)
  ctx.moveTo(gridSize, 0)
  ctx.lineTo(gridSize, canvas.height)
  ctx.stroke()
  ctx.strokeStyle = '#26344a'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, gridSize / 2)
  ctx.lineTo(canvas.width, gridSize / 2)
  ctx.moveTo(gridSize / 2, 0)
  ctx.lineTo(gridSize / 2, canvas.height)
  ctx.stroke()
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(10, 12)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
function makeConveyorTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#151b26'
  ctx.fillRect(0, 0, 256, 256)
  ctx.fillStyle = '#2e3f55'
  for (let i = 0; i < 8; i++) {
    const y = i * 32
    ctx.fillRect(0, y, 256, 14)
    ctx.fillStyle = '#1b2736'
    ctx.fillRect(0, y + 14, 256, 4)
    ctx.fillStyle = '#2e3f55'
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(2, 3)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

const floorTex = makeGridTexture()
const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.7, metalness: 0.2 })
const floor = new THREE.Mesh(new THREE.PlaneGeometry(BOUNDS.maxX - BOUNDS.minX, BOUNDS.maxZ - BOUNDS.minZ), floorMat)
floor.rotation.x = -Math.PI / 2
floor.position.set((BOUNDS.minX + BOUNDS.maxX) / 2, -0.1, (BOUNDS.minZ + BOUNDS.maxZ) / 2)
floor.receiveShadow = true
scene.add(floor)

const conveyorTex = makeConveyorTexture()
const conveyorMat = new THREE.MeshStandardMaterial({ map: conveyorTex, roughness: 0.55, metalness: 0.3 })
const conveyorMeshes: THREE.Mesh[] = []
function addConveyor(x: number, z: number, w = 4, d = 1.6) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.25, d), conveyorMat)
  m.position.set(x, 0.1, z)
  m.receiveShadow = true
  m.castShadow = false
  scene.add(m)
  conveyorMeshes.push(m)
}
addConveyor(-12, -8, 6, 2)
addConveyor(10, -9, 5, 2)
addConveyor(2, -4, 4, 1.5)

/* Walls */
const wallHeight = 5
const wallMat = new THREE.MeshStandardMaterial({ color: 0x1f2c3a, roughness: 0.5, metalness: 0.6 })
function addWall(x: number, z: number, w: number, d: number, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, wallHeight, d), wallMat)
  m.position.set(x, wallHeight / 2, z)
  m.rotation.y = ry
  m.castShadow = true
  m.receiveShadow = true
  scene.add(m)
}
addWall((BOUNDS.minX + BOUNDS.maxX) / 2, BOUNDS.minZ, BOUNDS.maxX - BOUNDS.minX + 2, 1)
addWall((BOUNDS.minX + BOUNDS.maxX) / 2, BOUNDS.maxZ, BOUNDS.maxX - BOUNDS.minX + 2, 1)
addWall(BOUNDS.minX, (BOUNDS.minZ + BOUNDS.maxZ) / 2, 1, BOUNDS.maxZ - BOUNDS.minZ + 2)
addWall(BOUNDS.maxX, (BOUNDS.minZ + BOUNDS.maxZ) / 2, 1, BOUNDS.maxZ - BOUNDS.minZ + 2)

/* Freezer door */
const doorGroup = new THREE.Group()
const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(8, 5.8, 0.5), new THREE.MeshStandardMaterial({ color: 0x82a8c8, roughness: 0.25, metalness: 0.8 }))
doorPanel.castShadow = true
doorPanel.receiveShadow = true
doorGroup.add(doorPanel)
const doorHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.8, 10), new THREE.MeshStandardMaterial({ color: 0x3b4a5c, metalness: 0.9, roughness: 0.3 }))
doorHandle.rotation.z = Math.PI / 2
doorHandle.position.set(2.8, 2.4, 0.32)
doorGroup.add(doorHandle)
doorGroup.position.set(0, 2.9, BOUNDS.maxZ - 0.35)
scene.add(doorGroup)

/* Static equipment colliders AABB */
interface AABB { minX: number; maxX: number; minZ: number; maxZ: number }
const colliderAABBs: AABB[] = [
  { minX: BOUNDS.minX, maxX: BOUNDS.maxX, minZ: BOUNDS.minZ, maxZ: BOUNDS.minZ + 0.6 },
  { minX: BOUNDS.minX, maxX: BOUNDS.maxX, minZ: BOUNDS.maxZ - 0.6, maxZ: BOUNDS.maxZ },
  { minX: BOUNDS.minX, maxX: BOUNDS.minX + 0.6, minZ: BOUNDS.minZ, maxZ: BOUNDS.maxZ },
  { minX: BOUNDS.maxX - 0.6, maxX: BOUNDS.maxX, minZ: BOUNDS.minZ, maxZ: BOUNDS.maxZ }
]
function addBoxCollider(mesh: THREE.Mesh, pad = 0.2) {
  const box = new THREE.Box3().setFromObject(mesh)
  colliderAABBs.push({ minX: box.min.x - pad, maxX: box.max.x + pad, minZ: box.min.z - pad, maxZ: box.max.z + pad })
}

function addTank(x: number, z: number, r = 1.1, h = 3.2) {
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 16), new THREE.MeshStandardMaterial({ color: 0x9baebf, roughness: 0.2, metalness: 0.9 }))
  tank.position.set(x, h / 2, z)
  tank.castShadow = true
  tank.receiveShadow = true
  scene.add(tank)
  const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 0.6, 10, 8), new THREE.MeshStandardMaterial({ color: 0x3f4c5e, roughness: 0.4, metalness: 0.6 }))
  cap.position.set(x, h, z)
  cap.castShadow = true
  scene.add(cap)
  addBoxCollider(tank)
}
function addCrate(x: number, z: number, s = 1.3) {
  const crate = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), new THREE.MeshStandardMaterial({ color: 0x6d7c8a, roughness: 0.5, metalness: 0.4 }))
  crate.position.set(x, s / 2, z)
  crate.rotation.y = (x + z) * 0.1
  crate.castShadow = true
  crate.receiveShadow = true
  scene.add(crate)
  addBoxCollider(crate)
}
function addPipe(x: number, z: number, length = 6, radius = 0.4) {
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 8), new THREE.MeshStandardMaterial({ color: 0x8ca3b5, roughness: 0.3, metalness: 0.8 }))
  pipe.rotation.z = Math.PI / 2
  pipe.position.set(x, 1.2, z)
  pipe.castShadow = true
  pipe.receiveShadow = true
  scene.add(pipe)
  addBoxCollider(pipe)
}
addTank(-18, -9, 1.2, 3.5)
addTank(18, -10, 1.5, 4.2)
addTank(-19, 8, 1.3, 3.0)
addTank(19, 4, 1.1, 3.2)
addCrate(-14, -6, 1.5)
addCrate(12, -7, 1.4)
addCrate(6, 10, 1.2)
addCrate(-8, 11, 1.6)
addPipe(-9, -10, 7, 0.5)
addPipe(11, -5, 6, 0.45)
addPipe(-16, 11, 5, 0.5)

/* Hanging lights */
const lightGroup = new THREE.Group()
for (let i = -2; i <= 2; i++) {
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshStandardMaterial({ color: 0xd9e6ff, emissive: 0x5a7aa8, emissiveIntensity: 1.4, roughness: 0.2 }))
  bulb.position.set(i * 9, 8.5, 0)
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3, 5), new THREE.MeshStandardMaterial({ color: 0x222a33 }))
  wire.position.set(i * 9, 7, 0)
  lightGroup.add(bulb, wire)
}
scene.add(lightGroup)

/* Ice crystals decorative */
for (let i = 0; i < 14; i++) {
  const crystal = new THREE.Mesh(new THREE.ConeGeometry(0.5 + Math.random() * 0.7, 1.5 + Math.random() * 2.4, 6), new THREE.MeshStandardMaterial({ color: 0x7fb7d8, emissive: 0x143c55, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.8 }))
  crystal.position.set((Math.random() - 0.5) * 38, 0.8, (Math.random() - 0.5) * 24)
  crystal.rotation.set(Math.random() * 0.4, Math.random() * Math.PI, Math.random() * 0.4)
  crystal.castShadow = true
  scene.add(crystal)
}

/* ---------- Physics adapter ---------- */
const physics = new SimplePhysicsAdapter()
const fragmentPool = new FragmentPool(physics, 80)

/* ---------- Particle pool ---------- */
interface Particle {
  x: number; y: number; z: number
  vx: number; vy: number; vz: number
  life: number; maxLife: number
  r: number; g: number; b: number; size: number
  gravity: number
}
class ParticlePool {
  mesh: THREE.Points
  positions: Float32Array
  colors: Float32Array
  particles: Particle[]
  max: number
  cursor = 0
  constructor(max: number) {
    this.max = max
    this.particles = []
    this.positions = new Float32Array(max * 3)
    this.colors = new Float32Array(max * 3)
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(this.colors, 3))
    const mat = new THREE.PointsMaterial({ size: 0.25, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })
    this.mesh = new THREE.Points(geo, mat)
    this.mesh.frustumCulled = false
    scene.add(this.mesh)
  }
  spawn(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, color: THREE.Color, size = 0.25, gravity = 8) {
    if (this.particles.length >= this.max) return
    this.particles.push({ x, y, z, vx, vy, vz, life, maxLife: life, r: color.r, g: color.g, b: color.b, size, gravity })
  }
  update(dt: number) {
    let write = 0
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i]
      p.life -= dt
      if (p.life <= 0) continue
      p.vy -= p.gravity * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.z += p.vz * dt
      if (p.y < 0.1) { p.y = 0.1; p.vy *= -0.4; p.vx *= 0.8; p.vz *= 0.8 }
      const i3 = write * 3
      this.positions[i3] = p.x
      this.positions[i3 + 1] = p.y
      this.positions[i3 + 2] = p.z
      const alpha = Math.max(0, p.life / p.maxLife)
      this.colors[i3] = p.r * alpha
      this.colors[i3 + 1] = p.g * alpha
      this.colors[i3 + 2] = p.b * alpha
      this.particles[write] = p
      write++
    }
    this.particles.length = write
    ;(this.mesh.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true
    ;(this.mesh.geometry.getAttribute('color') as THREE.BufferAttribute).needsUpdate = true
    this.mesh.geometry.setDrawRange(0, write)
  }
  burst(pos: THREE.Vector3, color: THREE.Color, count: number, speed = 4, life = 0.8, size = 0.25) {
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      const v = speed * (0.5 + Math.random() * 0.8)
      this.spawn(pos.x, pos.y, pos.z, Math.sin(phi) * Math.cos(theta) * v, Math.cos(phi) * v * 0.8 + 2, Math.sin(phi) * Math.sin(theta) * v, life * (0.6 + Math.random() * 0.8), color, size, 7)
    }
  }
}
const particles = new ParticlePool(particleCap)

/* ---------- Shockwave rings pool ---------- */
class ShockwaveRing {
  mesh: THREE.Mesh
  life = 0
  maxLife = 0
  active = false
  constructor() {
    const geo = new THREE.TorusGeometry(1, 0.1, 8, 48)
    const mat = new THREE.MeshBasicMaterial({ color: 0x88ccff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })
    this.mesh = new THREE.Mesh(geo, mat)
    this.mesh.visible = false
    this.mesh.rotation.x = -Math.PI / 2
    scene.add(this.mesh)
  }
  fire(pos: THREE.Vector3, maxR: number, life = 0.5, color = 0x88ccff) {
    this.mesh.position.set(pos.x, 0.3, pos.z)
    this.active = true
    this.life = life
    this.maxLife = life
    ;(this.mesh.material as THREE.MeshBasicMaterial).color.setHex(color)
  }
  update(dt: number) {
    if (!this.active) return
    this.life -= dt
    if (this.life <= 0) { this.active = false; this.mesh.visible = false; return }
    const t = 1 - this.life / this.maxLife
    this.mesh.visible = true
    const s = t * 8
    this.mesh.scale.set(s, s, s)
    ;(this.mesh.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - t)
  }
}
const shockwaveRings: ShockwaveRing[] = []
for (let i = 0; i < 5; i++) shockwaveRings.push(new ShockwaveRing())

/* ---------- Damage number DOM pool ---------- */
const damageNumbers: HTMLDivElement[] = []
const MAX_DAMAGE_NUMBERS = 12
for (let i = 0; i < MAX_DAMAGE_NUMBERS; i++) {
  const div = document.createElement('div')
  div.className = 'damage-number'
  div.style.position = 'absolute'
  div.style.pointerEvents = 'none'
  div.style.fontWeight = 'bold'
  div.style.textShadow = '0 0 6px #000'
  div.style.display = 'none'
  div.style.zIndex = '30'
  gameRoot.appendChild(div)
  damageNumbers.push(div)
}
let damageCursor = 0
function spawnDamageNumber(worldPos: THREE.Vector3, amount: number, color = '#ffcc66') {
  const div = damageNumbers[damageCursor]
  damageCursor = (damageCursor + 1) % MAX_DAMAGE_NUMBERS
  const v = worldPos.clone().project(camera)
  if (v.z > 1) return
  const x = (v.x * 0.5 + 0.5) * window.innerWidth
  const y = (-v.y * 0.5 + 0.5) * window.innerHeight
  div.style.display = 'block'
  div.style.left = `${x}px`
  div.style.top = `${y}px`
  div.textContent = Math.round(amount).toString()
  div.style.color = color
  div.style.transform = 'translate(-50%, -100%)'
  div.style.transition = 'none'
  div.style.opacity = '1'
  div.style.fontSize = '18px'
  div.animate([{ transform: 'translate(-50%, -100%)', opacity: 1 }, { transform: 'translate(-50%, -180%)', opacity: 0 }], { duration: 700, easing: 'ease-out' }).onfinish = () => { div.style.display = 'none' }
}

/* ---------- Projectile ---------- */
interface Projectile {
  mesh: THREE.Group
  vel: THREE.Vector3
  life: number
  radius: number
  damage: number
  owner: 'player' | 'enemy' | 'boss'
  active: boolean
  trail: THREE.Mesh
  color: number
}
let projectiles: Projectile[] = []
function makeProjectileMesh(color: number, radius = 0.35): THREE.Group {
  const g = new THREE.Group()
  const core = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 8), new THREE.MeshBasicMaterial({ color }))
  const trail = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.35, 1.2, 6), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending }))
  trail.rotation.x = Math.PI / 2
  trail.position.z = -0.5
  g.add(core, trail)
  return g
}
function spawnProjectile(pos: THREE.Vector3, vel: THREE.Vector3, damage: number, owner: 'player' | 'enemy' | 'boss', color = 0xffaa33, radius = 0.35, life = 3) {
  const g = makeProjectileMesh(color, radius)
  g.position.copy(pos)
  g.lookAt(pos.clone().add(vel))
  scene.add(g)
  const proj: Projectile = { mesh: g, vel: vel.clone(), life, radius, damage, owner, active: true, trail: g.children[1] as THREE.Mesh, color }
  projectiles.push(proj)
}
function updateProjectiles(dt: number) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i]
    if (!p.active) continue
    p.life -= dt
    p.mesh.position.addScaledVector(p.vel, dt)
    p.trail.scale.x = 1 + Math.random() * 0.2
    p.trail.scale.y = 1 + Math.random() * 0.2
    if (p.life <= 0 || p.mesh.position.y < 0 || Math.abs(p.mesh.position.x) > 50 || Math.abs(p.mesh.position.z) > 55) {
      scene.remove(p.mesh)
      p.active = false
      projectiles.splice(i, 1)
    }
  }
}

/* ---------- Weapon trail ---------- */
const weaponTrailGroup = new THREE.Group()
scene.add(weaponTrailGroup)
const trailGeo = new THREE.PlaneGeometry(2.4, 0.7)
const trailMat = new THREE.MeshBasicMaterial({ color: 0xaaeeee, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
const weaponTrail = new THREE.Mesh(trailGeo, trailMat)
weaponTrailGroup.add(weaponTrail)
let weaponTrailTimer = 0
function showWeaponTrail(visible: boolean) {
  weaponTrail.visible = visible
  if (visible) { weaponTrailTimer = 0.12; trailMat.opacity = 0.7 }
}
function updateWeaponTrail(dt: number) {
  if (weaponTrailTimer > 0) {
    weaponTrailTimer -= dt
    trailMat.opacity = Math.max(0, weaponTrailTimer / 0.12) * 0.7
    const scale = 1 + (0.12 - weaponTrailTimer) * 5
    weaponTrail.scale.set(scale, 1, 1)
  } else if (weaponTrail.visible) {
    weaponTrail.visible = false
  }
}

/* ---------- Hero ---------- */
const hero = new THREE.Group()
const heroTorso = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.4, 0.9), new THREE.MeshStandardMaterial({ color: 0x85a5c0, roughness: 0.3, metalness: 0.7 }))
heroTorso.position.y = 2.1
heroTorso.castShadow = true
hero.add(heroTorso)
const heroHead = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), new THREE.MeshStandardMaterial({ color: 0xcfe0f5, roughness: 0.25, metalness: 0.4 }))
heroHead.position.y = 4.0
heroHead.castShadow = true
hero.add(heroHead)
const heroCore = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x5ad0ff, emissiveIntensity: 2.2, roughness: 0.1, metalness: 0.2 }))
heroCore.position.set(0, 2.35, 0.68)
hero.add(heroCore)
const heroArmL = new THREE.Group()
heroArmL.position.set(-1.0, 2.9, 0)
const armLMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.7, 4, 10), new THREE.MeshStandardMaterial({ color: 0x7b9ab5, roughness: 0.35, metalness: 0.6 }))
armLMesh.position.y = -0.7
heroArmL.add(armLMesh)
hero.add(heroArmL)
const heroArmR = new THREE.Group()
heroArmR.position.set(1.0, 2.9, 0)
const armRMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.7, 4, 10), new THREE.MeshStandardMaterial({ color: 0x7b9ab5, roughness: 0.35, metalness: 0.6 }))
armRMesh.position.y = -0.7
heroArmR.add(armRMesh)
hero.add(heroArmR)
const heroWeapon = new THREE.Group()
heroWeapon.position.set(1.4, 2.1, 0.9)
const weaponCore = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.7, 3.8), new THREE.MeshStandardMaterial({ color: 0x3e586e, roughness: 0.2, metalness: 0.85 }))
weaponCore.castShadow = true
heroWeapon.add(weaponCore)
const weaponTip = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.6, 8), new THREE.MeshStandardMaterial({ color: 0x7ad4ff, emissive: 0x2b8fd0, emissiveIntensity: 1.6, roughness: 0.15, metalness: 0.4 }))
weaponTip.rotation.x = Math.PI / 2
weaponTip.position.set(0, 0, 2.1)
heroWeapon.add(weaponTip)
heroWeapon.add(weaponTrailGroup)
weaponTrailGroup.position.set(0, 0.3, 1.9)
weaponTrailGroup.rotation.x = 0.3
hero.add(heroWeapon)
const heroLegL = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.6, 4, 8), new THREE.MeshStandardMaterial({ color: 0x60748a, roughness: 0.45, metalness: 0.5 }))
heroLegL.position.set(-0.5, 0.8, 0)
heroLegL.castShadow = true
hero.add(heroLegL)
const heroLegR = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.6, 4, 8), new THREE.MeshStandardMaterial({ color: 0x60748a, roughness: 0.45, metalness: 0.5 }))
heroLegR.position.set(0.5, 0.8, 0)
heroLegR.castShadow = true
hero.add(heroLegR)
hero.position.set(0, 0, 0)
scene.add(hero)

const heroForward = new THREE.Vector3(0, 0, 1)
let heroVel = new THREE.Vector3()
let heroFacing = new THREE.Vector3(0, 0, 1)
let heroBobPhase = 0
let dashTimer = 0
let dashCooldownTimer = 0
let dashFxTimer = 0
let playerInvulnTimer = 0
let attackTimer = 0
let attackCooldownTimer = 0
let comboStep = 0
let attackQueued = false
let pendingAction: { type: string; time: number } | null = null

function getHeroPos() { return hero.position }

/* ---------- Enemy base ---------- */
interface EnemyState {
  mesh: THREE.Group
  hp: number
  maxHp: number
  speed: number
  damage: number
  attackRange: number
  attackWindup: number
  attackCd: number
  attackCdTimer: number
  windupTimer: number
  state: 'chase' | 'windup' | 'stunned' | 'slow'
  stunTimer: number
  slowTimer: number
  separation: number
  radius: number
  hpBarBg: THREE.Mesh
  hpBarFill: THREE.Mesh
  telegraph: THREE.Mesh
  flashTimer: number
  flashMaterials: THREE.MeshStandardMaterial[]
  baseScale: number
  boss?: boolean
  coreExposed?: boolean
  phase?: number
  summonCd?: number
  chargeTimer: number
  chargeDir: THREE.Vector3
  slamTimer: number
  active: boolean
}
let enemies: EnemyState[] = []

function createEnemyMesh(boss = false): { group: THREE.Group; mats: THREE.MeshStandardMaterial[] } {
  const group = new THREE.Group()
  const mats: THREE.MeshStandardMaterial[] = []
  const bodyColor = boss ? 0x73c8e8 : 0x88d4f0
  const body = new THREE.Mesh(new THREE.SphereGeometry(boss ? 1.2 : 0.55, 12, 10), new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.2, metalness: 0.1, emissive: boss ? 0x16507a : 0x0e3a50, emissiveIntensity: boss ? 0.8 : 0.5 }))
  body.castShadow = true
  group.add(body)
  mats.push(body.material as THREE.MeshStandardMaterial)
  const spikeMat = new THREE.MeshStandardMaterial({ color: 0xade0ff, roughness: 0.15, metalness: 0.3 })
  for (let i = 0; i < (boss ? 10 : 5); i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.22, boss ? 1.1 : 0.7, 6), spikeMat)
    const angle = (i / (boss ? 10 : 5)) * Math.PI * 2
    spike.position.set(Math.cos(angle) * 0.9, 0.5, Math.sin(angle) * 0.9)
    spike.rotation.x = Math.cos(angle) * 0.9
    spike.rotation.z = Math.sin(angle) * 0.9
    group.add(spike)
    mats.push(spike.material as THREE.MeshStandardMaterial)
  }
  if (boss) {
    const crown = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1.2, 6), new THREE.MeshStandardMaterial({ color: 0x9adcff, roughness: 0.1, metalness: 0.4, emissive: 0x0e4c70, emissiveIntensity: 0.7 }))
    crown.position.y = 1.4
    crown.rotation.y = Math.PI / 6
    group.add(crown)
    mats.push(crown.material as THREE.MeshStandardMaterial)
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x95e0ff, emissiveIntensity: 1.8, roughness: 0.1, metalness: 0.2 }))
    core.position.set(0, 0.3, 1.0)
    group.add(core)
    mats.push(core.material as THREE.MeshStandardMaterial)
  }
  return { group, mats }
}

function createEnemy(x: number, z: number, waveNumber: number, boss = false, phase = 1): EnemyState {
  const { group, mats } = createEnemyMesh(boss)
  const scale = boss ? 3 : (1 + waveNumber * 0.15)
  group.scale.setScalar(scale)
  group.position.set(x, boss ? 3.2 : 0.8, z)
  scene.add(group)
  const hp = boss ? BOSS_HP : ENEMY_HP_BASE * (1 + waveNumber * 0.6)
  const hpBarBg = new THREE.Mesh(new THREE.PlaneGeometry(boss ? 4.2 : 1.4, boss ? 0.4 : 0.18), new THREE.MeshBasicMaterial({ color: 0x330000 }))
  hpBarBg.position.y = boss ? 7.2 : 1.6
  hpBarBg.renderOrder = 10
  const hpBarFill = new THREE.Mesh(new THREE.PlaneGeometry(boss ? 4.2 : 1.4, boss ? 0.4 : 0.18), new THREE.MeshBasicMaterial({ color: boss ? 0x66eeff : 0xff6655 }))
  hpBarFill.position.z = -0.01
  hpBarFill.renderOrder = 11
  hpBarBg.add(hpBarFill)
  group.add(hpBarBg)
  const telegraph = new THREE.Mesh(new THREE.TorusGeometry(boss ? 2.2 : 1.1, 0.08, 6, 24), new THREE.MeshBasicMaterial({ color: 0xff4400, transparent: true, opacity: 0 }))
  telegraph.rotation.x = -Math.PI / 2
  telegraph.position.y = 0.2
  telegraph.visible = false
  group.add(telegraph)
  return {
    mesh: group, hp, maxHp: hp, speed: boss ? BOSS_SPEED : ENEMY_SPEED * (1 + waveNumber * 0.08),
    damage: boss ? BOSS_DAMAGE : ENEMY_DAMAGE, attackRange: boss ? BOSS_ATTACK_RANGE : ENEMY_ATTACK_RANGE,
    attackWindup: boss ? 800 : ENEMY_WINDUP, attackCd: boss ? 1400 : ENEMY_ATTACK_CD, attackCdTimer: Math.random() * 1.5,
    windupTimer: 0, state: 'chase', stunTimer: 0, slowTimer: 0, separation: boss ? 4 : ENEMY_SEPARATION, radius: boss ? 2.2 : 0.8,
    hpBarBg, hpBarFill, telegraph, flashTimer: 0, flashMaterials: mats, baseScale: scale, active: true,
    boss, coreExposed: false, phase, summonCd: boss ? 5 : 0, chargeTimer: 0, chargeDir: new THREE.Vector3(), slamTimer: 0
  }
}

function updateEnemyHPBar(e: EnemyState) {
  const pct = clamp(e.hp / e.maxHp, 0, 1)
  e.hpBarFill.scale.x = pct
  e.hpBarFill.position.x = -((1 - pct) * (e.boss ? 4.2 : 1.4)) / 2
  ;(e.hpBarFill.material as THREE.MeshBasicMaterial).color.setHex(pct > 0.4 ? (e.boss ? 0x66eeff : 0xff6655) : 0xff3333)
}
function updateEnemyFlash(e: EnemyState, dt: number) {
  if (e.flashTimer > 0) {
    e.flashTimer -= dt
    const f = Math.max(0, e.flashTimer / 0.12)
    for (const m of e.flashMaterials) {
      m.emissiveIntensity = f * 3 + (e.boss ? 0.8 : 0.5)
    }
  } else {
    for (const m of e.flashMaterials) {
      m.emissiveIntensity = e.boss ? (e.coreExposed ? 2.2 : 0.8) : 0.5
    }
  }
}
function killEnemy(e: EnemyState) {
  if (!e.active) return
  e.active = false
  scene.remove(e.mesh)
  kills++
  score += e.boss ? 2500 : 100
  comboHit()
  particles.burst(e.mesh.position, new THREE.Color(0x77ccee), e.boss ? 60 : 20, 6, 0.8)
  if (e.boss) {
    bossActive = false
    bossDefeated = true
  }
}

/* ---------- Destructible props ---------- */
interface Destructible {
  group: THREE.Group
  hp: number
  maxHp: number
  active: boolean
  parts: THREE.MeshStandardMaterial[]
}
const destructibles: Destructible[] = []
function createDestructible(x: number, z: number, type: 'pillar' | 'crate', scale = 1.2) {
  const group = new THREE.Group()
  const mats: THREE.MeshStandardMaterial[] = []
  if (type === 'pillar') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.8 * scale, 1.0 * scale, 6 * scale, 8), new THREE.MeshStandardMaterial({ color: 0x9ac6e8, roughness: 0.15, metalness: 0.2, emissive: 0x133a52, emissiveIntensity: 0.6 }))
    base.position.y = 3 * scale
    base.castShadow = true
    base.receiveShadow = true
    group.add(base)
    mats.push(base.material as THREE.MeshStandardMaterial)
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.9 * scale, 1.8 * scale, 6), new THREE.MeshStandardMaterial({ color: 0xa2d7f5, roughness: 0.1, metalness: 0.3, emissive: 0x1a5275, emissiveIntensity: 0.5 }))
    cap.position.y = 6 * scale
    cap.castShadow = true
    group.add(cap)
    mats.push(cap.material as THREE.MeshStandardMaterial)
  } else {
    const box = new THREE.Mesh(new THREE.BoxGeometry(2.2 * scale, 2.2 * scale, 2.2 * scale), new THREE.MeshStandardMaterial({ color: 0xaad2ee, roughness: 0.25, metalness: 0.4, emissive: 0x0e3048, emissiveIntensity: 0.5 }))
    box.position.y = 1.1 * scale
    box.castShadow = true
    box.receiveShadow = true
    group.add(box)
    mats.push(box.material as THREE.MeshStandardMaterial)
  }
  group.position.set(x, 0, z)
  scene.add(group)
  const hp = type === 'pillar' ? 90 : 60
  destructibles.push({ group, hp, maxHp: hp, active: true, parts: mats })
}
for (let i = 0; i < 8; i++) createDestructible(-18 + i * 5, -11 + (i % 3) * 2, 'pillar', 1.0 + (i % 2) * 0.2)
for (let i = 0; i < 6; i++) createDestructible(-15 + i * 6, 9 + (i % 2) * 2, 'crate', 1.1)

/* Fragments */
interface Fragment {
  mesh: THREE.Mesh
  vel: THREE.Vector3
  life: number
  spin: THREE.Vector3
  active: boolean
}
const fragments: Fragment[] = []
function spawnFragments(pos: THREE.Vector3, color: THREE.Color) {
  fragmentPool.spawn(pos.x, pos.z, 5, 3)
  const count = 5
  for (let i = 0; i < count; i++) {
    const box = new THREE.BoxGeometry(0.6, 0.6, 0.6)
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.4 })
    const mesh = new THREE.Mesh(box, mat)
    mesh.position.copy(pos).add(new THREE.Vector3((Math.random() - 0.5) * 1.5, Math.random() * 1.5, (Math.random() - 0.5) * 1.5))
    mesh.castShadow = true
    scene.add(mesh)
    fragments.push({ mesh, vel: new THREE.Vector3((Math.random() - 0.5) * 5, Math.random() * 5 + 3, (Math.random() - 0.5) * 5), life: 2.5, spin: new THREE.Vector3(Math.random() * 4, Math.random() * 4, Math.random() * 4), active: true })
  }
}
function updateFragments(dt: number) {
  fragmentPool.update(dt)
  for (let i = fragments.length - 1; i >= 0; i--) {
    const f = fragments[i]
    if (!f.active) continue
    f.life -= dt
    f.vel.y -= 12 * dt
    f.mesh.position.addScaledVector(f.vel, dt)
    f.mesh.rotation.x += f.spin.x * dt
    f.mesh.rotation.y += f.spin.y * dt
    if (f.mesh.position.y < 0.3) { f.mesh.position.y = 0.3; f.vel.y *= -0.4; f.vel.x *= 0.7; f.vel.z *= 0.7 }
    if (f.life <= 0) {
      scene.remove(f.mesh)
      f.active = false
      fragments.splice(i, 1)
    }
  }
}

/* ---------- Game state ---------- */
type Phase = 'menu' | 'playing' | 'paused' | 'result'
let phase: Phase = 'menu'
let sessionDuration: number = SESSION_NORMAL
let sessionTime = 0
let bossTimer: number = BOSS_AT_NORMAL
let bossAtTime: number = BOSS_AT_NORMAL
let bossActive = false
let bossSpawned = false
let bossDefeated = false
let wave = 0
let waveTimer = 4
let enemiesAlive = 0
let score = 0
let kills = 0
let bestCombo = 0
let comboCount = 0
let comboTime = 0
let playerHp: number = PLAYER_MAX_HP
let playerEnergy: number = 0
let hitStopTimer = 0
let slowmoTimer = 0
let screenShakeTimer = 0
let screenShakeMag = 0
let elapsedForStats = 0
let autoDegradeHysteresis = 0
let combo = new ComboTracker()
let energyMeter = new EnergyMeter(PLAYER_ENERGY_MAX)
let attackCooldown = new Cooldown(PLAYER_ATTACK_INTERVAL)
let dashCooldown = new Cooldown(DASH_COOLDOWN)
let fireCooldown = new Cooldown(COMBAT.skills.fire.cooldown)
let iceCooldown = new Cooldown(COMBAT.skills.ice.cooldown)
let electricCooldown = new Cooldown(COMBAT.skills.electric.cooldown)
let ultimateAvailable = false
let lastTime = performance.now()

function resetGame(short = false) {
  // Clear enemies
  for (const e of enemies) scene.remove(e.mesh)
  enemies.length = 0
  for (const p of projectiles) scene.remove(p.mesh)
  projectiles.length = 0
  for (const d of destructibles) {
    d.active = true
    d.hp = d.maxHp
    d.group.visible = true
  }
  for (const f of fragments) scene.remove(f.mesh)
  fragments.length = 0
  particles.particles.length = 0
  bossDefeated = false
  bossActive = false
  bossSpawned = false
  wave = 0
  waveTimer = 0.5
  sessionTime = 0
  sessionDuration = short ? SESSION_SHORT : SESSION_NORMAL
  bossAtTime = short ? BOSS_AT_SHORT : BOSS_AT_NORMAL
  bossTimer = bossAtTime
  playerHp = PLAYER_MAX_HP
  playerEnergy = 0
  score = 0
  kills = 0
  bestCombo = 0
  comboCount = 0
  comboTime = 0
  hitStopTimer = 0
  slowmoTimer = 0
  screenShakeTimer = 0
  playerInvulnTimer = 0
  dashTimer = 0
  dashCooldownTimer = 0
  attackTimer = 0
  attackCooldownTimer = 0
  comboStep = 0
  attackQueued = false
  pendingAction = null
  hero.position.set(0, 0, 0)
  heroVel.set(0, 0, 0)
  heroFacing.set(0, 0, 1)
  camera.position.set(0, 8, 14)
  cameraYaw = 0
  cameraPitch = 0.45
  bossBarWrap.classList.add(hiddenCls)
  damageVignette.classList.add(hiddenCls)
  speedLines.classList.add(hiddenCls)
  resultScreen.classList.add(hiddenCls)
  startScreen.classList.add(hiddenCls)
  touchControls.classList.toggle(hiddenCls, false)
  hud.classList.remove(hiddenCls)
  combo.reset()
  energyMeter = new EnergyMeter(PLAYER_ENERGY_MAX)
  attackCooldown = new Cooldown(PLAYER_ATTACK_INTERVAL)
  dashCooldown = new Cooldown(DASH_COOLDOWN)
  fireCooldown = new Cooldown(COMBAT.skills.fire.cooldown)
  iceCooldown = new Cooldown(COMBAT.skills.ice.cooldown)
  electricCooldown = new Cooldown(COMBAT.skills.electric.cooldown)
  frameTimes = []
  updateHUD(true)
  spawnInitialWave()
  phase = 'playing'
}

function startGame(short = false) {
  resetGame(short)
  showToast(short ? '短程模式：BOSS 提早降臨！' : '冷凍庫淨化任務開始！', 1800)
  audio.play('electric')
}

/* ---------- Camera control ---------- */
let cameraYaw = 0
let cameraPitch = 0.45
const cameraTarget = new THREE.Vector3()
const cameraLook = new THREE.Vector3()
const desiredCamPos = new THREE.Vector3()
const tmpV = new THREE.Vector3()
const tmpV2 = new THREE.Vector3()

function updateCamera(dt: number) {
  if (phase !== 'playing') return
  const heroPos = hero.position
  const desiredOffset = new THREE.Vector3(
    -Math.sin(cameraYaw) * 12,
    7.5 + cameraPitch * 5,
    -Math.cos(cameraYaw) * 12
  )
  desiredCamPos.copy(heroPos).add(desiredOffset)
  camera.position.lerp(desiredCamPos, clamp(dt * 6, 0, 1))
  cameraLook.copy(heroPos).add(new THREE.Vector3(0, 2.2, 0))
  camera.lookAt(cameraLook)
}

/* ---------- Input ---------- */
const keys: Record<string, boolean> = {}
let joyPointerId: number | null = null
let joyCenterX = 0
let joyCenterY = 0
let joyVec = new THREE.Vector3()
let mouseDown = false
let lastMouseX = 0
let lastMouseY = 0

function queueAction(type: string) {
  if (phase !== 'playing') return
  pendingAction = { type, time: performance.now() }
}
function executeAction(type: string) {
  if (phase !== 'playing') return
  if (type === 'attack') tryAttack()
  else if (type === 'fire') castFire()
  else if (type === 'ice') castIce()
  else if (type === 'electric') castElectric()
  else if (type === 'dash') tryDash()
  else if (type === 'ultimate') tryUltimate()
}
function processInputBuffer() {
  if (!pendingAction) return
  const age = performance.now() - pendingAction.time
  if (age > INPUT_BUFFER_MS) { pendingAction = null; return }
  const t = pendingAction.type
  if (t === 'attack' && attackCooldown.ready) { pendingAction = null; executeAction(t) }
  else if (t === 'fire' && fireCooldown.ready) { pendingAction = null; executeAction(t) }
  else if (t === 'ice' && iceCooldown.ready) { pendingAction = null; executeAction(t) }
  else if (t === 'electric' && electricCooldown.ready) { pendingAction = null; executeAction(t) }
  else if (t === 'dash' && dashCooldown.ready) { pendingAction = null; executeAction(t) }
  else if (t === 'ultimate' && playerEnergy >= PLAYER_ENERGY_MAX) { pendingAction = null; executeAction(t) }
}
window.addEventListener('keydown', (e) => {
  if (phase === 'menu' && (e.code === 'Space' || e.code === 'Enter')) { startGame(false); return }
  if (phase === 'result' && (e.code === 'Space' || e.code === 'Enter')) { resetGame(false); return }
  if (e.repeat) return
  keys[e.code] = true
  if (e.code === 'KeyP' || e.code === 'Escape') { togglePause(); return }
  if (phase !== 'playing') return
  if (e.code === 'KeyJ') queueAction('attack')
  if (e.code === 'Digit1') queueAction('fire')
  if (e.code === 'Digit2') queueAction('ice')
  if (e.code === 'Digit3') queueAction('electric')
  if (e.code === 'Space') { e.preventDefault(); queueAction('dash') }
  if (e.code === 'KeyR') queueAction('ultimate')
  if (e.code === 'KeyM') toggleMute()
  if (e.code === 'KeyQ') cycleQuality()
})
window.addEventListener('keyup', (e) => { keys[e.code] = false })

function togglePause() {
  if (phase === 'playing') { phase = 'paused'; showToast('已暫停', 800) }
  else if (phase === 'paused') { phase = 'playing'; lastTime = performance.now(); }
}
function toggleMute() {
  muted = !muted
  audio.muted = muted
  muteBtn.textContent = muted ? '取消靜音' : '靜音'
}
function cycleQuality() {
  const idx = QUALITY_ORDER.indexOf(currentQuality)
  const next = QUALITY_ORDER[(idx + 1) % QUALITY_ORDER.length]
  qualityAutoMode = false
  currentQuality = next
  applyQuality(currentQuality, true)
}

const canvas = gameRoot as unknown as HTMLCanvasElement
if (canvas) {
  canvas.addEventListener('pointerdown', (e) => {
    if (phase !== 'playing') return
    if (e.pointerType === 'mouse') {
      mouseDown = true
      lastMouseX = e.clientX
      lastMouseY = e.clientY
      canvas.setPointerCapture(e.pointerId)
    }
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!mouseDown || phase !== 'playing') return
    const dx = e.clientX - lastMouseX
    const dy = e.clientY - lastMouseY
    cameraYaw -= dx * 0.005
    cameraPitch = clamp(cameraPitch + dy * 0.005, -0.3, 1.1)
    lastMouseX = e.clientX
    lastMouseY = e.clientY
  })
  canvas.addEventListener('pointerup', (e) => {
    if (mouseDown && e.pointerType === 'mouse') { mouseDown = false; canvas.releasePointerCapture(e.pointerId) }
  })
}

/* Touch joystick */
joystick.addEventListener('pointerdown', (e) => {
  if (phase !== 'playing') return
  if (joyPointerId !== null) return
  joyPointerId = e.pointerId
  const rect = joystick.getBoundingClientRect()
  joyCenterX = rect.left + rect.width / 2
  joyCenterY = rect.top + rect.height / 2
  joystick.setPointerCapture(e.pointerId)
  updateJoystick(e.clientX, e.clientY)
})
joystick.addEventListener('pointermove', (e) => {
  if (joyPointerId !== e.pointerId) return
  updateJoystick(e.clientX, e.clientY)
})
joystick.addEventListener('pointerup', (e) => {
  if (joyPointerId !== e.pointerId) return
  joyPointerId = null
  joyVec.set(0, 0, 0)
  joystickKnob.style.transform = 'translate(-50%, -50%)'
  joystick.releasePointerCapture(e.pointerId)
})
joystick.addEventListener('pointercancel', () => {
  joyPointerId = null
  joyVec.set(0, 0, 0)
  joystickKnob.style.transform = 'translate(-50%, -50%)'
})
function updateJoystick(cx: number, cy: number) {
  const dx = cx - joyCenterX
  const dy = cy - joyCenterY
  const maxR = 50
  const len = Math.hypot(dx, dy)
  const clamped = Math.min(len, maxR)
  const nx = len > 0 ? dx / len : 0
  const ny = len > 0 ? dy / len : 0
  const tx = nx * (clamped / maxR)
  const ty = ny * (clamped / maxR)
  joyVec.set(tx, 0, -ty)
  joystickKnob.style.transform = `translate(calc(-50% + ${tx * maxR}px), calc(-50% + ${-ty * maxR}px))`
}

/* Touch buttons */
const touchButtons: [HTMLButtonElement, string][] = [
  [btnAttack, 'attack'], [btnFire, 'fire'], [btnIce, 'ice'], [btnElectric, 'electric'], [btnDash, 'dash'], [btnUltimate, 'ultimate']
]
for (const [btn, action] of touchButtons) {
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); queueAction(action) })
  btn.addEventListener('pointerup', (e) => { e.preventDefault() })
  btn.addEventListener('pointercancel', () => {})
}

/* HUD buttons */
startBtn.addEventListener('click', () => startGame(false))
shortBtn.addEventListener('click', () => startGame(true))
restartBtn.addEventListener('click', () => resetGame(false))
pauseBtn.addEventListener('click', togglePause)
muteBtn.addEventListener('click', toggleMute)
qualityBtn.addEventListener('click', cycleQuality)

/* Resize */
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  if (renderer) renderer.setSize(window.innerWidth, window.innerHeight)
})
window.addEventListener('orientationchange', () => {
  setTimeout(() => window.dispatchEvent(new Event('resize')), 100)
})

/* Visibility */
document.addEventListener('visibilitychange', () => {
  if (document.hidden && phase === 'playing') phase = 'paused'
})

/* Service worker */
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {})
}

/* ---------- Toast / overlays ---------- */
let toastTimer = 0
function showToast(msg: string, duration = 1800) {
  toast.textContent = msg
  toast.classList.remove(hiddenCls)
  toastTimer = duration
}
let overlayQueue: { img: string; caption: string }[] = []
let overlayTimer = 0
function queueOverlay(img: string, caption: string) {
  if (reducedMotion) return
  overlayQueue.push({ img, caption })
}
function updateOverlay(dt: number) {
  if (overlayTimer > 0) {
    overlayTimer -= dt
    if (overlayTimer <= 0) {
      ultOverlay.classList.add(hiddenCls)
    }
  } else if (overlayQueue.length > 0) {
    const o = overlayQueue.shift()!
    ultImg.src = o.img
    ultCaption.textContent = o.caption
    ultOverlay.classList.remove(hiddenCls)
    overlayTimer = 0.9
  }
}

/* ---------- Combat helpers ---------- */
function comboHit() {
  comboCount++
  comboTime = 3
  if (comboCount > bestCombo) bestCombo = comboCount
  energyMeter.add(COMBAT.energy.gainPerKill)
  playerEnergy = energyMeter.value
}
function playerTakeDamage(amount: number, knockbackDir: THREE.Vector3 | null = null) {
  if (playerInvulnTimer > 0) return
  playerInvulnTimer = PLAYER_INVULN
  playerHp -= amount
  energyMeter.add(3)
  playerEnergy = energyMeter.value
  damageVignette.classList.remove(hiddenCls)
  setTimeout(() => damageVignette.classList.add(hiddenCls), 220)
  audio.play('hit')
  if (knockbackDir) {
    heroVel.addScaledVector(knockbackDir.normalize().multiplyScalar(7), 1)
  }
  screenShakeTimer = 0.22
  screenShakeMag = amount * 0.04
  if (playerHp <= 0) {
    playerHp = 0
    finishGame(false)
  }
}

function findNearestEnemy(maxDist = 12, excludeBoss = false): EnemyState | null {
  let best: EnemyState | null = null
  let d = maxDist
  for (const e of enemies) {
    if (!e.active) continue
    if (excludeBoss && e.boss) continue
    const dist = e.mesh.position.distanceTo(hero.position)
    if (dist < d) { d = dist; best = e }
  }
  return best
}

function tryAttack() {
  if (!attackCooldown.ready || attackTimer > 0) return
  const target = findNearestEnemy(PLAYER_ATTACK_RANGE + 1)
  if (target) heroFacing.copy(target.mesh.position).sub(hero.position).setY(0).normalize()
  else heroFacing.copy(heroForward).setY(0).normalize()
  attackQueued = true
}
function executeAttack() {
  if (attackTimer > 0) return
  attackQueued = false
  attackTimer = 0.16
  attackCooldown.trigger()
  comboStep = (comboStep % 3) + 1
  const dmg = damageForAttack(comboStep - 1)
  audio.play('attack')
  showWeaponTrail(true)
  const range = PLAYER_ATTACK_RANGE
  const arc = PLAYER_ATTACK_ARC
  let hitAny = false
  const heroPos = hero.position
  const facing = heroFacing.clone()
  for (const e of enemies) {
    if (!e.active) continue
    const to = e.mesh.position.clone().sub(heroPos).setY(0)
    const dist = to.length()
    if (dist > range) continue
    const angle = to.angleTo(facing)
    if (angle > arc / 2) continue
    const mult = e.boss && e.coreExposed ? 1.6 : 1
    const finalDmg = dmg * mult
    e.hp -= finalDmg
    e.flashTimer = 0.12
    spawnDamageNumber(e.mesh.position, finalDmg)
    particles.burst(e.mesh.position.clone().add(new THREE.Vector3(0, 0.8, 0)), new THREE.Color(0xaaddff), 8, 4, 0.5)
    audio.play('hit')
    hitAny = true
    if (e.hp <= 0) killEnemy(e)
  }
  if (hitAny) { hitStopTimer = 0.035; screenShakeTimer = 0.1; screenShakeMag = 0.05 }
  heroEnergyGain(hitAny)
}

function heroEnergyGain(hit: boolean) {
  if (hit) energyMeter.add(COMBAT.energy.gainPerHit)
  else energyMeter.add(COMBAT.energy.gainPerHit)
  playerEnergy = energyMeter.value
}
function castFire() {
  if (!fireCooldown.ready) return
  const target = findNearestEnemy(18)
  const dir = target ? target.mesh.position.clone().sub(hero.position).setY(0).normalize() : heroFacing.clone()
  const start = hero.position.clone().add(new THREE.Vector3(0, 1.8, 0)).addScaledVector(dir, 1.5)
  spawnProjectile(start, dir.multiplyScalar(22), COMBAT.skills.fire.damage, 'player', 0xff8833, 0.35, 2.5)
  fireCooldown.trigger()
  audio.play('fire')
  particles.burst(start, new THREE.Color(0xff7733), 15, 5, 0.4)
}
function castIce() {
  if (!iceCooldown.ready) return
  const target = findNearestEnemy(16)
  const center = target ? target.mesh.position.clone() : hero.position.clone().add(heroFacing.clone().multiplyScalar(4))
  const radius = ICE_RADIUS
  for (const e of enemies) {
    if (!e.active) continue
    const d = e.mesh.position.distanceTo(center)
    if (d < radius) {
      e.slowTimer = 3
      e.hp -= COMBAT.skills.ice.damage
      e.flashTimer = 0.15
      spawnDamageNumber(e.mesh.position, COMBAT.skills.ice.damage)
      if (e.hp <= 0) killEnemy(e)
    }
  }
  iceCooldown.trigger()
  audio.play('ice')
  for (const ring of shockwaveRings) {
    if (!ring.active) { ring.fire(center, radius, 0.5, 0x66ccff); break }
  }
  particles.burst(center.clone().add(new THREE.Vector3(0, 0.2, 0)), new THREE.Color(0x66ccff), 40, 6, 0.6, 0.3)
}
function castElectric() {
  if (!electricCooldown.ready) return
  const targets = enemies.filter(e => e.active).map(e => ({ e, d: e.mesh.position.distanceTo(hero.position) })).sort((a, b) => a.d - b.d).slice(0, 4)
  let prev = hero.position.clone().add(new THREE.Vector3(0, 1.8, 0))
  for (const t of targets) {
    const e = t.e
    e.hp -= COMBAT.skills.electric.damage
    e.stunTimer = 1.5
    e.flashTimer = 0.15
    spawnDamageNumber(e.mesh.position, COMBAT.skills.electric.damage)
    if (e.hp <= 0) killEnemy(e)
    const lineGeo = new THREE.BufferGeometry().setFromPoints([prev, e.mesh.position.clone().add(new THREE.Vector3(0, 1.5, 0))])
    const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0x88ddff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending }))
    scene.add(line)
    setTimeout(() => scene.remove(line), 250)
    prev = e.mesh.position.clone().add(new THREE.Vector3(0, 1.5, 0))
    particles.burst(e.mesh.position.clone().add(new THREE.Vector3(0, 0.8, 0)), new THREE.Color(0x99ddff), 12, 4, 0.3)
  }
  electricCooldown.trigger()
  audio.play('electric')
}
function tryDash() {
  if (!dashCooldown.ready || dashTimer > 0) return
  const moveVec = new THREE.Vector3(0, 0, 0)
  if (joyVec.lengthSq() > 0.1) {
    const sin = Math.sin(cameraYaw), cos = Math.cos(cameraYaw)
    moveVec.set(joyVec.x * cos + joyVec.z * sin, 0, joyVec.x * -sin + joyVec.z * cos)
  } else if (keys['KeyW'] || keys['ArrowUp']) {
    moveVec.set(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw))
  } else {
    moveVec.copy(heroFacing)
  }
  moveVec.normalize()
  dashTimer = DASH_DURATION
  dashCooldown.trigger()
  dashCooldownTimer = DASH_COOLDOWN
  heroVelocityDamp = 0
  heroVel.copy(moveVec.multiplyScalar(DASH_SPEED))
  audio.play('dash')
  particles.burst(hero.position.clone().add(new THREE.Vector3(0, 1, 0)), new THREE.Color(0x88aacc), 25, 4, 0.4)
  speedLines.classList.remove(hiddenCls)
  dashFxTimer = 0.35
}
function tryUltimate() {
  if (playerEnergy < PLAYER_ENERGY_MAX) return
  energyMeter.spend(COMBAT.skills.ultimate.cost)
  playerEnergy = energyMeter.value
  const radius = COMBAT.skills.ultimate.radius
  const dmg = COMBAT.skills.ultimate.damage
  for (const e of enemies) {
    if (!e.active) continue
    const d = e.mesh.position.distanceTo(hero.position)
    if (d < radius) {
      e.hp -= dmg
      e.flashTimer = 0.2
      spawnDamageNumber(e.mesh.position, dmg, '#ffee88')
      if (e.hp <= 0) killEnemy(e)
    }
  }
  queueOverlay(ULT_IMAGE, '脈衝電場全開')
  audio.play('ultimate')
  for (const ring of shockwaveRings) {
    if (!ring.active) { ring.fire(hero.position, radius, 0.6, 0x88ddff); break }
  }
  particles.burst(hero.position.clone().add(new THREE.Vector3(0, 1.2, 0)), new THREE.Color(0x88ddff), 60, 8, 0.7, 0.35)
  screenShakeTimer = 0.4
  screenShakeMag = 0.4
  slowmoTimer = 0.4
}

/* ---------- Boss AI updates ---------- */
function updateBoss(e: EnemyState, dt: number, playerPos: THREE.Vector3) {
  if (!e.active) return
  const phaseRatio = e.hp / e.maxHp
  const newPhase = phaseRatio > 0.66 ? 1 : phaseRatio > 0.33 ? 2 : 3
  if (newPhase !== e.phase) {
    e.phase = newPhase
    showToast(newPhase === 2 ? 'BOSS 加速狂暴！' : 'BOSS 最後階段！', 1600)
    if (newPhase === 2 || newPhase === 3) {
      // summon minions
      for (let i = 0; i < 2; i++) {
        const angle = Math.random() * Math.PI * 2
        const ex = e.mesh.position.x + Math.cos(angle) * 5
        const ez = e.mesh.position.z + Math.sin(angle) * 5
        const minion = createEnemy(ex, ez, wave, false)
        enemies.push(minion)
      }
    }
  }
  // core exposed periodic
  e.coreExposed = Math.sin(sessionTime * 1.2) > 0.7
  const coreMat = e.flashMaterials.find((m, i) => i === e.flashMaterials.length - 1)
  if (coreMat && e.boss) coreMat.emissiveIntensity = e.coreExposed ? 3.2 : 1.8
  if (e.stunTimer > 0) { e.stunTimer -= dt; e.state = 'stunned'; return }
  if (e.chargeTimer > 0) {
    e.chargeTimer -= dt
    if (e.chargeDir) e.mesh.position.addScaledVector(e.chargeDir, dt * BOSS_SPEED * 2.2)
    const d = e.mesh.position.distanceTo(playerPos)
    if (d < 1.5) {
      playerTakeDamage(e.damage, playerPos.clone().sub(e.mesh.position).normalize())
      e.chargeTimer = 0
    }
    if (e.chargeTimer <= 0) e.state = 'chase'
    return
  }
  const toPlayer = playerPos.clone().sub(e.mesh.position)
  const dist = toPlayer.length()
  const dir = toPlayer.clone().normalize()
  if (dist > e.attackRange) {
    e.state = 'chase'
    e.mesh.position.addScaledVector(dir, e.speed * (e.phase === 1 ? 1 : e.phase === 2 ? 1.25 : 1.5) * dt)
  } else if (e.attackCdTimer <= 0) {
    // choose attack
    const r = Math.random()
    if (r < 0.35 && e.summonCd && e.summonCd <= 0 && enemies.length < 12) {
      showToast('BOSS 召喚小兵！', 1000)
      e.summonCd = 8
      for (let i = 0; i < 2; i++) {
        const a = Math.random() * Math.PI * 2
        const ex = e.mesh.position.x + Math.cos(a) * 3.5
        const ez = e.mesh.position.z + Math.sin(a) * 3.5
        enemies.push(createEnemy(ex, ez, wave, false))
      }
    } else if (r < 0.65) {
      // radial shards
      const count = 10
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2
        const vel = new THREE.Vector3(Math.cos(angle), 0.2, Math.sin(angle)).multiplyScalar(12)
        spawnProjectile(e.mesh.position.clone().add(new THREE.Vector3(0, 2, 0)), vel, e.damage, 'boss', 0x77ccff, 0.3, 2)
      }
      audio.play('fire')
    } else if (r < 0.85) {
      // charge telegraph
      e.state = 'windup'
      e.windupTimer = 0.8
      e.chargeDir = dir.clone()
      e.chargeTimer = 0.8
      e.telegraph.visible = true
      ;(e.telegraph.material as THREE.MeshBasicMaterial).opacity = 0.8
      showToast('BOSS 衝刺！閃避！', 900)
      audio.play('dash')
    } else {
      // slam ring
      e.state = 'windup'
      e.windupTimer = 0.9
      e.slamTimer = 0.9
      e.telegraph.visible = true
      ;(e.telegraph.material as THREE.MeshBasicMaterial).opacity = 0.8
      showToast('BOSS 冰霜震擊！', 900)
    }
    e.attackCdTimer = e.attackCd * (e.phase === 1 ? 1 : 0.8)
  }
  if (e.slamTimer > 0) {
    e.slamTimer -= dt
    if (e.slamTimer <= 0) {
      const radius = 5
      if (dist < radius) playerTakeDamage(e.damage, dir)
      for (const ring of shockwaveRings) {
        if (!ring.active) { ring.fire(e.mesh.position.clone(), radius, 0.5, 0x66ccff); break }
      }
      particles.burst(e.mesh.position.clone().add(new THREE.Vector3(0, 0.5, 0)), new THREE.Color(0x88ccff), 30, 5, 0.5)
    }
  }
  if (e.summonCd && e.summonCd > 0) e.summonCd -= dt
}

/* ---------- Enemy updates ---------- */
function updateEnemy(e: EnemyState, dt: number) {
  if (!e.active) return
  if (e.flashTimer > 0) e.flashTimer -= dt
  updateEnemyFlash(e, dt)
  updateEnemyHPBar(e)
  if (e.telegraph.visible) {
    const pct = 1 - (e.windupTimer > 0 ? e.windupTimer / 0.8 : 0)
    e.telegraph.scale.setScalar(1 + pct * 0.5)
    ;(e.telegraph.material as THREE.MeshBasicMaterial).opacity = 0.8 * pct
  }
  if (e.boss) { updateBoss(e, dt, hero.position); return }
  if (e.stunTimer > 0) { e.stunTimer -= dt; e.state = 'stunned'; return }
  const toPlayer = hero.position.clone().sub(e.mesh.position)
  const dist = toPlayer.length()
  const dir = toPlayer.normalize()
  // separation
  const sep = new THREE.Vector3()
  for (const other of enemies) {
    if (other === e || !other.active) continue
    const d = e.mesh.position.distanceTo(other.mesh.position)
    if (d < e.separation && d > 0.01) {
      sep.add(e.mesh.position.clone().sub(other.mesh.position).normalize().multiplyScalar((e.separation - d) * 0.5))
    }
  }
  const speedMult = e.slowTimer > 0 ? 0.4 : 1
  if (e.state === 'windup') {
    e.windupTimer -= dt
    if (e.windupTimer <= 0) {
      e.state = 'chase'
      e.telegraph.visible = false
      if (dist < e.attackRange + 0.5) {
        playerTakeDamage(e.damage, dir)
      }
      e.attackCdTimer = e.attackCd
    }
    return
  }
  if (dist > e.attackRange) {
    e.state = 'chase'
    e.mesh.position.addScaledVector(dir, e.speed * speedMult * dt)
  } else if (e.attackCdTimer <= 0) {
    e.state = 'windup'
    e.windupTimer = e.attackWindup / 1000
    e.telegraph.visible = true
    ;(e.telegraph.material as THREE.MeshBasicMaterial).opacity = 0.8
    e.telegraph.scale.setScalar(1)
  }
  e.mesh.position.addScaledVector(sep, dt * 4)
  if (e.attackCdTimer > 0) e.attackCdTimer -= dt
  if (e.slowTimer > 0) e.slowTimer -= dt
  e.mesh.lookAt(new THREE.Vector3(hero.position.x, e.mesh.position.y, hero.position.z))
}

/* ---------- Spawning waves ---------- */
let maxAliveByQuality: Record<Quality, number> = { high: 8, medium: 7, low: 6 }
function spawnEnemyAtEdge(isBoss = false) {
  let x = 0, z = 0
  const side = Math.floor(Math.random() * 4)
  if (side === 0) { x = BOUNDS.minX + 2; z = BOUNDS.minZ + Math.random() * (BOUNDS.maxZ - BOUNDS.minZ - 4) }
  else if (side === 1) { x = BOUNDS.maxX - 2; z = BOUNDS.minZ + Math.random() * (BOUNDS.maxZ - BOUNDS.minZ - 4) }
  else if (side === 2) { z = BOUNDS.minZ + 2; x = BOUNDS.minX + Math.random() * (BOUNDS.maxX - BOUNDS.minX - 4) }
  else { z = BOUNDS.maxZ - 2; x = BOUNDS.minX + Math.random() * (BOUNDS.maxX - BOUNDS.minX - 4) }
  const e = createEnemy(x, z, wave, isBoss)
  enemies.push(e)
}
function spawnInitialWave() {
  wave = 1
  for (let i = 0; i < 5; i++) spawnEnemyAtEdge(false)
  waveTimer = 6
}
function checkWaveAdvance() {
  if (bossActive || bossSpawned) return
  const alive = enemies.filter(e => e.active && !e.boss).length
  if (alive === 0 && wave < WAVES) {
    wave++
    waveTimer = 3
    const count = Math.min(3 + wave, maxAliveByQuality[currentQuality])
    for (let i = 0; i < count; i++) spawnEnemyAtEdge(false)
    showToast(`第 ${wave} 波`, 1200)
  } else if (alive === 0 && wave >= WAVES) {
    bossTimer = Math.min(bossTimer, 0.1)
    if (!bossSpawned) { spawnBoss(); }
  }
}
function checkBossEarly() {
  if (bossSpawned || bossActive || bossDefeated) return
  const elapsedRatio = sessionTime / sessionDuration
  if (wave >= 4 && enemies.filter(e => e.active && !e.boss).length === 0 && elapsedRatio >= 0.35) {
    spawnBoss()
  }
}
function spawnBoss() {
  if (bossSpawned) return
  bossSpawned = true
  bossActive = true
  bossTimer = 0
  const e = createEnemy(0, BOUNDS.maxZ - 8, wave, true)
  enemies.push(e)
  bossBarWrap.classList.remove(hiddenCls)
  bossName.textContent = '粗大冰晶'
  showToast('BOSS 粗大冰晶降臨！', 2000)
  queueOverlay(BOSS_IMAGE, '急速冷凍失控體')
  audio.play('ultimate')
  objectiveEl.textContent = '擊敗粗大冰晶'
}

/* ---------- Player movement ---------- */
let heroVelocityDamp = 12
function updatePlayer(dt: number) {
  if (playerInvulnTimer > 0) playerInvulnTimer -= dt
  if (dashTimer > 0) {
    dashTimer -= dt
    dashFxTimer -= dt
    if (dashFxTimer > 0) {
      speedLines.style.opacity = String(Math.min(1, dashFxTimer / 0.35))
    }
    if (dashTimer <= 0) {
      speedLines.classList.add(hiddenCls)
      speedLines.style.opacity = '0'
      heroVel.multiplyScalar(0.4)
    }
  }
  if (dashCooldownTimer > 0) dashCooldownTimer -= dt
  attackCooldown.update(dt)
  fireCooldown.update(dt)
  iceCooldown.update(dt)
  electricCooldown.update(dt)
  dashCooldown.update(dt)

  if (attackTimer > 0) {
    attackTimer -= dt
    if (attackTimer <= 0 && attackQueued) executeAttack()
  }
  if (attackQueued) executeAttack()

  processInputBuffer()

  // Movement input camera relative
  const inputDir = new THREE.Vector3()
  if (joyVec.lengthSq() > 0.1) {
    const sin = Math.sin(cameraYaw), cos = Math.cos(cameraYaw)
    inputDir.set(joyVec.x * cos + joyVec.z * sin, 0, joyVec.x * -sin + joyVec.z * cos)
  } else {
    const left = keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0
    const right = keys['KeyD'] || keys['ArrowRight'] ? -1 : 0
    const up = keys['KeyW'] || keys['ArrowUp'] ? 1 : 0
    const down = keys['KeyS'] || keys['ArrowDown'] ? -1 : 0
    const sin = Math.sin(cameraYaw), cos = Math.cos(cameraYaw)
    inputDir.set(
      (left + right) * cos + (up + down) * sin,
      0,
      -(left + right) * sin + (up + down) * cos
    )
  }
  inputDir.normalize()
  heroForward.copy(inputDir.lengthSq() > 0 ? inputDir : heroFacing)

  if (dashTimer <= 0) {
    heroVel.x = THREE.MathUtils.lerp(heroVel.x, inputDir.x * PLAYER_SPEED, clamp(dt * PLAYER_ACCEL, 0, 1))
    heroVel.z = THREE.MathUtils.lerp(heroVel.z, inputDir.z * PLAYER_SPEED, clamp(dt * PLAYER_ACCEL, 0, 1))
    heroVel.y = 0
  }

  hero.position.addScaledVector(heroVel, dt)

  // bounds collision
  const r = PLAYER_RADIUS
  hero.position.x = clamp(hero.position.x, BOUNDS.minX + r, BOUNDS.maxX - r)
  hero.position.z = clamp(hero.position.z, BOUNDS.minZ + r, BOUNDS.maxZ - r)

  // AABB push out
  for (const bb of colliderAABBs) {
    const cx = hero.position.x
    const cz = hero.position.z
    const minX = bb.minX - r, maxX = bb.maxX + r, minZ = bb.minZ - r, maxZ = bb.maxZ + r
    if (cx > minX && cx < maxX && cz > minZ && cz < maxZ) {
      const dx1 = cx - bb.minX
      const dx2 = bb.maxX - cx
      const dz1 = cz - bb.minZ
      const dz2 = bb.maxZ - cz
      const min = Math.min(dx1, dx2, dz1, dz2)
      if (min === dx1) hero.position.x = bb.minX - r
      else if (min === dx2) hero.position.x = bb.maxX + r
      else if (min === dz1) hero.position.z = bb.minZ - r
      else hero.position.z = bb.maxZ + r
    }
  }
  const bounded = resolveCircleBounds(hero.position, PLAYER_RADIUS, COMBAT.player.bounds)
  hero.position.x = bounded.x
  hero.position.z = bounded.z

  // facing
  if (inputDir.lengthSq() > 0 && dashTimer <= 0) {
    heroFacing.copy(inputDir)
  }
  if (attackTimer > 0 || dashTimer > 0) {
    // maintain facing
  }

  hero.rotation.y = Math.atan2(heroFacing.x, heroFacing.z)
  heroBobPhase += dt * (heroVel.lengthSq() > 2 ? 10 : 2)
  const bob = Math.sin(heroBobPhase) * (heroVel.lengthSq() > 2 ? 0.08 : 0.02)
  heroTorso.position.y = 2.1 + bob * 0.5
  heroHead.position.y = 4.0 + bob * 0.6
  heroArmL.rotation.x = Math.sin(heroBobPhase) * 0.5
  heroArmR.rotation.x = -Math.sin(heroBobPhase) * 0.5
  if (dashTimer > 0) {
    heroWeapon.rotation.x = 0.7
    heroArmR.rotation.x = -1.2
  } else if (attackTimer > 0) {
    const swing = (0.16 - attackTimer) / 0.16
    heroWeapon.rotation.y = -swing * Math.PI
    heroWeapon.rotation.x = swing * 0.8
    heroArmR.rotation.z = swing * 0.6
  } else {
    heroWeapon.rotation.set(0, 0, 0)
    heroWeapon.position.set(1.4, 2.1, 0.9)
  }
}

/* ---------- Attack / projectile collision ---------- */
function updateCombat(dt: number) {
  if (phase !== 'playing') return
  // player projectiles vs enemies
  for (const p of projectiles) {
    if (!p.active || p.owner !== 'player') continue
    for (const e of enemies) {
      if (!e.active) continue
      if (e.mesh.position.distanceTo(p.mesh.position) < e.radius + p.radius) {
        const mult = e.boss && e.coreExposed ? 1.6 : 1
        e.hp -= p.damage * mult
        e.flashTimer = 0.12
        spawnDamageNumber(e.mesh.position, p.damage * mult)
        particles.burst(p.mesh.position, new THREE.Color(0xffaa55), 12, 5, 0.4)
        p.active = false
        scene.remove(p.mesh)
        audio.play('hit')
        if (e.hp <= 0) killEnemy(e)
        break
      }
    }
  }
  // enemy/boss projectiles vs player
  for (const p of projectiles) {
    if (!p.active || p.owner === 'player') continue
    const d = hero.position.distanceTo(p.mesh.position)
    if (d < PLAYER_RADIUS + p.radius) {
      playerTakeDamage(p.damage, hero.position.clone().sub(p.mesh.position).normalize())
      p.active = false
      scene.remove(p.mesh)
      particles.burst(p.mesh.position, new THREE.Color(0x88ccff), 10, 4, 0.3)
    }
  }
  projectiles = projectiles.filter(p => p.active)
}

/* ---------- Props destructible ---------- */
function damageDestructibles(pos: THREE.Vector3, radius: number, damage: number) {
  for (const d of destructibles) {
    if (!d.active) continue
    if (d.group.position.distanceTo(pos) < radius) {
      d.hp -= damage
      for (const p of d.parts) { p.emissiveIntensity = 1.5 }
      if (d.hp <= 0) {
        d.active = false
        d.group.visible = false
        spawnFragments(d.group.position.clone(), new THREE.Color(0xaad2ee))
        audio.play('hit')
      }
    }
  }
}

/* ---------- Boss bar ---------- */
function updateBossBar() {
  const boss = enemies.find(e => e.active && e.boss)
  if (boss) {
    bossBarWrap.classList.remove(hiddenCls)
    const pct = clamp(boss.hp / boss.maxHp, 0, 1)
    bossFill.style.width = `${pct * 100}%`
  } else if (bossSpawned && bossDefeated) {
    bossBarWrap.classList.add(hiddenCls)
  }
}

/* ---------- HUD ---------- */
let lastHpText = ''
let lastEnergyText = ''
let lastTimerText = ''
let lastWaveText = ''
let lastComboText = ''
let lastScoreText = ''
let lastObjectiveText = ''
function updateHUD(force = false) {
  if (!force && phase !== 'playing') return
  const hp = Math.ceil(playerHp)
  const hpPct = clamp(playerHp / PLAYER_MAX_HP, 0, 1)
  hpFill.style.width = `${hpPct * 100}%`
  const hpStr = `${hp} / ${PLAYER_MAX_HP}`
  if (hpStr !== lastHpText) { hpText.textContent = hpStr; lastHpText = hpStr }

  const en = Math.floor(playerEnergy)
  energyFill.style.width = `${clamp(en / PLAYER_ENERGY_MAX, 0, 1) * 100}%`
  const enStr = `${en} / ${PLAYER_ENERGY_MAX}`
  if (enStr !== lastEnergyText) { energyText.textContent = enStr; lastEnergyText = enStr }

  const remain = Math.max(0, sessionDuration - sessionTime)
  const timerStr = `${Math.ceil(remain)}s`
  if (timerStr !== lastTimerText) { timerEl.textContent = timerStr; lastTimerText = timerStr }

  const waveStr = bossActive ? 'BOSS' : `${wave}/${WAVES}`
  if (waveStr !== lastWaveText) { waveEl.textContent = waveStr; lastWaveText = waveStr }

  const comboStr = `x${comboCount}`
  if (comboStr !== lastComboText) { comboEl.textContent = comboStr; lastComboText = comboStr }
  const scoreStr = `${score}`
  if (scoreStr !== lastScoreText) { scoreEl.textContent = scoreStr; lastScoreText = scoreStr }

  let obj = bossActive ? '擊敗粗大冰晶' : bossSpawned ? '清剿殘餘敵人' : `清除敵人（第 ${wave}/${WAVES} 波）`
  if (bossActive) obj = '擊敗粗大冰晶'
  if (obj !== lastObjectiveText) { objectiveEl.textContent = obj; lastObjectiveText = obj }

  // cooldown buttons
  updateCooldownButton(btnFire, fireCooldown, 'fire')
  updateCooldownButton(btnIce, iceCooldown, 'ice')
  updateCooldownButton(btnElectric, electricCooldown, 'electric')
  updateCooldownButton(btnDash, dashCooldown, 'dash')
  const ultReady = playerEnergy >= PLAYER_ENERGY_MAX
  btnUltimate.disabled = !ultReady
  btnUltimate.style.opacity = ultReady ? '1' : '0.4'
  btnUltimate.title = ultReady ? '終結技就緒' : `能量不足：${en}/${PLAYER_ENERGY_MAX}`
}
function updateCooldownButton(btn: HTMLButtonElement, cd: Cooldown, key: string) {
  const ready = cd.ready
  btn.disabled = !ready
  btn.style.opacity = ready ? '1' : '0.45'
  const remain = cd.remaining
  btn.title = ready ? `${key} 就緒` : `${key} 冷卻 ${remain.toFixed(1)}s`
}

/* ---------- Finish game ---------- */
function finishGame(win: boolean) {
  phase = 'result'
  const elapsedSec = Math.round(sessionTime)
  const fstats = frameStats(frameTimes)
  const avgFps = fstats.averageFps
  const p95 = fstats.p95FrameMs
  const longFrames = fstats.longFrameRatio
  resultTitle.textContent = win ? '任務完成！' : '任務失敗'
  resultStats.innerHTML = `
    時間：${elapsedSec}s | 分數：${score} | 擊殺：${kills} | 最佳連擊：${bestCombo}<br>
    渲染器：${rendererKind} | 平均FPS：${avgFps.toFixed(0)} | P95幀時間：${p95.toFixed(1)}ms | 長幀比例：${(longFrames * 100).toFixed(1)}%
  `
  scienceTip.textContent = scienceTips[Math.floor(Math.random() * scienceTips.length)]
  resultScreen.classList.remove(hiddenCls)
  touchControls.classList.add(hiddenCls)
  if (win) queueOverlay(VICTORY_IMAGE, '食品冷凍保鮮成功')
  audio.play(win ? 'victory' : 'defeat')
}

/* ---------- Game loop ---------- */
function update(dtRaw: number) {
  let dt = Math.min(dtRaw, 0.05)
  if (phase !== 'paused') {
    if (hitStopTimer > 0) {
      hitStopTimer -= dtRaw
      dt = dt * 0.15
    }
    if (slowmoTimer > 0) {
      slowmoTimer -= dtRaw
      dt = dt * 0.3
    }
    if (phase === 'playing') {
      sessionTime += dt
      if (bossActive) {
        bossTimer = 0
      } else if (!bossSpawned) {
        bossTimer = Math.max(0, bossAtTime - sessionTime)
        if (sessionTime >= bossAtTime) spawnBoss()
        else checkBossEarly()
      }
      updatePlayer(dt)
      updateCombat(dt)
      updateEnemies(dt)
      updateProjectiles(dt)
      updateFragments(dt)
      updateProps(dt)
      updateBossBar()
      checkWaveAdvance()
      if (playerHp <= 0) finishGame(false)
      else if (bossDefeated) finishGame(true)
      else if (sessionTime >= sessionDuration) finishGame(false)
    }
  }
  particles.update(dt)
  updateWeaponTrail(dt)
  for (const ring of shockwaveRings) ring.update(dt)
  updateOverlay(dt)
  if (toastTimer > 0) {
    toastTimer -= dtRaw
    if (toastTimer <= 0) toast.classList.add(hiddenCls)
  }
  if (screenShakeTimer > 0) {
    screenShakeTimer -= dt
    const s = screenShakeMag * (screenShakeTimer / 0.4)
    camera.position.x += (Math.random() - 0.5) * s
    camera.position.y += (Math.random() - 0.5) * s
  }
  // conveyor animation
  for (const m of conveyorMeshes) {
    if (m.material && (m.material as any).map) (m.material as any).map.offset.y += dt * 0.5
  }
  updateHUD(false)
}

function updateEnemies(dt: number) {
  for (const e of enemies) {
    updateEnemy(e, dt)
  }
  enemies = enemies.filter(e => e.active)
}
function updateProps(dt: number) {
  // props hp regen not needed
}

function animate() {
  const now = performance.now()
  let rawDt = (now - lastTime) / 1000
  if (phase === 'paused') rawDt = 0
  lastTime = now
  frameTimes.push(rawDt * 1000)
  if (frameTimes.length > 1800) frameTimes.shift()
  const avgMs = frameTimes.length ? frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length : 0
  setQualityFromAuto(avgMs)
  update(rawDt)
  updateCamera(rawDt)
  if (renderer) renderer.render(scene, camera)
  requestAnimationFrame(animate)
}

/* ---------- Debug API ---------- */
;(window as any).__HEROES_DEBUG__ = {
  state: () => ({
    phase,
    hp: playerHp,
    energy: playerEnergy,
    wave,
    enemies: enemies.filter(e => e.active).length,
    bossHp: enemies.find(e => e.active && e.boss)?.hp ?? 0,
    score,
    renderer: rendererKind
  }),
  startShort: () => startGame(true),
  damageBoss: (n: number) => {
    const boss = enemies.find(e => e.active && e.boss)
    if (boss) boss.hp -= n
  },
  win: () => finishGame(true)
}

/* ---------- Show start screen ---------- */
applyQuality(currentQuality, false)
startScreen.classList.remove(hiddenCls)
touchControls.classList.add(hiddenCls)
showToast('歡迎加入冷凍庫淨化任務', 2200)
animate()
