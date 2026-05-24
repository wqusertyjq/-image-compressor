const { contextBridge, ipcRenderer } = require('electron');

function createListener(channel) {
  return (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on(channel, handler);
    return () => ipcRenderer.removeListener(channel, handler);
  };
}

contextBridge.exposeInMainWorld('electronAPI', {
  selectFiles: () => ipcRenderer.invoke('select-files'),

  compressImages: (items, settings) =>
    ipcRenderer.invoke('compress-images', items, settings),

  cancelCompression: () => ipcRenderer.send('cancel-compression'),

  getFileInfo: (filePath) => ipcRenderer.invoke('get-file-info', filePath),

  selectOutputDir: () => ipcRenderer.invoke('select-output-dir'),

  saveAs: (sourcePath) => ipcRenderer.invoke('save-as', sourcePath),

  openFolder: (filePath) => ipcRenderer.invoke('open-folder', filePath),

  onProgress: createListener('compress:progress'),
  onComplete: createListener('compress:complete'),
  onError: createListener('compress:error')
});
