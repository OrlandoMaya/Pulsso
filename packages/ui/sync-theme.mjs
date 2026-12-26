// Copia el tema a los proyectos hermanos que viven en otro repositorio (si están en este computador)
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const here = import.meta.dirname
const projects = path.resolve(here, '../../..')
const targets = ['Devotion/client/src/pulsar.css']

const theme = readFileSync(path.join(here, 'src/theme.css'), 'utf8')
const copy = `/* COPIA: el original está en Pulsso/packages/ui/src/theme.css (pnpm --filter @pulsso/ui sync) */\n${theme}`

for (const t of targets) {
  const file = path.join(projects, t)
  if (!existsSync(path.dirname(file))) {
    console.log('– no está:', t)
    continue
  }
  writeFileSync(file, copy)
  console.log('✓', t)
}
