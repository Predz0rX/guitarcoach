const { contextBridge, ipcRenderer } = require('electron');

// Puente minimo y seguro entre la interfaz y el proceso principal.
// Solo expone la actualizacion desde GitHub, nada mas.
contextBridge.exposeInMainWorld('appUpdate', {
  check: () => ipcRenderer.invoke('update:check'),
  apply: () => ipcRenderer.invoke('update:apply'),
  restart: () => ipcRenderer.invoke('update:restart')
});
