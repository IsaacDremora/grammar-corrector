// Model to use
const MODEL = 'openai/gpt-3.5-turbo';  // GPT-3.5 Turbo via OpenRouter

let selectedText = '';
let correctedText = '';
let isEditing = false;

// Load selected text when popup opens
document.addEventListener('DOMContentLoaded', async () => {
  const contentDiv = document.getElementById('content');
  
  try {
    // Get selected text from storage
    const { selectedText: storedText, tabId } = await chrome.storage.local.get(['selectedText', 'tabId']);
    
    if (!storedText) {
      contentDiv.innerHTML = `
        <div class="error" style="display: block;">
          ❌ Текст не выделен. Выделите текст на странице и нажмите правую кнопку мыши.
        </div>
      `;
      return;
    }
    
    selectedText = storedText;
    
    // Clear storage after reading
    await chrome.storage.local.remove(['selectedText']);
    
    // Display original text and start correction
    displayOriginalText(selectedText);
    await correctGrammar(selectedText);
    
  } catch (error) {
    contentDiv.innerHTML = `
      <div class="error" style="display: block;">
        ❌ Ошибка: ${error.message}
      </div>
    `;
  }
});

function displayOriginalText(text) {
  const contentDiv = document.getElementById('content');
  contentDiv.innerHTML = `
    <div class="original-section">
      <div class="section-title">📄 Исходный текст</div>
      <div class="original-text">${escapeHtml(text)}</div>
    </div>
    
    <div class="corrected-section">
      <div class="section-title">✅ Исправленный текст <span style="font-size: 10px;">(нажмите для редактирования)</span></div>
      <div id="correctedText" class="corrected-text" contenteditable="false">Исправление...</div>
      <div class="edit-controls">
        <button id="editBtn" class="edit-btn">✏️ Редактировать</button>
      </div>
    </div>
    
    <div class="button-group">
      <button id="fastReplaceBtn" class="fast-replace-btn" disabled>⚡ Заменить сразу</button>
      <button id="copyBtn" class="secondary-btn" disabled>📋 Копировать</button>
    </div>
  `;
  
  // Add event listeners
  document.getElementById('editBtn').addEventListener('click', toggleEdit);
  document.getElementById('fastReplaceBtn').addEventListener('click', fastReplace);
  document.getElementById('copyBtn').addEventListener('click', copyToClipboard);
}

function toggleEdit() {
  const correctedDiv = document.getElementById('correctedText');
  const editBtn = document.getElementById('editBtn');
  
  isEditing = !isEditing;
  
  if (isEditing) {
    correctedDiv.contentEditable = 'true';
    correctedDiv.style.borderColor = '#FF9800';
    correctedDiv.style.background = '#fff8e1';
    editBtn.textContent = '💾 Сохранить';
  } else {
    correctedDiv.contentEditable = 'false';
    correctedDiv.style.borderColor = '#4CAF50';
    correctedDiv.style.background = 'white';
    editBtn.textContent = '✏️ Редактировать';
    
    // Update correctedText variable
    correctedText = correctedDiv.innerText;
  }
}

async function correctGrammar(text) {
  const correctedDiv = document.getElementById('correctedText');
  const fastReplaceBtn = document.getElementById('fastReplaceBtn');
  const copyBtn = document.getElementById('copyBtn');
  
  try {
    const { apiKey } = await chrome.storage.sync.get('apiKey');
    
    if (!apiKey) {
      throw new Error('API ключ OpenRouter не найден. Нажмите настройки и добавьте ключ.');
    }
    
    correctedDiv.innerHTML = '<div class="loading">Исправление грамматики с помощью GPT-3.5 Turbo...</div>';
    
    const result = await correctGrammarWithOpenRouter(text, apiKey);
    correctedText = result;
    
    correctedDiv.innerHTML = escapeHtml(result);
    correctedDiv.contentEditable = 'false';
    
    fastReplaceBtn.disabled = false;
    copyBtn.disabled = false;
    
  } catch (error) {
    correctedDiv.innerHTML = `
      <div style="color: #d32f2f; padding: 10px;">
        ❌ ${escapeHtml(error.message)}
      </div>
    `;
    console.error('Grammar correction error:', error);
  }
}

async function correctGrammarWithOpenRouter(text, apiKey) {
  const url = 'https://openrouter.ai/api/v1/chat/completions';
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
      'HTTP-Referer': 'https://grammar-corrector-extension',
      'X-Title': 'Grammar Corrector Extension'
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        {
          role: 'system',
          content: `Ты — профессиональный редактор русского текста. Твоя задача: исправлять грамматические, орфографические, пунктуационные и стилистические ошибки в русском языке. НЕ ПЕРЕВОДИ текст на другие языки, НЕ МЕНЯЙ смысл, НЕ ДОБАВЛЯЙ комментарии. Сохраняй оригинальный стиль и tone. Возвращай ТОЛЬКО исправленный текст на русском языке, без кавычек, без пояснений, без вступления.`
        },
        {
          role: 'user',
          content: `Исправь грамматику и орфографию в этом русском тексте. Верни только исправленную версию:\n\n${text}`
        }
      ],
      temperature: 0.3,
      max_tokens: 2000
    })
  });
  
  if (!response.ok) {
    let errorMessage = '';
    try {
      const errorData = await response.json();
      errorMessage = errorData.error?.message || JSON.stringify(errorData);
    } catch (e) {
      errorMessage = `HTTP ${response.status}: ${response.statusText}`;
    }
    
    if (response.status === 401) {
      throw new Error('Неверный API ключ. Получите бесплатный ключ на openrouter.ai');
    } else if (response.status === 429) {
      throw new Error('Слишком много запросов. Подождите немного.');
    } else {
      throw new Error(errorMessage);
    }
  }
  
  const data = await response.json();
  
  if (!data.choices || !data.choices[0] || !data.choices[0].message) {
    throw new Error('Неожиданный ответ от API');
  }
  
  let corrected = data.choices[0].message.content.trim();
  
  // Clean up any extra quotes
  corrected = corrected.replace(/^["']|["']$/g, '');
  
  return corrected;
}

// Быстрая замена текста на странице
function fastReplace() {
  const textToApply = document.getElementById('correctedText').innerText;
  
  chrome.runtime.sendMessage({
    action: "replaceText",
    text: textToApply
  });
  
  // Показываем уведомление о замене
  const fastReplaceBtn = document.getElementById('fastReplaceBtn');
  const originalText = fastReplaceBtn.textContent;
  fastReplaceBtn.textContent = '✅ Заменено!';
  fastReplaceBtn.disabled = true;
  
  setTimeout(() => {
    window.close();
  }, 800);
}

function copyToClipboard() {
  const text = document.getElementById('correctedText').innerText;
  navigator.clipboard.writeText(text);
  
  const copyBtn = document.getElementById('copyBtn');
  const originalText = copyBtn.textContent;
  copyBtn.textContent = '✅ Скопировано!';
  setTimeout(() => {
    copyBtn.textContent = originalText;
  }, 1500);
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

document.getElementById('openSettings').addEventListener('click', (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});