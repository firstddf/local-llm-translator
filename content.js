/**
 * 本地模型网页翻译插件 - Content Script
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

console.log('Content script 已加载');

// 全局变量：当前翻译模式
// 'contrast' - 英汉对照（显示原文和译文）
// 'replace' - 替换为中文（只显示译文）
// 'original' - 恢复英文（显示原文）
let translationMode = 'contrast';

// 设置翻译模式
function setTranslationMode(mode) {
  translationMode = mode;
  console.log('翻译模式设置为:', mode);
}

// 获取当前翻译模式
function getTranslationMode() {
  return translationMode;
}

let isTranslating = false;
const translatedNodes = new WeakSet();
const processedTexts = new Set();
let translationBatch = 0; // 翻译批次计数器

function getVisibleTexts() {
  const texts = [];
  
  // 扫描普通 DOM 和 Shadow DOM
  function scanNode(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    
    // 计数器，避免处理过多节点
    let count = 0;
    const maxNodes = 2000; // 增加处理的节点数量
    
    while ((node = walker.nextNode()) && count < maxNodes) {
      count++;
      
      // 跳过已经翻译过的节点
      if (translatedNodes.has(node)) {
        continue;
      }
      
      // 跳过已翻译节点的后代
      const parentElement = node.parentElement;
      if (parentElement && parentElement.closest('[data-translated="true"]')) {
        continue;
      }
      
      const text = node.textContent.trim();
      
      // 额外检查：如果节点在已翻译的 div 内部，跳过
      if (parentElement && parentElement.hasAttribute('data-translated')) {
        continue;
      }
      
      // 跳过代码块和表单元素
      const parent = node.parentNode;
      if (parent && (parent.tagName === 'CODE' || parent.tagName === 'PRE' || 
          parent.tagName === 'SCRIPT' || parent.tagName === 'STYLE' ||
          parent.tagName === 'TEXTAREA' || parent.tagName === 'INPUT')) {
        continue;
      }
      
      // 过滤条件 - 放宽限制，允许更长的文本
      if (text.length >= 2 && text.length < 1000 && 
          !processedTexts.has(text) &&
          // 过滤无意义的内容
          !/^[a-z]\s+then\s+[a-z]$/.test(text) &&
          // 过滤 CSS 样式代码
          !text.includes('{') && !text.includes('}') &&
          !text.includes('!sc') && !text.includes('data-styled') &&
          // 确保文本有实际意义
          !/^\s*$/.test(text) &&
          // 确保文本包含字母
          /[a-zA-Z]/.test(text) &&
          // 过滤掉已经翻译过的文本（包含中文）
          !/[\u4e00-\u9fa5]/.test(text)) {
        
        // 不限制在视口内，处理所有符合条件的文本
        // 区分标签和文章内容
        const isLabel = text.length < 30 && text.split(/\s+/).length <= 3;
        
        // 创建结构化的翻译项
        texts.push({ 
          id: texts.length.toString(), // 使用 texts 数组的长度作为 ID
          node, 
          text, 
          type: isLabel ? 'label' : 'article',
          // 记录节点位置信息
          path: getNodePath(node),
          tagName: node.parentNode ? node.parentNode.tagName : 'unknown'
        });
        // 不立即添加到 processedTexts，等翻译成功后再添加
      }
    }
    
    // 扫描 Shadow DOM
    if (root.querySelectorAll) {
      const shadowRoots = root.querySelectorAll('*');
      shadowRoots.forEach(el => {
        if (el.shadowRoot) {
          scanNode(el.shadowRoot);
        }
      });
    }
  }
  
  // 从 document.body 开始扫描
  scanNode(document.body);
  
  console.log('找到文本节点:', texts.length, '个，批次:', translationBatch);
  console.log('文本示例:', texts.slice(0, 10).map(t => ({ 
    text: t.text.substring(0, 50), 
    type: t.type, 
    length: t.text.length,
    tagName: t.tagName 
  })));
  return texts.slice(0, 50); // 一次翻译 50 条
}

// 获取节点的路径，用于标识节点位置
function getNodePath(node) {
  const path = [];
  let current = node;
  while (current && current !== document.body) {
    const siblings = Array.from(current.parentNode.childNodes);
    const index = siblings.indexOf(current);
    path.unshift(`${current.nodeName}[${index}]`);
    current = current.parentNode;
  }
  return path.join(' > ');
}

async function translatePage() {
  if (isTranslating) {
    console.log('跳过翻译：正在翻译中');
    return;
  }
  isTranslating = true;
  translationBatch++; // 增加批次计数
  
  // 启用滚动翻译
  enableScrollTranslation();
  
  const items = getVisibleTexts();
  if (items.length === 0) {
    console.log('没有可翻译的内容');
    isTranslating = false;
    return;
  }
  
  console.log('准备翻译:', items.length, '条');
  console.log('翻译内容类型:', items.map(i => ({ text: i.text.substring(0, 30) + '...', type: i.type, tagName: i.tagName })));
  
  try {
    // 构建翻译请求数据结构
    const translationRequest = {
      items: items.map(item => ({
        id: item.id,
        text: item.text,
        type: item.type,
        tagName: item.tagName
      }))
    };
    
    const response = await new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({action: "translate", data: translationRequest}, (response) => {
        if (chrome.runtime.lastError) {
          reject(chrome.runtime.lastError);
        } else {
          resolve(response);
        }
      });
    });
    
    console.log('收到翻译响应:', response);
    
    if (!response || !response.translations) {
      console.error('无响应');
      isTranslating = false;
      return;
    }
    
    let count = 0;
    let errorCount = 0;
    // 创建翻译结果映射，便于快速查找
    const translationMap = new Map();
    response.translations.forEach(trans => {
      if (trans.id && trans.translation) {
        translationMap.set(trans.id, trans.translation);
      }
    });
    
    // 处理翻译结果
items.forEach(item => {
  const translation = translationMap.get(item.id);
  
  console.log('检查翻译:', { 
    id: item.id, 
    text: item.text.substring(0, 30), 
    translation: translation?.substring(0, 30),
    tagName: item.tagName 
  });
  
  // 检查翻译结果是否为有效文本
  if (translation && 
      typeof translation === 'string' &&
      translation.length > 0 &&
      !translation.includes('<think>') &&
      !translation.includes('</think>') &&
      !translation.includes('Thinking Process:')) {
    
    // 根据模式设置内容
    if (translationMode === 'original') {
      // 恢复英文模式：不创建翻译 div，保持原文
      console.log('恢复英文模式，跳过:', item.text.substring(0, 30));
      // 标记为已处理，但不替换节点
      processedTexts.add(item.text);
      count++;
    } else {
      // 创建新的 div 元素
      const div = document.createElement('div');
      // 添加已翻译标记
      div.setAttribute('data-translated', 'true');
      // 设置内联样式，确保优先级最高
      div.setAttribute('style', `
        display: block !important;
        margin: 4px 0 !important;
        width: 100% !important;
        background-color: #f9f9f9 !important;
        padding: 4px !important;
        border-radius: 4px !important;
        border: 1px solid #ddd !important;
        z-index: 9999 !important;
        position: relative !important;
      `);
      
      // 根据模式设置内容
      if (translationMode === 'contrast') {
        // 英汉对照模式：显示原文和译文
        div.innerHTML = `<div style="text-decoration:underline;text-decoration-style:wavy;text-decoration-color:#999;color:#666 !important;">${item.text}</div><div style="color:#006600 !important;font-weight:bold !important;">${translation}</div>`;
      } else if (translationMode === 'replace') {
        // 替换为中文模式：只显示译文
        div.innerHTML = `<div style="color:#006600 !important;font-weight:bold !important;">${translation}</div>`;
      }
      
      // 替换节点
      if (item.node.parentNode) {
        console.log('替换节点:', item.text.substring(0, 30), '->', translation.substring(0, 30), '模式:', translationMode);
        // 保存原来的节点引用
        const originalNode = item.node;
        // 替换节点
        item.node.parentNode.replaceChild(div, item.node);
        // 标记原来的节点为已翻译
        translatedNodes.add(originalNode);
        // 也标记新创建的 div 为已翻译，防止重复处理
        translatedNodes.add(div);
        // 将已翻译的文本添加到 processedTexts
        processedTexts.add(item.text);
        count++;
      } else {
        console.warn('节点没有父节点:', item.text);
        errorCount++;
      }
    }
  } else {
    console.warn('翻译无效:', { id: item.id, translation });
    errorCount++;
  }
});
    console.log('完成:', count, '条，失败:', errorCount, '条');
  } catch (e) {
    console.error('错误:', e);
  }
  
  isTranslating = false;
}

// 页面加载时不自动翻译，只监听用户操作
console.log('Content script 已加载，等待用户操作');

// 滚动翻译功能
let scrollTimer = null;
let lastScrollTop = 0;
let scrollEnabled = false; // 滚动翻译开关，点击翻译后才启用

// 智能滚动监听
window.addEventListener('scroll', () => {
  // 如果滚动翻译未启用，直接返回
  if (!scrollEnabled) return;
  
  const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
  const scrollHeight = document.documentElement.scrollHeight;
  const clientHeight = window.innerHeight;
  const isScrollingDown = scrollTop > lastScrollTop;
  const isNearBottom = (scrollTop + clientHeight) >= (scrollHeight - 500); // 距离底部 500px 时触发
  
  lastScrollTop = scrollTop;
  
  // 只在向下滚动或接近底部时触发
  if (isScrollingDown || isNearBottom) {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      console.log('滚动触发翻译，批次:', translationBatch);
      // 滚动翻译时不清空 processedTexts，让 getVisibleTexts 自动过滤已翻译节点
      translatePage();
    }, 500); // 500ms 延迟，避免频繁触发
  }
});

// 启用滚动翻译
function enableScrollTranslation() {
  scrollEnabled = true;
  console.log('滚动翻译已启用');
}

// 监听 DOM 变化，检测动态加载的内容
let domObserver = null;

function observeDOM() {
  if (domObserver) domObserver.disconnect();
  
  domObserver = new MutationObserver((mutations) => {
    // 只在有节点添加时才记录
    const hasAddedNodes = mutations.some(m => m.addedNodes.length > 0);
    if (hasAddedNodes) {
      console.log('DOM 发生变化，可能有新内容加载');
    }
  });
  
  domObserver.observe(document.body, {
    childList: true,
    subtree: true
  });
}

// 页面加载时开始监听 DOM
observeDOM();

chrome.runtime.onMessage.addListener((req, sender, sendResponse) => {
  console.log('content.js 收到消息:', req.action, req);
  
  if (req.action === "translatePage") {
    console.log('收到 translatePage 消息，开始翻译');
    // 只在第一次翻译时清空 processedTexts
    if (translationBatch === 0) {
      processedTexts.clear();
      console.log('清空已处理文本集合');
    }
    translationBatch = 0;
    console.log('手动触发翻译，状态已重置');
    translatePage();
    sendResponse({success: true});
  }
  if (req.action === "setTranslationMode") {
    console.log('收到 setTranslationMode 消息，模式:', req.mode);
    // 设置翻译模式
    setTranslationMode(req.mode);
    
    // 如果是 original 模式，刷新页面恢复原文
    if (req.mode === 'original') {
      console.log('恢复英文模式，刷新页面');
      window.location.reload();
    }
    
    sendResponse({success: true});
  }
  if (req.action === "getTranslationMode") {
    console.log('收到 getTranslationMode 消息，当前模式:', translationMode);
    // 获取翻译模式
    sendResponse({mode: translationMode});
  }
  if (req.action === "resetTranslation") {
    processedTexts.clear();
    translationBatch = 0;
    console.log('翻译状态已重置');
    sendResponse({success: true});
  }
  if (req.action === "saveLogs") {
    console.log('请求保存日志...');
    chrome.runtime.sendMessage({action: "saveLogs"}, (response) => {
      console.log('日志保存响应:', response);
    });
    sendResponse({success: true});
  }
});
