/**
 * 预加载脚本
 * 在渲染进程中暴露安全的 API
 */
const { contextBridge, ipcRenderer } = require('electron');

// 向渲染进程暴露 API
contextBridge.exposeInMainWorld('electronAPI', {
  // 窗口操作
  windowDrag: (offsetX, offsetY) => ipcRenderer.send('window-drag', { offsetX, offsetY }),
  showWindow: () => ipcRenderer.send('show-window'),
  hideWindow: () => ipcRenderer.send('hide-window'),
  minimizeToTray: () => ipcRenderer.send('minimize-to-tray'),
  getWindowPosition: () => ipcRenderer.send('get-window-position'),

  // 窗口位置回调
  onWindowPosition: (callback) => ipcRenderer.on('window-position', (event, position) => callback(position)),

  // 读取配置文件（通过文件系统）
  readConfig: () => ipcRenderer.invoke('read-config'),
  saveConfig: (config) => ipcRenderer.invoke('save-config'),

  // 文件系统操作
  readFileSync: (filePath) => ipcRenderer.invoke('read-file-sync', filePath),
  writeFileSync: (filePath, data) => ipcRenderer.invoke('write-file-sync', filePath, data),

  // 获取应用路径
  getAppPath: () => app.getPath('userData')
});

// 暴露 Node.js 的 path 模块
contextBridge.exposeInMainWorld('path', {
  join: (...args) => require('path').join(...args)
});
