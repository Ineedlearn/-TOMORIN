/**
 * 渲染进程主逻辑
 * 高松灯桌面宠物
 */

// 引入配置（需要通过 fs 模块读取）
const fs = require('fs');
const path = require('path');
const Store = require('electron-store');

// 创建 store 实例
const store = new Store();

// 全局状态
const state = {
  weather: null,
  currentCity: '北京',
  intimacy: 0,
  lastLoginDate: null,
  dialogHistory: [],
  currentMusic: null, // 当前播放的音乐
  lastInteractionTime: Date.now(), // 最后互动时间
  inactivityTimer: null, // 不活跃定时器
  gifFiles: [], // GIF 文件列表
  isPlayingGif: false, // 是否正在播放 GIF
  // 默认配置（如果没有保存的配置则使用这些值）
  config: {
    openweatherKey: '7bc83bf547565c1789c8414720e56329', // OpenWeatherMap API Key
    openaiKey: '',
    openaiBaseUrl: 'https://api.openai.com/v1',
    openaiModel: 'gpt-3.5-turbo',
    userName: '朋友',
    inactivityTimeout: 60000 // 1分钟无互动后播放 GIF
  }
};

// DOM 元素（将在 DOMContentLoaded 中初始化）
let elements = null;

// 天气台词（根据高松灯性格：内向、认真、偶尔可爱）
const weatherDialogs = {
  clear: [
    '今天天气真好...适合出门呢',
    '阳光很温暖...心情也变好了',
    '这样的天气...我会写首歌',
    '外面很亮堂...要不要一起散步？',
    '晴天让人...感觉很舒服',
    '我想...去海边看看',
    '阳光照在身上...暖洋洋的'
  ],
  clouds: [
    '云很厚...像棉花糖',
    '这种天气...很适合休息',
    '稍微有点阴沉...但也挺好的',
    '云朵...在慢慢移动呢',
    '这样的天空...我会想弹吉他',
    '不是很亮...但很宁静',
    '云的形状...一直在变'
  ],
  rain: [
    '下雨了...要注意别淋湿',
    '雨声...让我觉得很安心',
    '带伞了吗？别感冒了',
    '这种天气...适合在家听音乐',
    '雨滴...在敲打窗户',
    '湿润的空气...感觉特别',
    '我想...在雨中漫步'
  ],
  snow: [
    '下雪了！好漂亮...',
    '白色的世界...像梦境一样',
    '我们一起堆雪人吧？',
    '雪花飘落的样子...真好看',
    '雪地里...会很安静',
    '冬天...也很有魅力',
    '我想...去接雪花'
  ],
  thunderstorm: [
    '好可怕...呜...',
    '轰隆隆...我想躲起来',
    '打雷了...抱紧我',
    '这种天气...我不想出门',
    '闪电...好刺眼',
    '我想...捂住耳朵',
    '能不能...别打雷了'
  ],
  mist: [
    '雾很大...什么都看不清',
    '世界变得模糊了',
    '有点神秘的感觉',
    '像走进云里了',
    '要小心走路...',
    '雾气...很朦胧'
  ],
  hot: [
    '好热...感觉要融化了',
    '我想吃冰的东西',
    '这种天气...还是待着吧',
    '太阳好大...要注意中暑',
    '想...待在空调房里',
    '好想念...凉爽的风'
  ],
  windy: [
    '风好大...小心被吹走',
    '头发都乱了...',
    '听...风的声音',
    '有点冷...抱紧我',
    '风吹过来...有点刺痛',
    '我想...抓住风'
  ]
};

// 食物台词
const foodDialogs = {
  fish: [
    '是鱼！最喜欢了...',
    '谢谢...我会好好吃的',
    '鱼的味道...很鲜',
    '咕咕嘎嘎...真好吃'
  ],
  riceball: [
    '饭团...很有家的感觉',
    '谢谢你的款待',
    '口感很软...很好吃',
    '暖暖的...谢谢'
  ],
  strawberry: [
    '草莓...很甜',
    '红色...很可爱',
    '味道...淡淡的甜',
    '有点酸...但很好吃'
  ],
  coffee: [
    '咖啡...有点苦',
    '提神醒脑...',
    '苦中带甜...很不错',
    '有点烫...要小心'
  ]
};

// 亲密度标题
const intimacyTitles = {
  'stranger': '陌生企鹅',
  'friend': '普通朋友',
  'good-friend': '好朋友',
  'good-friend-singing': '好朋友♪',
  'best-friend': '挚友'
};

// 配件 SVG
const accessories = {
  sunglasses: `
    <svg class="accessory" viewBox="0 0 200 200" style="position:absolute;top:35px;">
      <g transform="translate(60, 70)">
        <rect x="-10" y="-10" width="80" height="35" rx="5" fill="#333" stroke="#222" stroke-width="2"/>
        <rect x="10" y="-5" width="25" height="20" rx="2" fill="#4a90d9" opacity="0.6"/>
        <rect x="45" y="-5" width="25" height="20" rx="2" fill="#4a90d9" opacity="0.6"/>
      </g>
    </svg>
  `,
  umbrella: `
    <svg class="accessory" viewBox="0 0 200 200" style="position:absolute;top:0px;">
      <g transform="translate(100, 20)">
        <path d="M-50,40 Q0,0 50,40" fill="#ff6b9d" stroke="#e91e63" stroke-width="2"/>
        <line x1="0" y1="20" x2="0" y2="120" stroke="#8b4513" stroke-width="3"/>
        <path d="M-50,40 L0,20 L50,40" fill="#ff80ab" stroke="#e91e63" stroke-width="1"/>
      </g>
    </svg>
  `,
  raincoat: `
    <svg class="accessory" viewBox="0 0 200 200" style="position:absolute;top:0px;">
      <path d="M60,80 Q100,60 140,80 L150,160 Q100,170 50,160 Z" fill="#2196f3" opacity="0.7"/>
    </svg>
  `,
  scarf: `
    <svg class="accessory" viewBox="0 0 200 200" style="position:absolute;top:0px;">
      <g>
        <rect x="60" y="130" width="80" height="25" rx="5" fill="#e91e63"/>
        <rect x="140" y="130" width="20" height="60" rx="3" fill="#e91e63" style="animation: scarfFloat 2s ease-in-out infinite;"/>
      </g>
    </svg>
  `,
  earmuffs: `
    <svg class="accessory" viewBox="0 0 200 200" style="position:absolute;top:0px;">
      <ellipse cx="45" cy="70" rx="20" ry="25" fill="#2196f3" stroke="#1976d2" stroke-width="2"/>
      <ellipse cx="155" cy="70" rx="20" ry="25" fill="#2196f3" stroke="#1976d2" stroke-width="2"/>
      <path d="M65,70 Q100,50 135,70" fill="none" stroke="#1976d2" stroke-width="3"/>
    </svg>
  `,
  hat: `
    <svg class="accessory" viewBox="0 0 200 200" style="position:absolute;top:0px;">
      <g transform="translate(100, 30)">
        <ellipse cx="0" cy="30" rx="50" ry="15" fill="#e91e63"/>
        <rect x="-35" y="-20" width="70" height="50" rx="5" fill="#e91e63"/>
      </g>
    </svg>
  `,
  fan: `
    <svg class="accessory" viewBox="0 0 200 200" style="position:absolute;top:0px;">
      <g transform="translate(150, 80)" style="animation: fanSpin 0.5s linear infinite;">
        <circle cx="0" cy="0" r="5" fill="#8b4513"/>
        <line x1="0" y1="0" x2="0" y2="-30" stroke="#8b4513" stroke-width="2"/>
        <line x1="0" y1="0" x2="26" y2="-15" stroke="#8b4513" stroke-width="2"/>
        <line x1="0" y1="0" x2="26" y2="15" stroke="#8b4513" stroke-width="2"/>
        <line x1="0" y1="0" x2="0" y2="30" stroke="#8b4513" stroke-width="2"/>
        <line x1="0" y1="0" x2="-26" y2="15" stroke="#8b4513" stroke-width="2"/>
        <line x1="0" y1="0" x2="-26" y2="-15" stroke="#8b4513" stroke-width="2"/>
      </g>
    </svg>
  `
};

// 添加风扇旋转动画
const fanStyle = document.createElement('style');
fanStyle.textContent = `
  @keyframes fanSpin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
  @keyframes scarfFloat {
    0%, 100% { transform: translateX(0); }
    50% { transform: translateX(5px); }
  }
`;
document.head.appendChild(fanStyle);

// 初始化 DOM 元素
function initElements() {
  elements = {
    penguin: document.getElementById('penguin'),
    accessories: document.getElementById('accessories'),
    weatherCard: document.getElementById('weather-card'),
    weatherCity: document.getElementById('weather-city'),
    weatherTemp: document.getElementById('weather-temp'),
    weatherIcon: document.getElementById('weather-icon'),
    weatherFeels: document.getElementById('weather-feels'),
    speechBubble: document.getElementById('speech-bubble'),
    speechText: document.getElementById('speech-text'),
    intimacyDisplay: document.getElementById('intimacy-display'),
    intimacyValue: document.getElementById('intimacy-value'),
    intimacyTitle: document.getElementById('intimacy-title'),
    voiceBtn: document.getElementById('voice-btn'),
    contextMenu: document.getElementById('context-menu'),
    feedPanel: document.getElementById('feed-panel'),
    dialogPanel: document.getElementById('dialog-panel'),
    notesPanel: document.getElementById('notes-panel'),
    settingsPanel: document.getElementById('settings-panel'),
    dialogHistory: document.getElementById('dialog-history'),
    dialogInput: document.getElementById('dialog-input'),
    notesList: document.getElementById('notes-list'),
    noteInput: document.getElementById('note-input'),
    audioPlayer: document.getElementById('audio-player'),
    dragArea: document.getElementById('drag-area'),
    gifContainer: document.getElementById('gif-container'),
    gifPlayer: document.getElementById('gif-player')
  };
}

// 初始化应用
async function init() {
  console.log('TomorinPet 启动中...');

  // 初始化 DOM 元素
  initElements();

  // 加载保存的配置和状态
  loadState();

  // 初始化事件监听
  initEventListeners();

  // 注释掉手动拖拽，使用 Electron 原生拖拽支持
  // initDrag();

  // 获取当前位置和天气
  await getWeatherByIP();

  // 更新亲密度显示
  updateIntimacyDisplay();

  // 加载笔记
  loadNotes();

  // 启动天气自动刷新
  startWeatherRefresh();

  // 启动音乐监听
  startMusicMonitoring();

  // 加载 GIF 文件列表
  loadGifFiles();

  // 启动不活跃检测
  startInactivityMonitor();

  console.log('TomorinPet 启动完成');
}

// 加载保存的状态
function loadState() {
  // 加载配置
  const savedConfig = store.get('config');
  if (savedConfig) {
    state.config = { ...state.config, ...savedConfig };
  }

  // 加载亲密度
  state.intimacy = store.get('intimacy', 0);

  // 加载最后登录日期
  state.lastLoginDate = store.get('lastLoginDate', null);

  // 检查是否是新的一天
  const today = new Date().toDateString();
  if (state.lastLoginDate !== today) {
    // 新的一天，增加亲密度
    addIntimacy(5, '每日登录');
    state.lastLoginDate = today;
    store.set('lastLoginDate', today);
  }

  // 加载城市
  state.currentCity = store.get('city', state.config.DEFAULT_CITY || '北京');

  // 填充设置面板
  fillSettings();
}

// 保存状态
function saveState() {
  store.set('config', state.config);
  store.set('intimacy', state.intimacy);
  store.set('city', state.currentCity);
}

// 初始化事件监听
function initEventListeners() {
  // 企鹅点击
  let clickCount = 0;
  let clickTimer;

  elements.penguin.addEventListener('click', () => {
    clickCount++;
    clearTimeout(clickTimer);

    clickTimer = setTimeout(() => {
      if (clickCount === 1) {
        // 单击：显示台词
        handlePenguinClick();
      } else if (clickCount === 2) {
        // 双击：播放特殊动画
        handlePenguinDoubleClick();
      }
      clickCount = 0;
    }, 300);
  });

  // 拖拽功能
  initDrag();

  // 右键菜单
  elements.penguin.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    showContextMenu(e.clientX, e.clientY);
  });

  // 点击其他地方关闭菜单
  document.addEventListener('click', (e) => {
    if (!elements.contextMenu.contains(e.target)) {
      hideContextMenu();
    }
  });

  // 右键菜单项点击
  document.querySelectorAll('.menu-item').forEach(item => {
    item.addEventListener('click', () => handleMenuAction(item.dataset.action));
  });

  // 面板关闭按钮
  document.querySelectorAll('.close-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const panel = btn.dataset.close;
      hidePanel(panel);
    });
  });

  // 食物选择
  document.querySelectorAll('.food-item').forEach(item => {
    item.addEventListener('click', () => {
      const food = item.dataset.food;
      handleFeed(food);
      hidePanel('feed');
    });
  });

  // 对话发送
  document.getElementById('send-dialog').addEventListener('click', sendDialog);
  elements.dialogInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      sendDialog();
    }
  });

  // 笔记添加
  document.getElementById('add-note').addEventListener('click', addNote);

  // 设置保存
  document.getElementById('save-settings').addEventListener('click', saveSettings);

  // 发声按钮
  elements.voiceBtn.addEventListener('click', playRandomVoice);

  // 音频播放结束处理
  elements.audioPlayer.addEventListener('ended', () => {
    console.log('语音播放结束');
    elements.voiceBtn.classList.remove('playing');
  });

  // 音频播放错误处理
  elements.audioPlayer.addEventListener('error', (e) => {
    console.error('音频播放错误:', e);
    showSpeech('音频播放错误...');
  });

  // 天气卡片关闭按钮
  document.getElementById('weather-close').addEventListener('click', (e) => {
    e.stopPropagation();
    hideWeatherCard();
  });

  // 放大缩小按钮
  document.getElementById('zoom-in').addEventListener('click', (e) => {
    e.stopPropagation();
    zoomPenguin(0.1);
  });

  document.getElementById('zoom-out').addEventListener('click', (e) => {
    e.stopPropagation();
    zoomPenguin(-0.1);
  });

  // 鼠标滚轮缩放
  document.getElementById('penguin-container').addEventListener('wheel', (e) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    zoomPenguin(delta);
  });
}

// 企鹅缩放
let currentScale = 1;
const MIN_SCALE = 0.5;
const MAX_SCALE = 2;

function zoomPenguin(delta) {
  currentScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, currentScale + delta));
  elements.penguin.style.transform = `scale(${currentScale})`;
}

// 拖拽功能
function initDrag() {
  let isDragging = false;
  let startX, startY;

  elements.dragArea.addEventListener('mousedown', (e) => {
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    elements.dragArea.style.cursor = 'grabbing';
  });

  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;

    const offsetX = e.clientX - startX;
    const offsetY = e.clientY - startY;

    // 通过 IPC 通知主进程移动窗口
    if (window.electronAPI && window.electronAPI.windowDrag) {
      window.electronAPI.windowDrag(offsetX, offsetY);
    }

    startX = e.clientX;
    startY = e.clientY;
  });

  document.addEventListener('mouseup', () => {
    isDragging = false;
    elements.dragArea.style.cursor = 'move';
  });
}

// 处理企鹅点击
function handlePenguinClick() {
  // 如果正在播放 GIF，先停止
  if (state.isPlayingGif) {
    stopGif();
    return;
  }

  // 更新互动时间
  updateInteractionTime();

  // 增加亲密度
  addIntimacy(1, '点击互动');

  // 播放捏捏动画
  elements.penguin.classList.add('squishing');
  setTimeout(() => {
    elements.penguin.classList.remove('squishing');
  }, 400);

  // 显示随机天气台词
  showRandomWeatherDialog();

  // 显示天气卡片
  showWeatherCard();

  // 显示发声按钮
  elements.voiceBtn.classList.remove('hidden');
}

// 显示天气卡片
function showWeatherCard() {
  elements.weatherCard.classList.add('visible');

  // 5秒后自动隐藏
  setTimeout(() => {
    elements.weatherCard.classList.remove('visible');
  }, 5000);
}

// 隐藏天气卡片
function hideWeatherCard() {
  elements.weatherCard.classList.remove('visible');
}

// 处理企鹅双击
function handlePenguinDoubleClick() {
  // 随机选择旋转或跳跃动画
  const animation = Math.random() > 0.5 ? 'rotate' : 'jump';
  elements.penguin.style.animation = `${animation} 1s ease-in-out`;

  // 动画结束后恢复浮动
  setTimeout(() => {
    elements.penguin.style.animation = 'float 3s ease-in-out infinite';
  }, 1000);

  // 增加亲密度
  addIntimacy(2, '双击互动');

  // 显示台词
  showSpeech('咕咕嘎嘎！');
}

// 显示随机天气台词
function showRandomWeatherDialog() {
  if (!state.weather) {
    showSpeech('天气数据还没加载好...');
    return;
  }

  const weatherType = getWeatherType(state.weather);
  const dialogs = weatherDialogs[weatherType] || weatherDialogs.clear;
  const randomDialog = dialogs[Math.floor(Math.random() * dialogs.length)];

  // 根据亲密度调整台词
  const finalDialog = adjustDialogByIntimacy(randomDialog);
  showSpeech(finalDialog);
}

// 根据亲密度调整台词
function adjustDialogByIntimacy(dialog) {
  const intimacy = state.intimacy;
  const userName = state.config.userName;

  if (intimacy >= 81) {
    // 挚友：加入名字
    return dialog.replace('...，', `...，${userName}，`);
  } else if (intimacy >= 61) {
    // 好朋友♪：偶尔加音符
    if (Math.random() > 0.7) {
      return dialog + '♪';
    }
  }
  return dialog;
}

// 显示气泡对话框
function showSpeech(text, duration = 3000) {
  elements.speechText.textContent = text;
  elements.speechBubble.classList.remove('hidden');

  setTimeout(() => {
    elements.speechBubble.classList.add('hidden');
  }, duration);
}

// 显示右键菜单
function showContextMenu(x, y) {
  elements.contextMenu.style.left = x + 'px';
  elements.contextMenu.style.top = y + 'px';
  elements.contextMenu.classList.remove('hidden');
}

// 隐藏右键菜单
function hideContextMenu() {
  elements.contextMenu.classList.add('hidden');
}

// 处理菜单动作
function handleMenuAction(action) {
  hideContextMenu();

  switch (action) {
    case 'weather':
      showWeatherCard();
      break;
    case 'music':
      showSpeech('正在听: ' + (state.currentMusic || '无'));
      break;
    case 'play-voice':
      playRandomVoice();
      break;
    case 'feed-pet':
      showPanel('feed');
      break;
    case 'talk':
      showPanel('dialog');
      break;
    case 'notes':
      showPanel('notes');
      loadNotes();
      break;
    case 'settings':
      showPanel('settings');
      break;
    case 'hide':
      if (window.electronAPI && window.electronAPI.minimizeToTray) {
        window.electronAPI.minimizeToTray();
      }
      break;
  }
}

// 显示面板
function showPanel(panel) {
  const panelMap = {
    'feed': elements.feedPanel,
    'dialog': elements.dialogPanel,
    'notes': elements.notesPanel,
    'settings': elements.settingsPanel
  };

  const panelElement = panelMap[panel];
  if (panelElement) {
    panelElement.classList.remove('hidden');
  }
}

// 隐藏面板
function hidePanel(panel) {
  const panelMap = {
    'feed': elements.feedPanel,
    'dialog': elements.dialogPanel,
    'notes': elements.notesPanel,
    'settings': elements.settingsPanel
  };

  const panelElement = panelMap[panel];
  if (panelElement) {
    panelElement.classList.add('hidden');
  }
}

// 喂食
function handleFeed(food) {
  const dialogs = foodDialogs[food];
  const randomDialog = dialogs[Math.floor(Math.random() * dialogs.length)];

  // 增加亲密度
  const intimacyBonus = { fish: 3, riceball: 2, strawberry: 2, coffee: 1 }[food] || 1;
  addIntimacy(intimacyBonus, '喂食');

  // 播放吃东西动画
  elements.penguin.style.transform = 'scale(1.1)';
  setTimeout(() => {
    elements.penguin.style.transform = '';
  }, 300);

  // 显示台词
  showSpeech(randomDialog);
}

// 播放随机语音（最高优先级）
function playRandomVoice() {
  // 如果正在播放 GIF，立即停止
  if (state.isPlayingGif) {
    stopGif();
  }

  // 停止当前正在播放的音频
  if (!elements.audioPlayer.paused) {
    elements.audioPlayer.pause();
    elements.audioPlayer.currentTime = 0;
  }

  // 更新互动时间（防止播放语音时触发不活跃检测）
  updateInteractionTime();

  // 添加播放动画
  elements.voiceBtn.classList.add('playing');

  const voices = [
    '高松灯语音1.mp3',
    '高松灯语音2.mp3',
    '高松灯语音3.mp3',
    '高松灯语音4.mp3',
    '高松灯语音5.mp3'
  ];

  const randomVoice = voices[Math.floor(Math.random() * voices.length)];
  // 使用相对路径
  const voiceSrc = './高松灯语音/' + randomVoice;

  console.log('播放语音:', randomVoice, '路径:', voiceSrc);

  elements.audioPlayer.src = voiceSrc;
  elements.audioPlayer.volume = 1.0; // 最大音量

  const playPromise = elements.audioPlayer.play();
  if (playPromise !== undefined) {
    playPromise.then(() => {
      console.log('语音播放成功');
      showSpeech('咕咕嘎嘎♪');
    }).catch(e => {
      console.error('播放语音失败:', e);
      console.error('错误详情:', e.message);
      console.error('音频元素状态:', {
        paused: elements.audioPlayer.paused,
        currentSrc: elements.audioPlayer.currentSrc,
        error: elements.audioPlayer.error
      });
      showSpeech('语音播放失败...');
      elements.voiceBtn.classList.remove('playing');
    });
  }
}

// 发送对话
async function sendDialog() {
  const input = elements.dialogInput.value.trim();
  if (!input) return;

  // 显示用户消息
  addDialogMessage(input, 'user');
  elements.dialogInput.value = '';

  // 检查 API Key
  if (!state.config.openaiKey) {
    setTimeout(() => {
      addDialogMessage('请先在设置中配置 API Key...', 'tomorin');
    }, 500);
    return;
  }

  try {
    // 调用 OpenAI API
    const response = await callOpenAI(input);

    // 显示回复
    addDialogMessage(response, 'tomorin');

    // 增加亲密度
    addIntimacy(1, '对话互动');

  } catch (error) {
    console.error('AI 回复失败:', error);
    addDialogMessage('抱歉...我不知道该怎么回答...', 'tomorin');
  }
}

// 添加对话消息
function addDialogMessage(text, type) {
  const messageDiv = document.createElement('div');
  messageDiv.className = `dialog-message ${type}`;
  messageDiv.textContent = text;
  elements.dialogHistory.appendChild(messageDiv);

  // 滚动到底部
  elements.dialogHistory.scrollTop = elements.dialogHistory.scrollHeight;

  // 限制历史记录数量
  while (elements.dialogHistory.children.length > 10) {
    elements.dialogHistory.removeChild(elements.dialogHistory.firstChild);
  }
}

// 调用 OpenAI API
async function callOpenAI(message) {
  const { openaiKey, openaiBaseUrl, openaiModel, userName } = state.config;
  const intimacy = state.intimacy;

  // 构建角色设定
  let personality = '性格内向认真，喜欢音乐，说话简短不超过 20 字，偶尔说"咕咕嘎嘎"';
  if (intimacy >= 81) {
    personality += `，对方是你的挚友${userName}`;
  } else if (intimacy >= 61) {
    personality += `，对方是你的好朋友${userName}`;
  } else {
    personality += `，对方是${userName}`;
  }

  const systemPrompt = `你是高松灯（MyGO!!!!!成员），${personality}。请用她的口吻回答。`;

  const response = await fetch(`${openaiBaseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${openaiKey}`
    },
    body: JSON.stringify({
      model: openaiModel,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: message }
      ],
      max_tokens: 100,
      temperature: 0.8
    })
  });

  const data = await response.json();

  if (data.error) {
    throw new Error(data.error.message);
  }

  return data.choices[0].message.content.trim();
}

// 增加亲密度
function addIntimacy(amount, reason) {
  const oldValue = state.intimacy;
  state.intimacy = Math.min(100, state.intimacy + amount);

  if (state.intimacy !== oldValue) {
    console.log(`亲密度增加: ${oldValue} -> ${state.intimacy} (${reason})`);
    updateIntimacyDisplay();
    saveState();
  }
}

// 更新亲密度显示
function updateIntimacyDisplay() {
  elements.intimacyValue.textContent = state.intimacy;

  let title = intimacyTitles.stranger;
  if (state.intimacy >= 81) {
    title = intimacyTitles['best-friend'];
  } else if (state.intimacy >= 61) {
    title = intimacyTitles['good-friend-singing'];
  } else if (state.intimacy >= 41) {
    title = intimacyTitles['good-friend'];
  } else if (state.intimacy >= 21) {
    title = intimacyTitles['friend'];
  }

  elements.intimacyTitle.textContent = title;
  elements.intimacyDisplay.classList.remove('hidden');
}

// 获取天气类型
function getWeatherType(weather) {
  const { main, temp, wind } = weather;
  const weatherId = main.id;

  // 高温
  if (temp > 35) {
    return 'hot';
  }

  // 大风（风速 > 10 m/s）
  if (wind && wind.speed > 10) {
    return 'windy';
  }

  // 根据天气 ID 判断
  if (weatherId >= 200 && weatherId < 300) {
    return 'thunderstorm';
  } else if (weatherId >= 300 && weatherId < 600) {
    return weatherId < 520 ? 'rain' : 'snow';
  } else if (weatherId >= 600 && weatherId < 700) {
    return 'snow';
  } else if (weatherId >= 700 && weatherId < 800) {
    return 'mist';
  } else if (weatherId === 800) {
    return 'clear';
  } else {
    return 'clouds';
  }
}

// 根据 IP 获取城市
async function getCityByIP() {
  try {
    const response = await fetch('http://ip-api.com/json/?lang=zh-CN');
    const data = await response.json();

    if (data.status === 'success') {
      return data.city;
    }
  } catch (error) {
    console.error('IP 定位失败:', error);
  }
  return null;
}

// 通过 IP 获取天气
async function getWeatherByIP() {
  const city = await getCityByIP();
  if (city) {
    state.currentCity = city;
    await fetchWeather(city);
  } else {
    // 使用默认城市
    await fetchWeather(state.currentCity);
  }
}

// 获取天气数据
async function fetchWeather(city) {
  if (!state.config.openweatherKey) {
    console.warn('未配置 OpenWeatherMap API Key');
    showSpeech('请配置天气 API Key...');
    return;
  }

  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${state.config.openweatherKey}&units=metric`;
    const response = await fetch(url);
    const data = await response.json();

    if (data.cod === 200) {
      state.weather = {
        city: data.name,
        temp: Math.round(data.main.temp),
        feelsLike: Math.round(data.main.feels_like),
        main: data.weather[0],
        wind: data.wind
      };
      state.currentCity = data.name;
      saveState();
      updateWeatherDisplay();
      updatePenguinMood();
      updateAccessories();
    } else {
      console.error('天气获取失败:', data.message);
      showSpeech('天气获取失败...');
    }
  } catch (error) {
    console.error('天气获取错误:', error);
    showSpeech('天气获取错误...');
  }
}

// 更新天气显示
function updateWeatherDisplay() {
  if (!state.weather) return;

  const weather = state.weather;
  const weatherType = getWeatherType(weather);

  // 更新天气卡片
  elements.weatherCity.textContent = weather.city;
  elements.weatherTemp.textContent = `${weather.temp}°C`;
  elements.weatherFeels.textContent = `体感: ${weather.feelsLike}°C`;

  // 设置天气图标
  const weatherIcons = {
    clear: '☀️',
    clouds: '☁️',
    rain: '🌧️',
    snow: '❄️',
    thunderstorm: '⛈️',
    mist: '🌫️',
    hot: '🔥',
    windy: '💨'
  };
  elements.weatherIcon.textContent = weatherIcons[weatherType] || '🌤️';

  // 更新菜单中的天气信息
  updateMenuInfo();
}

// 更新企鹅心情
function updatePenguinMood() {
  if (!state.weather) return;

  const weatherType = getWeatherType(state.weather);
  const moodClasses = {
    clear: 'happy',
    rain: 'sad',
    snow: 'excited',
    thunderstorm: 'scared',
    clouds: 'calm',
    hot: 'hot',
    windy: 'windy',
    mist: 'calm'
  };

  // 移除所有心情类
  Object.values(moodClasses).forEach(cls => {
    elements.penguin.classList.remove(cls);
  });

  // 添加对应心情类
  const moodClass = moodClasses[weatherType];
  if (moodClass) {
    elements.penguin.classList.add(moodClass);
  }
}

// 更新配件
function updateAccessories() {
  if (!state.weather) return;

  const weatherType = getWeatherType(state.weather);

  let accessoryHtml = '';

  switch (weatherType) {
    case 'clear':
      accessoryHtml += accessories.sunglasses;
      break;
    case 'rain':
      accessoryHtml += accessories.umbrella;
      accessoryHtml += accessories.raincoat;
      break;
    case 'snow':
      accessoryHtml += accessories.scarf;
      accessoryHtml += accessories.earmuffs;
      accessoryHtml += accessories.hat;
      break;
    case 'hot':
      accessoryHtml += accessories.sunglasses;
      accessoryHtml += accessories.fan;
      break;
    case 'windy':
      accessoryHtml += accessories.scarf;
      break;
  }

  elements.accessories.innerHTML = accessoryHtml;
}

// 更新菜单中的天气和音乐信息
function updateMenuInfo() {
  // 更新天气信息
  if (state.weather) {
    document.getElementById('menu-weather-detail').textContent =
      `${state.weather.temp}°C ${state.weather.main.description}`;
  }

  // 更新音乐信息
  document.getElementById('menu-music-detail').textContent =
    state.currentMusic || '无';
}

// 启动音乐监听
function startMusicMonitoring() {
  // 使用 MediaSession API 监听媒体信息
  if ('mediaSession' in navigator) {
    // 定期检查媒体会话信息
    setInterval(() => {
      try {
        const mediaSession = navigator.mediaSession;
        if (mediaSession.metadata) {
          const artist = mediaSession.metadata.artist || '';
          const title = mediaSession.metadata.title || '';
          const album = mediaSession.metadata.album || '';

          if (title) {
            let musicInfo = title;
            if (artist) musicInfo = `${artist} - ${musicInfo}`;
            if (album) musicInfo += ` (${album})`;

            if (state.currentMusic !== musicInfo) {
              state.currentMusic = musicInfo;
              updateMenuInfo();
              console.log('检测到音乐:', musicInfo);
            }
          }
        }
      } catch (e) {
        // 忽略错误
      }
    }, 3000); // 每3秒检查一次
  }

  // 监听页面上的 audio 元素
  document.addEventListener('play', (e) => {
    if (e.target.tagName === 'AUDIO') {
      const audio = e.target;
      // 尝试从源文件名或标题获取音乐信息
      let musicName = audio.title || '未知音乐';

      if (audio.src) {
        const src = audio.src;
        const fileName = src.split('/').pop().split('?')[0];
        if (fileName) {
          musicName = decodeURIComponent(fileName.replace(/\.[^/.]+$/, ''));
        }
      }

      if (state.currentMusic !== musicName) {
        state.currentMusic = musicName;
        updateMenuInfo();
        console.log('检测到音频播放:', musicName);
      }
    }
  }, true);

  // 初始化菜单信息
  updateMenuInfo();
}

// 加载 GIF 文件列表
function loadGifFiles() {
  const gifDir = path.join(__dirname, '2d', '随机播放');

  try {
    const files = fs.readdirSync(gifDir);
    state.gifFiles = files.filter(file => file.toLowerCase().endsWith('.gif'));
    console.log('找到 GIF 文件:', state.gifFiles.length, '个');
  } catch (e) {
    console.error('加载 GIF 文件失败:', e);
  }
}

// 播放随机 GIF
function playRandomGif() {
  if (state.gifFiles.length === 0) {
    console.log('没有 GIF 文件可播放');
    return;
  }

  const randomGif = state.gifFiles[Math.floor(Math.random() * state.gifFiles.length)];
  const gifPath = path.join(__dirname, '2d', '随机播放', randomGif);

  console.log('播放 GIF:', randomGif);

  elements.gifPlayer.src = gifPath;
  elements.gifContainer.classList.remove('hidden');
  elements.penguin.classList.add('hidden');
  state.isPlayingGif = true;

  // GIF 播放完成后（3-6秒随机时长）
  const duration = 3000 + Math.random() * 3000;
  setTimeout(() => {
    stopGif();
  }, duration);
}

// 停止 GIF 播放
function stopGif() {
  if (!state.isPlayingGif) return;

  elements.gifContainer.classList.add('hidden');
  elements.penguin.classList.remove('hidden');
  elements.gifPlayer.src = '';
  state.isPlayingGif = false;

  // 重置互动计时器
  resetInactivityTimer();
}

// 启动不活跃检测
function startInactivityMonitor() {
  // 监听所有交互事件
  const interactionEvents = [
    'click', 'mousedown', 'mousemove',
    'keydown', 'scroll', 'touchstart'
  ];

  interactionEvents.forEach(event => {
    document.addEventListener(event, resetInactivityTimer, { passive: true });
  });

  // 初始启动
  resetInactivityTimer();
}

// 重置不活跃计时器
function resetInactivityTimer() {
  state.lastInteractionTime = Date.now();

  // 清除之前的定时器
  if (state.inactivityTimer) {
    clearTimeout(state.inactivityTimer);
  }

  // 设置新的定时器
  state.inactivityTimer = setTimeout(() => {
    if (!state.isPlayingGif) {
      console.log('超过1分钟无互动，播放随机 GIF');
      playRandomGif();
    }
  }, state.config.inactivityTimeout || 60000);
}

// 更新互动时间（供其他函数调用）
function updateInteractionTime() {
  resetInactivityTimer();
}

// 启动天气自动刷新
function startWeatherRefresh() {
  const interval = state.config.WEATHER_REFRESH_INTERVAL || 30 * 60 * 1000;

  setInterval(() => {
    if (state.currentCity) {
      fetchWeather(state.currentCity);
    }
  }, interval);
}

// 笔记功能
function loadNotes() {
  const notes = store.get('notes', []);
  elements.notesList.innerHTML = '';

  notes.forEach((note, index) => {
    const noteElement = createNoteElement(note, index);
    elements.notesList.appendChild(noteElement);
  });
}

function createNoteElement(note, index) {
  const div = document.createElement('div');
  div.className = 'note-item';

  const textDiv = document.createElement('div');
  textDiv.className = 'note-text';
  textDiv.textContent = note.text;

  const dateDiv = document.createElement('div');
  dateDiv.className = 'note-date';
  dateDiv.textContent = new Date(note.date).toLocaleString('zh-CN');

  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'note-delete';
  deleteBtn.innerHTML = '×';
  deleteBtn.addEventListener('click', () => deleteNote(index));

  div.appendChild(textDiv);
  div.appendChild(dateDiv);
  div.appendChild(deleteBtn);

  return div;
}

function addNote() {
  const text = elements.noteInput.value.trim();
  if (!text) return;

  const notes = store.get('notes', []);
  notes.unshift({
    text: text,
    date: Date.now()
  });

  store.set('notes', notes);
  elements.noteInput.value = '';

  loadNotes();
  showSpeech('笔记已保存...');
}

function deleteNote(index) {
  const notes = store.get('notes', []);
  notes.splice(index, 1);
  store.set('notes', notes);

  loadNotes();
}

// 设置功能
function fillSettings() {
  document.getElementById('openweather-key').value = state.config.openweatherKey || '';
  document.getElementById('openai-key').value = state.config.openaiKey || '';
  document.getElementById('openai-base-url').value = state.config.openaiBaseUrl || 'https://api.openai.com/v1';
  document.getElementById('user-name').value = state.config.userName || '朋友';
}

function saveSettings() {
  state.config.openweatherKey = document.getElementById('openweather-key').value;
  state.config.openaiKey = document.getElementById('openai-key').value;
  state.config.openaiBaseUrl = document.getElementById('openai-base-url').value || 'https://api.openai.com/v1';
  state.config.userName = document.getElementById('user-name').value || '朋友';

  saveState();
  hidePanel('settings');

  // 如果配置了天气 API Key，重新获取天气
  if (state.config.openweatherKey && !state.weather) {
    fetchWeather(state.currentCity);
  }

  showSpeech('设置已保存...');
}

// 等待 DOM 加载完成后启动应用
document.addEventListener('DOMContentLoaded', init);
