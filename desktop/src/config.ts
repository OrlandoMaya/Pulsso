import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { app, safeStorage } from 'electron'

export interface Config {
  mongoUri: string
  /** Firma las sesiones; se genera en cada equipo */
  jwtSecret: string
}

const file = () => join(app.getPath('userData'), 'config.json')

/** La conexión lleva la contraseña de la base: se guarda cifrada con el llavero del sistema si lo hay */
export function saveConfig(config: Config) {
  const json = JSON.stringify(config)
  const encrypted = safeStorage.isEncryptionAvailable()
  const data = encrypted ? safeStorage.encryptString(json).toString('base64') : json
  mkdirSync(dirname(file()), { recursive: true })
  writeFileSync(file(), JSON.stringify({ encrypted, data }), { mode: 0o600 })
}

export function loadConfig(): Config | null {
  if (!existsSync(file())) return null
  try {
    const { encrypted, data } = JSON.parse(readFileSync(file(), 'utf8'))
    return JSON.parse(encrypted ? safeStorage.decryptString(Buffer.from(data, 'base64')) : data)
  } catch (e) {
    // Archivo dañado o llavero distinto: se pide la conexión otra vez
    console.error('No se pudo leer la configuración:', e)
    return null
  }
}

export const newSecret = () => randomBytes(48).toString('base64')
