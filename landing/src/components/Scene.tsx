import { lazy, Suspense, useEffect, useState } from 'react'

const Universe = lazy(() => import('./Universe'))

function canFly() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return false
  const gl = document.createElement('canvas').getContext('webgl2')
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
  return !!gl
}

/** Carga el 3D cuando la página ya se puede leer. Si no se puede, queda la imagen fija. */
export default function Scene() {
  const [fly, setFly] = useState(false)
  useEffect(() => {
    if (!canFly()) return
    const start = () => setFly(true)
    if (!('requestIdleCallback' in window)) {
      const t = setTimeout(start, 300)
      return () => clearTimeout(t)
    }
    const id = requestIdleCallback(start, { timeout: 1500 })
    return () => cancelIdleCallback(id)
  }, [])

  if (!fly) return null
  return (
    <Suspense fallback={null}>
      <Universe onReady={() => document.documentElement.classList.add('flying')} />
    </Suspense>
  )
}
