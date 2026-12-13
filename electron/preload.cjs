const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('licenseApi', {
  status: () => ipcRenderer.invoke('license:status'),
  activate: (key) => ipcRenderer.invoke('license:activate', key),
  quit: () => ipcRenderer.invoke('license:quit'),
});
