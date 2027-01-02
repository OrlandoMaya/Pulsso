// Deja en dist/ todo lo que lleva la app: la web, la API y el proceso principal de Electron.
import { execSync } from 'node:child_process'
import { cpSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { build } from 'esbuild'

const root = join(import.meta.dirname, '..')
const repo = join(root, '..')
const dist = join(root, 'dist')

// El mismo pnpm que lanzó este script (aunque no esté en el PATH)
const execPath = process.env.npm_execpath
const pnpm = !execPath ? 'pnpm' : /\.[cm]?js$/.test(execPath) ? `"${process.execPath}" "${execPath}"` : `"${execPath}"`
const run = (args) => execSync(`${pnpm} ${args}`, { cwd: repo, stdio: 'inherit' })

rmSync(dist, { recursive: true, force: true })
run('--filter @pulsso/backend build')
run('--filter @pulsso/frontend build:desktop')
cpSync(join(root, 'setup'), join(dist, 'setup'), { recursive: true })

const common = { bundle: true, platform: 'node', format: 'cjs', target: 'node22', logLevel: 'warning' }

await build({
  ...common,
  entryPoints: { main: join(root, 'src/main.ts'), preload: join(root, 'src/preload.ts') },
  outdir: dist,
  outExtension: { '.js': '.cjs' },
  external: ['electron'],
})

// Desde el JS ya compilado por Nest: esbuild no genera los metadatos de los decoradores
await build({
  ...common,
  entryPoints: [join(repo, 'backend/dist/desktop.js')],
  outfile: join(dist, 'server.cjs'),
  keepNames: true,
  plugins: [
    {
      // Nest y el driver de Mongo prueban a cargar paquetes opcionales que no usamos: dejarlos fuera
      name: 'opcionales',
      setup(b) {
        b.onResolve({ filter: /^[^./]/ }, async (args) => {
          if (args.pluginData === 'visto' || args.kind === 'entry-point') return
          const found = await b.resolve(args.path, {
            kind: args.kind,
            importer: args.importer,
            resolveDir: args.resolveDir,
            pluginData: 'visto',
          })
          return found.errors.length ? { path: args.path, external: true } : found
        })
      },
    },
  ],
})
console.log('\nListo: desktop/dist')
