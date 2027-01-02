import { createHash } from 'node:crypto'
import { createWriteStream, existsSync, mkdirSync, statSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { extname, join, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import {
  app,
  BrowserWindow,
  ipcMain,
  Menu,
  nativeTheme,
  net,
  protocol,
  session,
  shell,
  utilityProcess,
  type MenuItemConstructorOptions,
  type UtilityProcess,
} from 'electron'
import { loadConfig, newSecret, saveConfig, type Config } from './config'
import { checkUri, explainError } from './mongo'

/**
 * La web se sirve desde pulsso://app y /api se reenvía a la API local. Con un origen fijo la sesión
 * y el tema (localStorage) se conservan aunque el puerto de la API cambie en cada arranque.
 */
const APP_URL = 'pulsso://app'
const SETUP_URL = 'pulsso://setup'

type ServerMessage =
  { type: 'ready'; port: number } | { type: 'error'; message: string } | { type: 'reset-link'; url: string }

interface SetupState {
  connecting: boolean
  error: string | null
  /** Ya hay una conexión guardada: se puede reintentar sin escribirla */
  saved: boolean
}

let server: UtilityProcess | null = null
let apiPort: number | null = null
let mainWindow: BrowserWindow | null = null
let setupWindow: BrowserWindow | null = null
let state: SetupState = { connecting: false, error: null, saved: false }

protocol.registerSchemesAsPrivileged([
  { scheme: 'pulsso', privileges: { standard: true, secure: true, supportFetchAPI: true } },
])

// ── Archivos y API ──

async function serve(request: Request): Promise<Response> {
  const url = new URL(request.url)
  if (url.host === 'app' && url.pathname.startsWith('/api/')) return proxyApi(request, url)

  const dir = join(__dirname, url.host === 'setup' ? 'setup' : 'web')
  let file = join(dir, decodeURIComponent(url.pathname))
  if (file !== dir && !file.startsWith(dir + sep)) return new Response(null, { status: 403 })
  // Las rutas de React (/semana/…) no son archivos: las resuelve index.html
  if (!extname(file) || !existsSync(file) || statSync(file).isDirectory()) file = join(dir, 'index.html')
  if (extname(file) !== '.html') return net.fetch(pathToFileURL(file).href)

  const html = await readFile(file, 'utf8')
  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': csp(html) },
  })
}

/** Solo código de la propia app; los <script> en línea de index.html (el tema), por su hash */
function csp(html: string) {
  const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
    ([, code]) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`,
  )
  return [
    "default-src 'self'",
    `script-src 'self' ${hashes.join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "object-src 'none'",
    "base-uri 'none'",
  ].join('; ')
}

async function proxyApi(request: Request, url: URL): Promise<Response> {
  const headers = new Headers()
  for (const name of ['authorization', 'content-type']) {
    const value = request.headers.get(name)
    if (value) headers.set(name, value)
  }
  try {
    return await fetch(`http://127.0.0.1:${apiPort}${url.pathname}${url.search}`, {
      method: request.method,
      headers,
      body: ['GET', 'HEAD'].includes(request.method) ? undefined : await request.arrayBuffer(),
    })
  } catch {
    return Response.json({ message: 'Pulsso no pudo conectar con la base de datos' }, { status: 502 })
  }
}

// ── API local ──

function stopServer() {
  const old = server
  server = null
  apiPort = null
  old?.kill()
}

/** Arranca la API y espera a que diga si pudo conectarse a la base */
function startServer(config: Config): Promise<void> {
  stopServer()
  const userData = app.getPath('userData')
  mkdirSync(userData, { recursive: true })

  return new Promise((resolve, reject) => {
    const child = utilityProcess.fork(join(__dirname, 'server.cjs'), [], {
      cwd: userData,
      stdio: 'pipe',
      serviceName: 'Pulsso API',
      env: {
        ...process.env,
        NODE_ENV: 'production',
        NO_COLOR: '1',
        MONGODB_URI: config.mongoUri,
        JWT_SECRET: config.jwtSecret,
        JWT_EXPIRES_IN: '30d',
        CORS_ORIGIN: APP_URL,
        APP_URL,
      },
    })
    server = child

    const log = createWriteStream(join(userData, 'api.log'))
    child.stdout?.pipe(log, { end: false })
    child.stderr?.pipe(log, { end: false })

    child.on('message', (message: ServerMessage) => {
      if (child !== server) return
      if (message.type === 'ready') {
        apiPort = message.port
        resolve()
      } else if (message.type === 'error') {
        stopServer()
        reject(new Error(explainError(message.message)))
      } else if (message.url.startsWith(`${APP_URL}/`)) {
        mainWindow?.loadURL(message.url)
      }
    })
    child.on('exit', () => {
      log.end()
      if (child !== server) return
      // Se cerró sola: antes de arrancar es un fallo de conexión; después, hay que volver a conectar
      const wasReady = apiPort !== null
      stopServer()
      const error = 'La conexión con la base de datos se cerró inesperadamente.'
      if (wasReady) showSetup({ error })
      else reject(new Error(error))
    })
  })
}

/** Con `uri` prueba una conexión nueva (y la guarda si funciona); sin ella usa la guardada */
async function connect(uri?: string) {
  if (state.connecting) return
  const saved = loadConfig()
  const problem = uri === undefined ? null : checkUri(uri)
  if (problem) return setState({ error: problem })

  const config = uri === undefined ? saved : { mongoUri: uri, jwtSecret: saved?.jwtSecret ?? newSecret() }
  if (!config) return setState({ error: 'Pega la cadena de conexión.' })

  setState({ connecting: true, error: null })
  try {
    await startServer(config)
    if (uri !== undefined) saveConfig(config)
    setState({ connecting: false, saved: true })
    showMain()
  } catch (e) {
    setState({ connecting: false, error: (e as Error).message })
  }
}

// ── Ventanas ──

const background = () => (nativeTheme.shouldUseDarkColors ? '#0c0b10' : '#f7f7f9')

function createWindow(options: Electron.BrowserWindowConstructorOptions) {
  const win = new BrowserWindow({
    title: 'Pulsso',
    backgroundColor: background(),
    autoHideMenuBar: true,
    icon: join(__dirname, 'web/pwa-512x512.png'),
    ...options,
  })
  // Los enlaces de fuera se abren en el navegador, nunca dentro de la app
  const openOutside = (url: string) => {
    if (/^(https?|mailto):/.test(url)) shell.openExternal(url)
  }
  win.webContents.setWindowOpenHandler(({ url }) => {
    openOutside(url)
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', (event) => {
    if (event.url.startsWith(`${APP_URL}/`)) return
    event.preventDefault()
    openOutside(event.url)
  })
  return win
}

function showMain() {
  if (!mainWindow) {
    mainWindow = createWindow({ width: 1280, height: 820, minWidth: 380, minHeight: 560 })
    mainWindow.on('closed', () => (mainWindow = null))
    mainWindow.loadURL(`${APP_URL}/`)
  }
  // Después de abrir la principal: si no quedara ninguna ventana, la app se cerraría
  setupWindow?.close()
}

function setState(next: Partial<SetupState>) {
  state = { ...state, ...next }
  setupWindow?.webContents.send('setup:state', state)
}

function showSetup(next: Partial<SetupState> = {}) {
  if (!setupWindow) {
    setupWindow = createWindow({
      width: 520,
      height: 600,
      resizable: false,
      maximizable: false,
      webPreferences: { preload: join(__dirname, 'preload.cjs') },
    })
    setupWindow.on('closed', () => (setupWindow = null))
    setupWindow.loadURL(`${SETUP_URL}/`)
  }
  setState({ connecting: false, error: null, ...next })
  mainWindow?.close()
}

function openApp() {
  if (apiPort !== null) return showMain()
  showSetup({ saved: loadConfig() !== null })
  if (state.saved) connect()
}

function buildMenu() {
  const isMac = process.platform === 'darwin'
  const template: MenuItemConstructorOptions[] = [
    {
      label: 'Pulsso',
      submenu: [
        {
          label: 'Cambiar conexión…',
          click: () => {
            if (state.connecting) return
            showSetup({ saved: loadConfig() !== null })
            stopServer()
          },
        },
        { label: 'Abrir carpeta de registros', click: () => shell.openPath(app.getPath('userData')) },
        { type: 'separator' },
        ...(isMac ? ([{ role: 'hide', label: 'Ocultar Pulsso' }, { type: 'separator' }] as const) : []),
        { role: 'quit', label: 'Salir' },
      ],
    },
    {
      label: 'Editar',
      submenu: [
        { role: 'undo', label: 'Deshacer' },
        { role: 'redo', label: 'Rehacer' },
        { type: 'separator' },
        { role: 'cut', label: 'Cortar' },
        { role: 'copy', label: 'Copiar' },
        { role: 'paste', label: 'Pegar' },
        { role: 'selectAll', label: 'Seleccionar todo' },
      ],
    },
    {
      label: 'Ver',
      submenu: [
        { role: 'reload', label: 'Recargar' },
        { type: 'separator' },
        { role: 'resetZoom', label: 'Tamaño real' },
        { role: 'zoomIn', label: 'Acercar' },
        { role: 'zoomOut', label: 'Alejar' },
        { role: 'togglefullscreen', label: 'Pantalla completa' },
      ],
    },
  ]
  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

// ── Arranque ──

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    const win = mainWindow ?? setupWindow
    if (win?.isMinimized()) win.restore()
    win?.focus()
  })

  app.whenReady().then(() => {
    protocol.handle('pulsso', serve)
    session.defaultSession.setPermissionRequestHandler((_wc, permission, allow) =>
      allow(permission === 'clipboard-sanitized-write' || permission === 'fullscreen'),
    )
    ipcMain.handle('setup:state', () => state)
    ipcMain.handle('setup:connect', (_e, uri?: unknown) => connect(typeof uri === 'string' ? uri.trim() : undefined))
    buildMenu()
    openApp()
    app.on('activate', () => {
      if (!mainWindow && !setupWindow) openApp()
    })
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
  app.on('will-quit', stopServer)
}
