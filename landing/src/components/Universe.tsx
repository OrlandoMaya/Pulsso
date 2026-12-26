import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { projects } from '../data/site'
import { flight } from '../lib/flight'

const { damp, lerp, clamp, smoothstep } = THREE.MathUtils

/** Paradas de la cámara: posición y hacia dónde mira */
const STOPS = [
  { at: [0, 0, 10], look: [0, 0, 0] },
  { at: [0, 0, -26], look: [0, 0, -40] },
  { at: [0, 1.6, -66], look: [0, 2.6, -90] },
  { at: [0, 7, -106], look: [0, 9, -130] },
  { at: [0, 0, -150], look: [0, 0, -160] },
] as const

const NOISE = /* glsl */ `
  float hash(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float noise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
    return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float fbm(vec3 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*noise(p); p=p*2.03+7.1; a*=.5; } return v; }`

const planetVertex = /* glsl */ `
  varying vec3 vN; varying vec3 vP; varying vec3 vV;
  void main(){ vP=normalize(position); vN=normalize(normalMatrix*normal);
    vec4 mv=modelViewMatrix*vec4(position,1.); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`

const planetFragment = /* glsl */ `
  uniform vec3 a, b, c; uniform float bands, seed, detail;
  varying vec3 vN; varying vec3 vP; varying vec3 vV;
  ${NOISE}
  void main(){
    vec3 p=vP*detail+seed;
    float n=fbm(p*1.6+fbm(p)*1.4);
    float stripe=.5+.5*sin(vP.y*bands*2.2+n*5.);
    float t=mix(n,stripe,clamp(bands/12.,.15,.8));
    vec3 col=mix(a,b,smoothstep(.18,.6,t)); col=mix(col,c,smoothstep(.62,.95,t));
    col*=.82+.36*fbm(p*7.);
    vec3 N=normalize(vN); float light=dot(N,normalize(vec3(-.62,.55,.5)));
    float lit=smoothstep(-.18,.95,light);
    float rim=pow(1.-max(dot(N,normalize(vV)),0.),3.2);
    col=col*(.035+1.2*lit)+mix(b,c,.6)*rim*(.12+.9*smoothstep(-.3,.6,light));
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
  }`

function Planet({
  colors,
  bands,
  seed,
  ring,
  detail = 1,
  spin = 0.05,
}: {
  colors: [string, string, string]
  bands: number
  seed: number
  ring?: boolean
  detail?: number
  spin?: number
}) {
  const ball = useRef<THREE.Mesh>(null)
  const uniforms = useMemo(
    () => ({
      a: { value: new THREE.Color(colors[0]) },
      b: { value: new THREE.Color(colors[1]) },
      c: { value: new THREE.Color(colors[2]) },
      bands: { value: bands },
      seed: { value: seed },
      detail: { value: detail },
    }),
    [colors, bands, seed, detail],
  )
  useFrame((_, dt) => {
    if (ball.current) ball.current.rotation.y += dt * spin
  })
  return (
    <group rotation={[0.25, 0, -0.28]}>
      <mesh ref={ball}>
        <sphereGeometry args={[1, 96, 64]} />
        <shaderMaterial uniforms={uniforms} vertexShader={planetVertex} fragmentShader={planetFragment} />
      </mesh>
      {ring && (
        <mesh rotation={[Math.PI / 2 - 0.12, 0, 0]}>
          <ringGeometry args={[1.35, 2.05, 128]} />
          <shaderMaterial
            transparent
            side={THREE.DoubleSide}
            depthWrite={false}
            vertexShader={`varying float r; void main(){ r=length(position.xy); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`}
            fragmentShader={`varying float r; void main(){ float k=(r-1.35)/.7; float s=.5+.3*sin(k*46.)+.2*sin(k*17.);
              gl_FragColor=vec4(vec3(.93,.86,.7)*(.45+.5*s), smoothstep(0.,.08,k)*smoothstep(1.,.85,k)*(.3+.5*s)); }`}
          />
        </mesh>
      )}
    </group>
  )
}

const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const

function Pulsar({ scale = 1, tilt = -0.42 }: { scale?: number; tilt?: number }) {
  const beams = useRef<THREE.Group>(null)
  const waves = useRef<THREE.Group>(null)
  const core = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (beams.current) beams.current.rotation.set(0.35 * Math.sin(t * 0.7), t * 0.7, tilt)
    core.current?.scale.setScalar(1 + 0.12 * Math.max(0, Math.sin(t * 3.9)) ** 6)
    waves.current?.children.forEach((w, i) => {
      const k = (t / 4 + i / 3) % 1
      w.scale.setScalar(0.4 + k * 3)
      ;((w as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (1 - k) ** 2 * 0.7
    })
  })
  return (
    <group scale={scale}>
      <mesh ref={core}>
        <sphereGeometry args={[0.2, 32, 24]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, -0.1]}>
        <planeGeometry args={[7, 7]} />
        <shaderMaterial
          {...additive}
          vertexShader={`varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`}
          fragmentShader={`varying vec2 u; void main(){ float d=length(u); float g=exp(-d*5.2)*.95+exp(-d*22.)*1.3;
            gl_FragColor=vec4(mix(vec3(.18,.62,.64),vec3(.85,1.,1.),exp(-d*9.)), g*smoothstep(1.,.55,d)); }`}
        />
      </mesh>
      <group ref={beams}>
        {[0, Math.PI].map((z) => (
          <group key={z} rotation={[0, 0, z]}>
            <mesh position={[0, 2.6, 0]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.3, 5.2, 40, 1, true]} />
              <shaderMaterial
                {...additive}
                side={THREE.DoubleSide}
                vertexShader={`varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`}
                fragmentShader={`varying vec2 u; void main(){ gl_FragColor=vec4(.62,.95,.94, pow(u.y,2.2)*.5); }`}
              />
            </mesh>
          </group>
        ))}
      </group>
      <group ref={waves}>
        {[0, 1, 2].map((i) => (
          <mesh key={i}>
            <ringGeometry args={[0.98, 1, 96]} />
            <meshBasicMaterial color="#8ae3e1" {...additive} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/** Punto redondo y suave: sin esto las estrellas cercanas se ven cuadradas */
function roundDot() {
  const c = document.createElement('canvas')
  c.width = c.height = 32
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
  g.addColorStop(0, '#fff')
  g.addColorStop(0.35, '#fff')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 32, 32)
  return new THREE.CanvasTexture(c)
}

function Stars({ count }: { count: number }) {
  const [positions, colors] = useMemo(() => {
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    const tints = ['#ffffff', '#f3f0ec', '#bfeeed', '#f8cdb2'].map((c) => new THREE.Color(c))
    // Semilla fija: el mismo cielo en cada visita
    let s = 20261226
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < count; i++) {
      const angle = rnd() * Math.PI * 2
      const r = 4 + rnd() ** 0.6 * 46
      pos.set([Math.cos(angle) * r, Math.sin(angle) * r, 14 - rnd() * 235], i * 3)
      const c = tints[Math.floor(rnd() * tints.length)]
      const glow = 0.35 + rnd() * 0.65
      col.set([c.r * glow, c.g * glow, c.b * glow], i * 3)
    }
    return [pos, col]
  }, [count])
  const dot = useMemo(roundDot, [])
  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.15} map={dot} sizeAttenuation vertexColors transparent depthWrite={false} />
    </points>
  )
}

/** Los proyectos giran como un carrusel: el elegido queda delante */
function System({ narrow }: { narrow: boolean }) {
  const refs = useRef<(THREE.Group | null)[]>([])
  const turn = useRef(flight.project)
  useFrame((_, dt) => {
    turn.current = damp(turn.current, flight.project, 3.2, dt)
    refs.current.forEach((g, i) => {
      if (!g) return
      const angle = ((i - turn.current) * Math.PI * 2) / projects.length
      const front = (Math.cos(angle) + 1) / 2
      g.position.set(
        (narrow ? 0 : 3.3) + Math.sin(angle) * (narrow ? 1.9 : Math.sin(angle) < 0 ? 2.6 : 4.4),
        (narrow ? 1.55 : 0.1) + (1 - front) * (narrow ? 1.2 : 1.5),
        -44 + Math.cos(angle) * 9,
      )
      g.scale.setScalar((narrow ? 0.98 : 1.95) * lerp(0.6, 1, front ** 2) * (projects[i].planet.ring ? 0.8 : 1))
    })
  })
  return projects.map((p, i) => (
    <group key={p.id} ref={(g) => void (refs.current[i] = g)}>
      <Planet {...p.planet} />
    </group>
  ))
}

function Rig() {
  const { camera } = useThree()
  const scene = useRef(flight.scene)
  const look = useMemo(() => new THREE.Vector3(), [])
  const tilt = useRef([0, 0])
  useFrame(({ pointer, clock, size }, dt) => {
    // La cámara persigue al scroll: suaviza los saltos de la rueda sin quitarle el control a nadie
    scene.current = damp(scene.current, flight.scene, 4.5, Math.min(dt, 0.1))
    const s = clamp(scene.current, 0, STOPS.length - 1)
    const i = Math.min(Math.floor(s), STOPS.length - 2)
    const k = smoothstep(s - i, 0, 1)
    const [from, to] = [STOPS[i], STOPS[i + 1]]
    // De los proyectos a la bitácora se vuela por encima de los planetas
    const arc = i === 1 ? Math.sin(k * Math.PI) * 7 : 0
    tilt.current[0] = damp(tilt.current[0], pointer.x, 2, dt)
    tilt.current[1] = damp(tilt.current[1], pointer.y, 2, dt)
    const dive = flight.dive ** 2
    camera.position.set(
      lerp(from.at[0], to.at[0], k) + tilt.current[0] * 0.35,
      lerp(from.at[1], to.at[1], k) + arc + tilt.current[1] * 0.2 + Math.sin(clock.elapsedTime * 0.4) * 0.06,
      lerp(from.at[2], to.at[2], k) - dive * 9.7,
    )
    look.set(
      lerp(from.look[0], to.look[0], k),
      lerp(from.look[1], to.look[1], k) + arc * 0.4,
      lerp(from.look[2], to.look[2], k) - dive * 9.7,
    )
    if (dive) {
      const y = size.width / size.height < 0.8 ? 1.7 : 1.1
      camera.position.y += dive * y
      look.y += dive * y
    }
    camera.lookAt(look)
  })
  return null
}

/** Cada mundo aparece solo cerca de su escena: así ninguno queda de fondo detrás de los textos de otra */
function Near({
  from,
  to,
  rise = 0,
  children,
  ...props
}: {
  from: number
  to: number
  /** En vez de crecer, sube desde esta distancia (horizontes) */
  rise?: number
  children: ReactNode
  position?: [number, number, number]
}) {
  const inner = useRef<THREE.Group>(null)
  const k = useRef(0)
  useFrame((_, dt) => {
    if (!inner.current) return
    const s = flight.scene
    k.current = damp(k.current, smoothstep(s, from, from + 0.4) * (1 - smoothstep(s, to - 0.4, to)), 5, dt)
    inner.current.visible = k.current > 0.004
    if (rise) inner.current.position.y = -(1 - k.current) * rise
    else inner.current.scale.setScalar(Math.max(k.current, 0.001))
  })
  return (
    <group {...props}>
      <group ref={inner}>{children}</group>
    </group>
  )
}

function World() {
  const narrow = useThree((s) => s.size.width / s.size.height < 0.8)
  return (
    <>
      <Rig />
      <Stars count={narrow ? 1500 : 3200} />
      <group position={narrow ? [0.75, 1.95, 0] : [3.3, 0.9, 0]}>
        <Pulsar scale={narrow ? 0.62 : 1} />
      </group>
      <group position={narrow ? [0.8, -7.4, -2] : [2.4, -7.5, -2]} scale={narrow ? 4.4 : 5.3}>
        <Planet colors={['#7a2c18', '#d9653b', '#f7b083']} bands={5} seed={1.3} detail={2.2} spin={0.012} />
      </group>
      <Near from={0.3} to={2} position={[0, 0, 0]}>
        <System narrow={narrow} />
      </Near>
      <Near from={1.3} to={2.9} rise={14} position={[6, -31.6, -98]}>
        <group scale={30}>
          <Planet colors={['#5c2113', '#b8502c', '#f2a273']} bands={2} seed={3.4} detail={7} spin={0.004} />
        </group>
      </Near>
      <Near from={3.3} to={6} position={narrow ? [0, 1.7, -160] : [0, 1.3, -160]}>
        <Pulsar scale={narrow ? 0.75 : 1.05} tilt={-1.05} />
      </Near>
    </>
  )
}

export default function Universe({ onReady }: { onReady: () => void }) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ fov: 45, near: 0.1, far: 260, position: [0, 0, 10] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      eventSource={document.documentElement}
      eventPrefix="client"
      onCreated={({ gl }) => {
        gl.setClearColor('#0c0b10')
        requestAnimationFrame(onReady)
      }}
    >
      <World />
    </Canvas>
  )
}
