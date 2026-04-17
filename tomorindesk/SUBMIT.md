# 提交到 GitHub 说明

## 准备工作

### 1. 清理不必要的文件

```bash
# 已完成
```

不需要的文件（已被移除）：
- `node_modules/` - 依赖目录
- `Adelie_Tomorin_bysuperp_modle/` - PMX 模型目录太大
- `2d/` 中的所有资源文件

保留的文件：
- `main.js` - Electron 主进程
- `preload.js` - 预加载脚本
- `index.html` - 主窗口 HTML
- `renderer.js` - 渲染进程逻辑
- `style.css` - 样式文件
- `package.json` - 项目配置
- `config.js` - 配置文件
- `README.md` - 说明文档
- `.gitignore` - Git 忽略规则

### 2. 初始化 Git 仓库（已完成）

```bash
git init
git add .
git commit -m "Initial commit"
```

### 3. 连接远程仓库

```bash
git remote add origin https://github.com/Ineedlearn/-TOMORIN.git
git branch -M main
```

### 4. 推送到 GitHub

```bash
git push -u origin main
```

## 如果推送失败

如果提示文件太大，可能是因为：

1. **Git 缓存问题** - 尝试：
```bash
git rm -r --cached .
git add .
git commit -m "Clean commit"
git push
```

2. **需要 Git LFS** - 对于大文件（音频、模型等）

## 手动推送方法

如果上述方法都不行，可以：

1. 在 GitHub 创建新仓库
2. 手动上传文件（不包括 node_modules）
3. 推送时忽略大文件

## GitHub 仓库地址

https://github.com/Ineedlearn/-TOMORIN.git
