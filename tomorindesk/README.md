# TomorinPet - 高松灯桌面宠物

基于 Electron 开发的桌面宠物应用，角色是高松灯（MyGO!!!!!成员）的企鹅形象。

> **⚠️ 半成品项目**：部分功能需要继续完善

## 快速开始

```bash
cd D:/tomorindesk
npm install
npm start
```

## 功能列表

- ✅ 透明无边框窗口，始终置顶
- ✅ 系统托盘图标，右键菜单
- ✅ 点击企鹅显示随机台词
- ✅ 天气联动系统（需要 API Key）
- ✅ 亲密度系统
- ✅ 喂食功能
- ✅ 笔记功能
- ✅ 右键菜单

## 存在的问题

- ❌ 语音播放无法工作
- ❌ 拖拽功能不流畅
- ❌ 使用静态图片，非动画模型

## 配置 API Key

首次运行后，右键企鹅 → "设置"，填入：
- OpenWeatherMap API Key
- OpenAI API Key（可选）

## 后续学习方向

### 1. 修复音频播放
- 使用 Electron IPC 通信
- 或转换为 base64 格式

### 2. Live2D 模型
- 学习 Live2D Cubism
- 参考：https://www.live2d.com/

### 3. 其他桌面宠物参考
- Shimeji
- Miramari
- Bongo Cat

## GitHub 仓库

https://github.com/Ineedlearn/-TOMORIN.git

欢迎贡献 Live2D 模型和问题修复！
