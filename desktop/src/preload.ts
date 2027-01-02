import { contextBridge, ipcRenderer } from 'electron'

/** Solo lo usa la ventana de conexión (setup/) */
contextBridge.exposeInMainWorld('pulsso', {
  state: () => ipcRenderer.invoke('setup:state'),
  onState: (fn: (state: unknown) => void) => ipcRenderer.on('setup:state', (_e, state) => fn(state)),
  connect: (uri?: string) => ipcRenderer.invoke('setup:connect', uri),
})
