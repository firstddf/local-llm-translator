/**
 * 本地模型网页翻译插件 - Popup Script
 * Copyright (C) 2026 firstddf
 * 
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 * 
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 * 
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

// Popup 脚本

// 初始化
async function init() {
  const statusEl = document.getElementById('status');
  
  chrome.runtime.sendMessage({action: "getConfig"}, (config) => {
    console.log('配置信息:', config);
    if (config && config.targetLang) {
      statusEl.textContent = `目标语言：${config.targetLang}`;
    } else {
      statusEl.textContent = '目标语言：中文';
    }
  });
  
  // 获取当前翻译模式 - 延迟发送确保 content script 已加载
  setTimeout(() => {
    chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
      if (tabs && tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {action: "getTranslationMode"}, (response) => {
          if (chrome.runtime.lastError) {
            console.log('获取模式失败:', chrome.runtime.lastError.message);
          } else if (response && response.mode) {
            updateModeButtons(response.mode);
          }
        });
      }
    });
  }, 200);
}

// 更新模式按钮状态
function updateModeButtons(currentMode) {
  document.querySelectorAll('.mode-btn').forEach(btn => {
    if (btn.dataset.mode === currentMode) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
}

// 切换翻译模式
function setTranslationMode(mode) {
  chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
    if (tabs && tabs[0]) {
      chrome.tabs.sendMessage(tabs[0].id, {action: "setTranslationMode", mode: mode}, (response) => {
        if (chrome.runtime.lastError) {
          console.error('发送模式切换失败:', chrome.runtime.lastError);
        } else {
          updateModeButtons(mode);
        }
      });
    }
  });
}

// 绑定模式按钮事件
document.querySelectorAll('.mode-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.mode;
    setTranslationMode(mode);
  });
});

// 点击按钮触发翻译
document.getElementById('translateBtn').addEventListener('click', () => {
  console.log('点击翻译按钮');
  const btn = document.getElementById('translateBtn');
  const originalText = btn.textContent;
  
  // 设置为加载状态
  btn.textContent = '翻译中...';
  btn.disabled = true;
  btn.style.background = '#6b7280';
  
  // 发送到当前活动标签
  chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
    if (tabs && tabs[0]) {
      chrome.tabs.sendMessage(tabs[0].id, {action: "translatePage"}, (response) => {
        if (chrome.runtime.lastError) {
          console.error('发送失败:', chrome.runtime.lastError);
          // 失败状态
          btn.textContent = '❌ 发送失败';
          btn.style.background = '#dc2626';
          setTimeout(() => {
            btn.textContent = originalText;
            btn.disabled = false;
            btn.style.background = '#0078d7';
          }, 2000);
        } else if (response && response.success) {
          console.log('翻译指令已发送');
          // 成功状态
          btn.textContent = '✅ 翻译中';
          btn.style.background = '#059669';
          setTimeout(() => {
            btn.textContent = originalText;
            btn.disabled = false;
            btn.style.background = '#0078d7';
          }, 2000);
        } else {
          btn.textContent = '❌ 翻译失败';
          btn.style.background = '#dc2626';
          setTimeout(() => {
            btn.textContent = originalText;
            btn.disabled = false;
            btn.style.background = '#0078d7';
          }, 2000);
        }
      });
    } else {
      btn.textContent = '❌ 无标签页';
      btn.style.background = '#dc2626';
      setTimeout(() => {
        btn.textContent = originalText;
        btn.disabled = false;
        btn.style.background = '#0078d7';
      }, 2000);
    }
  });
});

// 保存日志按钮
document.getElementById('saveLogsBtn').addEventListener('click', () => {
  chrome.runtime.sendMessage({action: "saveLogs"}, () => {
    alert('日志已保存到下载文件夹');
  });
});

// 打开设置页面
document.getElementById('settingsLink').addEventListener('click', (e) => {
  e.preventDefault();
  chrome.tabs.create({url: 'options.html'});
});

// 启动
init();
