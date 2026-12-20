const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('patronusDesktop', {
  detectInstalled: () => ipcRenderer.invoke('patronus:detect-installed'),
  installApp: (payload) => ipcRenderer.invoke('patronus:install-app', payload),
  launchApp: (appId) => ipcRenderer.invoke('patronus:launch-app', appId),
  onInstallProgress: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('patronus:install-progress', handler);
    return () => ipcRenderer.removeListener('patronus:install-progress', handler);
  },
});
