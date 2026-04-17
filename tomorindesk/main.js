/**
 * Electron 主进程
 * 负责窗口管理、系统托盘、IPC 通信
 */
const { app, BrowserWindow, Tray, Menu, ipcMain, screen } = require('electron');
const path = require('path');

let mainWindow;
let tray;

// 创建主窗口
function createWindow() {
  // 获取屏幕尺寸，默认显示在右下角
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  const windowWidth = 400;
  const windowHeight = 400;

  mainWindow = new BrowserWindow({
    width: windowWidth,
    height: windowHeight,
    x: width - windowWidth - 20,
    y: height - windowHeight - 20,
    frame: false,            // 无边框
    transparent: true,        // 透明窗口
    alwaysOnTop: true,       // 始终置顶
    resizable: false,        // 不可调整大小
    skipTaskbar: false,      // 显示在任务栏
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile('index.html');

  // 打开开发者工具以便查看控制台
  mainWindow.webContents.openDevTools();

  // 窗口失去焦点时允许点击穿透
  mainWindow.on('blur', () => {
    // 可以在这里实现点击穿透逻辑
  });
}

// 创建系统托盘
function createTray() {
  // 使用 logo.png 作为托盘图标
  const trayIconPath = path.join(__dirname, '2d', 'logo.png');
  try {
    tray = new Tray(trayIconPath);
  } catch (e) {
    // 如果图片加载失败，使用默认图标
    tray = new Tray(path.join(__dirname, 'assets', 'Adelie.png'));
  }

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '显示宠物',
      click: () => {
        mainWindow.show();
      }
    },
    {
      label: '隐藏宠物',
      click: () => {
        mainWindow.hide();
      }
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        app.quit();
      }
    }
  ]);

  tray.setToolTip('TomorinPet - 高松灯桌面宠物');
  tray.setContextMenu(contextMenu);

  // 双击托盘图标显示/隐藏窗口
  tray.on('double-click', () => {
    if (mainWindow.isVisible()) {
      mainWindow.hide();
    } else {
      mainWindow.show();
    }
  });
}

// 应用启动时创建窗口和托盘
app.whenReady().then(() => {
  createWindow();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// 所有窗口关闭时退出应用（ macOS 除外）
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC 通信处理

// 窗口拖拽
ipcMain.on('window-drag', (event, { offsetX, offsetY }) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  const [x, y] = win.getPosition();
  win.setPosition(x + offsetX, y + offsetY);
});

// 窗口显示/隐藏
ipcMain.on('show-window', () => {
  mainWindow.show();
});

ipcMain.on('hide-window', () => {
  mainWindow.hide();
});

// 最小化到托盘
ipcMain.on('minimize-to-tray', () => {
  mainWindow.hide();
});

// 获取窗口位置
ipcMain.on('get-window-position', (event) => {
  const position = mainWindow.getPosition();
  event.reply('window-position', { x: position[0], y: position[1] });
});
