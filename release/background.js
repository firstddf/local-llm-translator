/**
 * 本地模型网页翻译插件 - Background Service Worker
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

console.log('Background Service Worker 已启动');

let isRunning = false;
let localModelUrl = "http://localhost:8080";
let debugLogs = []; // 收集调试日志
let logCounter = 0;

// 重写 console.log，收集日志
const originalConsoleLog = console.log;
const originalConsoleWarn = console.warn;
const originalConsoleError = console.error;
const originalConsoleInfo = console.info;

function addLog(message) {
  const logEntry = {
    timestamp: new Date().toISOString(),
    message: message
  };
  debugLogs.push(logEntry);
  
  // 限制日志数量，避免内存溢出
  if (debugLogs.length > 1000) {
    debugLogs = debugLogs.slice(-500); // 保留最近 500 条
  }
}

console.log = function(...args) {
  addLog(args.join(' '));
  originalConsoleLog.apply(console, args);
};

console.warn = function(...args) {
  addLog('[WARN] ' + args.join(' '));
  originalConsoleWarn.apply(console, args);
};

console.error = function(...args) {
  addLog('[ERROR] ' + args.join(' '));
  originalConsoleError.apply(console, args);
};

console.info = function(...args) {
  addLog('[INFO] ' + args.join(' '));
  originalConsoleInfo.apply(console, args);
};

// 保存日志到文件
function saveLogsToFile() {
  if (debugLogs.length === 0) {
    originalConsoleLog('没有日志可保存');
    return;
  }
  
  const logContent = debugLogs.map(log => `[${log.timestamp}] ${log.message}`).join('\n');
  
  // 在控制台输出完整日志
  originalConsoleLog('===== 完整日志开始 (共', debugLogs.length, '条) =====');
  originalConsoleLog(logContent);
  originalConsoleLog('===== 完整日志结束 =====');
  
  // 创建下载链接
  const encodedContent = encodeURIComponent(logContent);
  const dataUrl = `data:text/plain;charset=utf-8,${encodedContent}`;
  
  // 生成带时间的文件名（格式：YYYYMMDD_HHMMSS）
  const now = new Date();
  const timeStr = now.getFullYear() + 
                 String(now.getMonth() + 1).padStart(2, '0') + 
                 String(now.getDate()).padStart(2, '0') + 
                 '_' + 
                 String(now.getHours()).padStart(2, '0') + 
                 String(now.getMinutes()).padStart(2, '0') + 
                 String(now.getSeconds()).padStart(2, '0');
  
  chrome.downloads.download({
    url: dataUrl,
    filename: `translation-log-${timeStr}.txt`,
    saveAs: false  // 不弹出对话框，直接下载到默认下载文件夹
  }, (downloadId) => {
    if (chrome.runtime.lastError) {
      originalConsoleLog('保存日志失败:', chrome.runtime.lastError.message);
    } else {
      originalConsoleLog('日志已保存到下载文件夹:', downloadId);
    }
  });
  
  debugLogs = []; // 清空日志
}

function callLocalLLM(text, targetLang, type = 'article', retryCount = 0) {
  // 限制重试次数，避免无限循环
  const maxRetries = 2;
  
  // 限制文本长度，避免模型处理过长文本
  const truncatedText = text.length > 200 ? text.substring(0, 200) + '...' : text;
  
  let prompt;
  if (type === 'label') {
    // 标签翻译：名词替换，简洁准确
    prompt = `
你是一个专业的翻译助手，任务是将给定的标签或短文本翻译成${targetLang}。

要求：
1. 只返回翻译结果，不要添加任何思考过程、解释或标记
2. 翻译结果必须是纯${targetLang}，不要混合其他语言
3. 翻译要简洁、准确，符合标签的使用场景
4. 不要重复内容
5. 如果是英文缩写（如 FAQ、API、URL 等），直接保留不翻译

原文：
${truncatedText}

翻译结果：
`;
  } else {
    // 文章翻译：整块翻译，流畅自然
    prompt = `
你是一个专业的翻译助手，任务是将给定的文章内容翻译成${targetLang}。

要求：
1. 只返回翻译结果，不要添加任何思考过程、解释或标记
2. 翻译结果必须是纯${targetLang}，不要混合其他语言
3. 翻译要准确、流畅、自然，保持原文的风格和意思
4. 不要重复内容

原文：
${truncatedText}

翻译结果：
`;
  }
  
  console.log('发送翻译请求:', { text: truncatedText.substring(0, 50) + '...', targetLang, type, retryCount });
  console.log('=== 发送给大模型的 Prompt ===');
  console.log(prompt);
  console.log('=== Prompt 结束 ===');
  
  const body = {
    prompt: prompt,
    n_predict: type === 'label' ? 50 : 200,  // 增加长文本预测长度
    temperature: 0.3,
    stop: ["</think>", "Thinking Process:", "翻译完成", "结果：", "原文："]
  };
  
  console.log('请求参数:', JSON.stringify(body, null, 2));
  
  return fetch(localModelUrl + '/completion', {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  })
  .then(response => {
    if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    return response.json();
  })
  .then(data => {
    console.log('=== 大模型返回的原始数据 ===');
    console.log(JSON.stringify(data, null, 2));
    console.log('=== 原始数据结束 ===');
    
    console.log('收到模型响应:', { content: data.content?.substring(0, 100) + '...' });
    let content = data.content?.trim() || '';
    
    console.log('原始翻译内容:', content.substring(0, 100));
    
    // 清理重复内容和思考过程标记
    content = removeDuplicateContent(content, type);
    
    console.log('清理后的翻译内容:', content.substring(0, 100));
    
    // 确保返回中文翻译（限制重试次数）
    if (targetLang === '中文' && /^[a-zA-Z\s]+$/.test(content) && retryCount < maxRetries) {
      console.warn(`翻译结果仍然是英文，重试 ${retryCount + 1}/${maxRetries}:`, content);
      // 尝试重新翻译，增加重试计数
      return callLocalLLM(text, targetLang, type, retryCount + 1);
    }
    
    // 如果超过重试次数还是英文，就返回原文
    if (/^[a-zA-Z\s]+$/.test(content)) {
      console.warn('超过重试次数，返回原文:', content);
      return content;
    }
    
    // 如果内容为空，返回错误信息
    if (!content || content.length === 0) {
      console.error('翻译结果为空:', { text, type, targetLang });
      return `[翻译失败：结果为空]`;
    }
    
    return content;
  })
  .catch(error => {
    console.error("LLM Call Failed:", error);
    throw error;
  });
}

// 去除重复内容的辅助函数
function removeDuplicateContent(text, type = 'article') {
  if (!text || text.length === 0) {
    return '';
  }
  
  // 首先清理思考过程标记
  text = text.replace(/<think>[\s\S]*?<\/think>/g, '');
  text = text.replace(/<think>/g, '');
  text = text.replace(/<\/think>/g, '');
  text = text.replace(/Thinking Process:[\s\S]*?\n/g, '');
  
  text = text.trim();
  
  // 如果清理后为空，返回原文
  if (text.length === 0) {
    return '';
  }
  
  // 对于标签类型，直接返回，不做过多处理
  if (type === 'label') {
    // 只去除明显的重复
    text = text.replace(/(\w+)\1+/g, '$1');
    return text;
  }
  
  // 对于文章类型，保留更多内容
  // 清理无意义的重复模式
  text = text.replace(/(\w+)\1+/g, '$1');
  
  // 不要过度处理句子，保留原始结构
  return text;
}

function translateText(text, targetLang, type = 'article') {
  return callLocalLLM(text, targetLang, type)
  .then(result => {
    console.log('translateText 返回:', { text: text.substring(0, 30), result: result?.substring(0, 30), type });
    // 如果结果为空，返回错误信息
    if (!result || result.length === 0) {
      console.error('翻译结果为空:', { text, type });
      return `[翻译失败：结果为空]`;
    }
    return result;
  })
  .catch(e => {
    console.error('translateText 错误:', e);
    return `[翻译错误：${e.message}]`;
  });
}

function handleTranslation(request, sendResponse) {
  if (isRunning) {
    sendResponse({ error: 'Translation already in progress' });
    return;
  }
  
  isRunning = true;
  console.log('=== 开始翻译 ===');
  
  // 处理新的数据结构
  const items = request.data?.items || request.texts || [];
  console.log('文本数量:', items.length);
  
  chrome.storage.sync.get(['apiEndpoint', 'targetLang'], function(config) {
    localModelUrl = config.apiEndpoint || 'http://localhost:8080';
    const targetLang = config.targetLang || '中文';
    
    console.log('配置信息:', { apiEndpoint: localModelUrl, targetLang });
    
    if (items.length === 0) {
      console.error('没有要翻译的文本');
      sendResponse({ translations: [], error: 'No texts' });
      isRunning = false;
      return;
    }
    
    // 构建批量翻译的 Prompt
    const batchPrompt = buildBatchPrompt(items, targetLang);
    
    console.log('发送批量翻译请求，文本数量:', items.length);
    console.log('=== 批量翻译 Prompt ===');
    console.log(batchPrompt.substring(0, 500) + '...');
    console.log('=== Prompt 结束 ===');
    
    const body = {
      prompt: batchPrompt,
      n_predict: items.length * 100, // 每个文本预留 100 tokens
      temperature: 0.3,
      stop: ["</think>", "Thinking Process:", "翻译完成"]
    };
    
    fetch(localModelUrl + '/completion', {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    })
    .then(response => {
      if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      return response.json();
    })
    .then(data => {
      console.log('收到批量翻译响应');
      let content = data.content?.trim() || '';
      
      // 清理思考过程标记
      content = content.replace(/<think>[\s\S]*?<\/think>/g, '');
      content = content.replace(/<think>/g, '');
      content = content.replace(/Thinking Process:[\s\S]*?\n/g, '');
      
      console.log('清理后的响应:', content.substring(0, 500));
      
      // 解析批量翻译结果
      const translations = parseBatchTranslations(content, items);
      
      console.log('解析完成，翻译数量:', translations.length);
      sendResponse({ translations });
      isRunning = false;
      console.log('=== 翻译任务结束 ===');
    })
    .catch(error => {
      console.error("批量翻译失败:", error);
      sendResponse({ translations: [], error: error.message });
      isRunning = false;
    });
  });
}

// 构建批量翻译的 Prompt
function buildBatchPrompt(items, targetLang) {
  let prompt = `你是一个专业的翻译助手，任务是将给定的文本列表翻译成${targetLang}。

要求：
1. 只返回翻译结果，不要添加任何思考过程、解释或标记
2. 翻译结果必须是纯${targetLang}，不要混合其他语言
3. 翻译要准确、流畅、自然
4. 按顺序返回每个文本的翻译，每行一个
5. 保持原文本的格式和风格
6. 不要返回原文，只返回翻译
7. 不要添加任何前缀标记（如 [标签]、[文章] 等）

原文列表：
`;
  
  items.forEach((item, index) => {
    prompt += `${index + 1}. ${item.text}\n`;
  });
  
  prompt += `\n翻译结果（按顺序，每行一个，只返回${targetLang}）：\n`;
  
  return prompt;
}

// 解析批量翻译结果
function parseBatchTranslations(content, items) {
  const translations = [];
  const lines = content.split('\n');
  
  console.log('响应行数:', lines.length, '原文数量:', items.length);
  
  // 提取所有翻译行，严格过滤
  const translationLines = [];
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i].trim();
    
    // 跳过空行
    if (!line) continue;
    
    // 过滤掉纯数字行（包括带空格的数字）
    if (/^\s*\d+\s*$/.test(line)) continue;
    
    // 过滤掉只有标点的行
    if (/^[.,;:!?。，；：！？]+$/.test(line)) continue;
    
    // 清理行号和标记
    line = line.replace(/^\d+\.\s*/, '');
    // 清理所有方括号标记（如 [label]、[article]、[line]、[标签]、[文章]、[结果] 等）
    line = line.replace(/^\[[^\]]*\]\s*/, '');
    line = line.trim();
    
    // 跳过清理后为空的行
    if (!line) continue;
    
    translationLines.push(line);
  }
  
  console.log('有效翻译行数:', translationLines.length);
  
  // 尝试匹配每一行
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    let translation = translationLines[i] || `[翻译失败：结果为空]`;
    
    if (!translation || translation.length === 0) {
      translation = `[翻译失败：结果为空]`;
    }
    
    // 如果翻译结果和原文相同，标记为未翻译
    if (translation === item.text) {
      console.warn('翻译结果与原文相同:', item.text);
      // 尝试使用原文作为翻译（可能是专有名词）
      // 不修改 translation，保留原样
    }
    
    translations.push({
      id: item.id,
      translation: translation
    });
    
    console.log(`翻译 [${item.id}]: ${item.text.substring(0, 30)} -> ${translation.substring(0, 30)}`);
  }
  
  return translations;
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('收到消息:', request.action);
  
  if (request.action === 'saveLogs') {
    saveLogsToFile();
    sendResponse({ success: true });
    return true;
  }
  
  if (request.action === 'getConfig') {
    chrome.storage.sync.get(['apiEndpoint', 'targetLang'], (config) => {
      sendResponse(config || { 
        apiEndpoint: 'http://localhost:8080',
        targetLang: '中文'
      });
    });
    return true;
  }
  
  if (request.action === 'saveConfig') {
    chrome.storage.sync.set(request.config, () => {
      sendResponse({ success: true });
    });
    return true;
  }
  
  if (request.action === 'translatePage') {
    chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
      if (tabs && tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {action: "translatePage"}, () => {
          sendResponse({ success: !chrome.runtime.lastError });
        });
      } else {
        sendResponse({ success: false, error: 'No active tab' });
      }
    });
    return true;
  }
  
  if (request.action === 'translate') {
    handleTranslation(request, sendResponse);
    return true;
  }
  
  if (request.action === 'ping') {
    sendResponse({ success: true, status: 'alive' });
    return true;
  }
  
  sendResponse({ error: 'Unknown action' });
  return true;
});
