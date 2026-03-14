/**
 * 本地模型网页翻译插件 - Options Script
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

// 加载当前配置
function loadConfig() {
  chrome.runtime.sendMessage({action: "getConfig"}, (config) => {
    if (config) {
      document.getElementById('modelProvider').value = config.modelProvider || 'llama';
      document.getElementById('modelName').value = config.modelName || 'Qwen3.5-4B-Q4_K_M.gguf';
      document.getElementById('apiEndpoint').value = config.apiEndpoint || 'http://localhost:8080';
      document.getElementById('modelPath').value = config.modelPath || 'E:\\ComfyUI\\models\\LLM\\qwen3.5llm';
    } else {
      // 默认使用 Llama 本地配置
      document.getElementById('modelProvider').value = 'llama';
      document.getElementById('modelName').value = 'Qwen3.5-4B-Q4_K_M.gguf';
      document.getElementById('apiEndpoint').value = 'http://localhost:8080';
      document.getElementById('modelPath').value = 'E:\\ComfyUI\\models\\LLM\\qwen3.5llm';
    }
  });
}

// 应用预设
function applyPreset(type) {
  if (type === 'ollama') {
    document.getElementById('modelProvider').value = 'ollama';
    document.getElementById('apiEndpoint').value = 'http://localhost:11434';
    document.getElementById('modelName').value = 'qwen3.5:latest';
    document.getElementById('modelPath').value = '';
  } else if (type === 'llama') {
    document.getElementById('modelProvider').value = 'llama';
    document.getElementById('apiEndpoint').value = 'http://localhost:8080';
    document.getElementById('modelName').value = 'llama-3-8b';
    document.getElementById('modelPath').value = '';
  } else if (type === 'llama-local') {
    // 本地 Llama 配置（用户指定路径 - Qwen3.5）
    document.getElementById('modelProvider').value = 'llama';
    document.getElementById('apiEndpoint').value = 'http://localhost:8080';
    document.getElementById('modelName').value = 'Qwen3.5-4B-Q4_K_M.gguf';
    document.getElementById('modelPath').value = 'E:\\ComfyUI\\models\\LLM\\qwen3.5llm';
  }
}

// 为预设按钮添加事件监听器
document.getElementById('preset-ollama').addEventListener('click', () => applyPreset('ollama'));
document.getElementById('preset-llama').addEventListener('click', () => applyPreset('llama'));
document.getElementById('preset-local').addEventListener('click', () => applyPreset('llama-local'));

// 保存配置
document.getElementById('saveBtn').addEventListener('click', () => {
  const config = {
    modelProvider: document.getElementById('modelProvider').value,
    modelName: document.getElementById('modelName').value,
    apiEndpoint: document.getElementById('apiEndpoint').value,
    modelPath: document.getElementById('modelPath').value
  };

  // 验证配置
  if (!config.modelName.trim()) {
    showMessage('请输入模型名称', 'error');
    return;
  }

  if (!config.apiEndpoint.trim()) {
    showMessage('请输入 API 端点', 'error');
    return;
  }

  // 保存配置
  chrome.runtime.sendMessage({action: "saveConfig", config: config}, (response) => {
    if (response.success) {
      showMessage('设置已保存！', 'success');
    } else {
      showMessage('保存失败，请重试', 'error');
    }
  });
});

// 显示消息
function showMessage(text, type) {
  const messageEl = document.getElementById('message');
  messageEl.textContent = text;
  messageEl.className = `message ${type}`;
  setTimeout(() => {
    messageEl.className = 'message';
  }, 3000);
}

// 初始化加载配置
loadConfig();