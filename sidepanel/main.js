// Lingo Bingo - Compact Chat-Based UI
import { detectLanguage, getSupportedLanguages } from '../utils/languageDetection.js';
import { saveContent, getSavedItems, deleteSavedItem, getSettings, updateSettings } from '../storage/storage.js';
import { generateActivity, getActivityTypes } from '../api/llm.js';

// State
let currentContent = null;
let currentSettings = null;
let translations = {};
let customActivities = [];

// Initialize the application
async function init() {
  await loadSettings();
  await loadTranslations(currentSettings.uiLanguage);
  await loadCustomActivities();
  populateActivityDropdown();
  setupEventListeners();
  updateUILanguageButton();
}

// Load settings from storage
async function loadSettings() {
  currentSettings = await getSettings();
  document.getElementById('targetLanguage').value = currentSettings.targetLanguage;
  document.getElementById('instructionLanguage').value = currentSettings.instructionLanguage;
  document.getElementById('difficulty').value = currentSettings.difficulty;
  document.getElementById('apiKeyInput').value = currentSettings.apiKey || '';
}

// Load translations
async function loadTranslations(lang) {
  try {
    const response = await fetch(`../i18n/${lang}.json`);
    translations = await response.json();
  } catch (error) {
    console.error('Failed to load translations:', error);
    const response = await fetch('../i18n/en.json');
    translations = await response.json();
  }
}

// Get nested translation value
function getTranslation(key) {
  const keys = key.split('.');
  let value = translations;
  for (const k of keys) {
    if (value && typeof value === 'object') {
      value = value[k];
    } else {
      return key;
    }
  }
  return value || key;
}

// Load custom activities from storage
async function loadCustomActivities() {
  const result = await chrome.storage.local.get('customActivities');
  customActivities = result.customActivities || [];
  renderCustomActivitiesList();
}

// Save custom activities to storage
async function saveCustomActivities() {
  await chrome.storage.local.set({ customActivities });
  renderCustomActivitiesList();
  populateActivityDropdown();
}

// Render custom activities list in settings
function renderCustomActivitiesList() {
  const container = document.getElementById('customActivitiesList');

  if (customActivities.length === 0) {
    container.innerHTML = '<p style="color: var(--text-secondary); font-size: 11px; text-align: center; padding: 8px;">No custom activities yet</p>';
    return;
  }

  container.innerHTML = '';
  customActivities.forEach((activity, index) => {
    const item = document.createElement('div');
    item.className = 'custom-activity-item';
    item.innerHTML = `
      <span>${activity.name}</span>
      <button data-index="${index}" title="Delete">×</button>
    `;
    item.querySelector('button').addEventListener('click', () => deleteCustomActivity(index));
    container.appendChild(item);
  });
}

// Delete custom activity
async function deleteCustomActivity(index) {
  customActivities.splice(index, 1);
  await saveCustomActivities();
  showToast('Activity deleted', 'success');
}

// Populate activity dropdown
function populateActivityDropdown() {
  const select = document.getElementById('activitySelect');
  const builtInActivities = getActivityTypes();

  // Clear existing options except first
  select.innerHTML = '<option value="">Select activity...</option>';

  // Add built-in activities
  const builtInGroup = document.createElement('optgroup');
  builtInGroup.label = 'Built-in Activities';

  builtInActivities.forEach(activity => {
    const option = document.createElement('option');
    option.value = activity.id;
    option.textContent = activity.name;
    builtInGroup.appendChild(option);
  });
  select.appendChild(builtInGroup);

  // Add custom activities if any
  if (customActivities.length > 0) {
    const customGroup = document.createElement('optgroup');
    customGroup.label = 'Custom Activities';

    customActivities.forEach((activity, index) => {
      const option = document.createElement('option');
      option.value = `custom_${index}`;
      option.textContent = activity.name;
      customGroup.appendChild(option);
    });
    select.appendChild(customGroup);
  }

  updateGenerateButton();
}

// Update generate button state
function updateGenerateButton() {
  const btn = document.getElementById('generateBtn');
  const select = document.getElementById('activitySelect');
  btn.disabled = !currentContent || !select.value;
}

// Update UI language button text
function updateUILanguageButton() {
  const langBtn = document.getElementById('currentLang');
  if (currentSettings.uiLanguage === 'en') {
    langBtn.innerHTML = '<span class="active">EN</span>/中文';
  } else {
    langBtn.innerHTML = 'EN/<span class="active">中文</span>';
  }
}

// Setup event listeners
function setupEventListeners() {
  // UI Language Toggle
  document.getElementById('uiLanguageToggle').addEventListener('click', toggleUILanguage);

  // Settings Modal
  document.getElementById('settingsBtn').addEventListener('click', () => openModal('settingsModal'));
  document.getElementById('closeSettingsBtn').addEventListener('click', () => closeModal('settingsModal'));
  document.getElementById('saveSettingsBtn').addEventListener('click', saveSettingsHandler);

  // Saved Articles Modal
  document.getElementById('savedArticlesBtn').addEventListener('click', openSavedArticlesModal);
  document.getElementById('closeSavedArticlesBtn').addEventListener('click', () => closeModal('savedArticlesModal'));

  // Add Custom Activity Modal
  document.getElementById('addCustomActivityBtn').addEventListener('click', () => openModal('addActivityModal'));
  document.getElementById('closeAddActivityBtn').addEventListener('click', () => closeModal('addActivityModal'));
  document.getElementById('saveCustomActivityBtn').addEventListener('click', saveCustomActivity);

  // Content Editor Modal
  document.getElementById('closeEditorBtn').addEventListener('click', () => closeModal('editorModal'));
  document.getElementById('cancelEditBtn').addEventListener('click', () => closeModal('editorModal'));
  document.getElementById('saveEditBtn').addEventListener('click', saveContentEdit);

  // Page Import
  document.getElementById('useCurrentPageBtn').addEventListener('click', extractCurrentPage);
  document.getElementById('useSelectedTextBtn').addEventListener('click', extractSelectedText);

  // Activity Selection
  document.getElementById('activitySelect').addEventListener('change', updateGenerateButton);
  document.getElementById('generateBtn').addEventListener('click', handleGenerate);

  // Settings changes
  document.getElementById('targetLanguage').addEventListener('change', (e) => {
    currentSettings.targetLanguage = e.target.value;
    updateSettings({ targetLanguage: e.target.value });
  });

  document.getElementById('instructionLanguage').addEventListener('change', (e) => {
    currentSettings.instructionLanguage = e.target.value;
    updateSettings({ instructionLanguage: e.target.value });
  });

  document.getElementById('difficulty').addEventListener('change', (e) => {
    currentSettings.difficulty = e.target.value;
    updateSettings({ difficulty: e.target.value });
  });
}

// Toggle UI language
async function toggleUILanguage() {
  const newLang = currentSettings.uiLanguage === 'en' ? 'zh' : 'en';
  currentSettings.uiLanguage = newLang;
  await updateSettings({ uiLanguage: newLang });
  await loadTranslations(newLang);
  updateUILanguageButton();
  showToast(newLang === 'en' ? 'Switched to English' : '已切换到中文');
}

// Modal helpers
function openModal(modalId) {
  document.getElementById(modalId).classList.remove('hidden');
}

function closeModal(modalId) {
  document.getElementById(modalId).classList.add('hidden');
}

// Extract current page content
async function extractCurrentPage() {
  const btn = document.getElementById('useCurrentPageBtn');
  const status = document.getElementById('contentStatus');

  btn.disabled = true;
  status.textContent = 'Extracting...';
  status.classList.remove('has-content');

  try {
    const result = await chrome.runtime.sendMessage({ action: 'extractPageContent' });

    if (result.error) {
      throw new Error(result.error);
    }

    const langResult = detectLanguage(result.content);
    result.sourceLanguage = langResult.language;

    currentContent = result;

    const wordCount = result.content.split(/\s+/).length;
    status.textContent = `${wordCount} words (${langResult.name})`;
    status.classList.add('has-content');

    updateGenerateButton();
    showToast('Page content imported', 'success');
  } catch (error) {
    console.error('Error extracting page:', error);
    status.textContent = 'Extraction failed';
    showToast(`Error: ${error.message}`, 'error');
  } finally {
    btn.disabled = false;
  }
}

// Extract selected text
async function extractSelectedText() {
  const btn = document.getElementById('useSelectedTextBtn');
  const status = document.getElementById('contentStatus');

  btn.disabled = true;
  status.textContent = 'Getting selection...';
  status.classList.remove('has-content');

  try {
    const result = await chrome.runtime.sendMessage({ action: 'getSelectedText' });

    if (result.error) {
      throw new Error(result.error);
    }

    if (!result.selectedText || result.selectedText.trim().length === 0) {
      showToast('No text selected on page', 'error');
      status.textContent = 'No content';
      return;
    }

    const langResult = detectLanguage(result.selectedText);

    currentContent = {
      title: result.title || 'Selected Text',
      url: result.url || '',
      content: result.selectedText.trim(),
      sourceLanguage: langResult.language
    };

    const wordCount = currentContent.content.split(/\s+/).length;
    status.textContent = `${wordCount} words (${langResult.name})`;
    status.classList.add('has-content');

    updateGenerateButton();
    showToast('Selected text imported', 'success');
  } catch (error) {
    console.error('Error extracting selected text:', error);
    status.textContent = 'Selection failed';
    showToast(`Error: ${error.message}`, 'error');
  } finally {
    btn.disabled = false;
  }
}

// Handle generate button click
async function handleGenerate() {
  const select = document.getElementById('activitySelect');
  const activityValue = select.value;

  if (!currentContent) {
    showToast('Import content first', 'error');
    return;
  }

  if (!activityValue) {
    showToast('Select an activity', 'error');
    return;
  }

  if (!currentSettings.apiKey) {
    showToast('Set API key in Settings', 'error');
    openModal('settingsModal');
    return;
  }

  // Add loading message to chat
  addChatMessage('loading', '<div class="spinner-small"></div> Generating exercise...');

  try {
    let exercise;

    if (activityValue.startsWith('custom_')) {
      // Custom activity
      const index = parseInt(activityValue.replace('custom_', ''));
      const customActivity = customActivities[index];

      exercise = await generateCustomActivity(customActivity);
    } else {
      // Built-in activity
      exercise = await generateActivity({
        activityType: activityValue,
        content: currentContent.content,
        sourceLanguage: currentContent.sourceLanguage,
        targetLanguage: currentSettings.targetLanguage,
        instructionLanguage: currentSettings.instructionLanguage,
        difficulty: currentSettings.difficulty,
        apiKey: currentSettings.apiKey
      });
    }

    // Remove loading message
    removeLastChatMessage();

    // Display exercise in chat
    displayExerciseInChat(exercise);

  } catch (error) {
    console.error('Error generating exercise:', error);
    removeLastChatMessage();
    addChatMessage('system', `<p style="color: var(--error-color);">Error: ${error.message}</p>`);
    showToast('Generation failed', 'error');
  }
}

// Generate custom activity
async function generateCustomActivity(customActivity) {
  const prompt = `You are an expert language learning exercise generator.
Your task is to create engaging and educational language learning exercises.

Important guidelines:
- Generate exercises in the TARGET LANGUAGE: ${currentSettings.targetLanguage}
- Provide all instructions and explanations in the INSTRUCTION LANGUAGE: ${currentSettings.instructionLanguage}
- Adapt content complexity to DIFFICULTY LEVEL: ${currentSettings.difficulty}
- Base exercises on the provided source content
- Format output as valid JSON only

${customActivity.prompt}

SOURCE LANGUAGE: ${currentContent.sourceLanguage}
TARGET LANGUAGE: ${currentSettings.targetLanguage}
INSTRUCTION LANGUAGE: ${currentSettings.instructionLanguage}
DIFFICULTY LEVEL: ${currentSettings.difficulty}

SOURCE CONTENT:
${currentContent.content.substring(0, 3000)}

Generate the exercise in this exact JSON format:
{
  "activityType": "custom",
  "activityName": "${customActivity.name}",
  "difficulty": "${currentSettings.difficulty}",
  "instructions": "Clear instructions for the learner",
  "items": [
    {
      "question": "The exercise item or prompt",
      "options": ["Option A", "Option B", "Option C"],
      "answer": "The correct answer",
      "explanation": "Explanation"
    }
  ],
  "tips": "General tips for the exercise"
}`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${currentSettings.apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 2048,
          responseMimeType: 'application/json'
        }
      })
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'API request failed');
  }

  const data = await response.json();
  const generatedContent = data.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!generatedContent) {
    throw new Error('No content in API response');
  }

  let cleanedContent = generatedContent.trim();
  if (cleanedContent.startsWith('```json')) {
    cleanedContent = cleanedContent.slice(7);
  } else if (cleanedContent.startsWith('```')) {
    cleanedContent = cleanedContent.slice(3);
  }
  if (cleanedContent.endsWith('```')) {
    cleanedContent = cleanedContent.slice(0, -3);
  }

  return JSON.parse(cleanedContent.trim());
}

// Add message to chat
function addChatMessage(type, content) {
  const chatMessages = document.getElementById('chatMessages');

  // Remove welcome message if present
  const welcome = chatMessages.querySelector('.chat-welcome');
  if (welcome) {
    welcome.remove();
  }

  const messageDiv = document.createElement('div');
  messageDiv.className = `chat-message ${type}`;
  messageDiv.innerHTML = content;
  chatMessages.appendChild(messageDiv);

  // Scroll to bottom
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Remove last chat message
function removeLastChatMessage() {
  const chatMessages = document.getElementById('chatMessages');
  const lastMessage = chatMessages.lastElementChild;
  if (lastMessage && !lastMessage.classList.contains('chat-welcome')) {
    lastMessage.remove();
  }
}

// Display exercise in chat
function displayExerciseInChat(exercise) {
  let html = `<h3>${exercise.activityName || 'Exercise'}</h3>`;

  if (exercise.instructions) {
    html += `<p><strong>Instructions:</strong> ${exercise.instructions}</p>`;
  }

  if (exercise.items && Array.isArray(exercise.items)) {
    exercise.items.forEach((item, index) => {
      html += `<div class="exercise-item">`;
      html += `<div class="exercise-item-question">${index + 1}. ${item.question || item.prompt || ''}</div>`;

      if (item.options && Array.isArray(item.options)) {
        html += `<div class="exercise-item-options">`;
        item.options.forEach((option, optIndex) => {
          const optionLetter = String.fromCharCode(65 + optIndex);
          html += `<label><input type="radio" name="q${index}"> ${optionLetter}. ${option}</label>`;
        });
        html += `</div>`;
      }

      if (item.answer) {
        html += `<div class="exercise-answer hidden" data-answer="${index}"><strong>Answer:</strong> ${item.answer}</div>`;
      }

      if (item.explanation) {
        html += `<div class="exercise-explanation hidden" data-explanation="${index}"><strong>Explanation:</strong> ${item.explanation}</div>`;
      }

      html += `</div>`;
    });
  }

  if (exercise.tips) {
    html += `<p style="margin-top: 10px; font-size: 11px; color: var(--text-secondary);"><strong>Tips:</strong> ${exercise.tips}</p>`;
  }

  html += `
    <div class="chat-actions">
      <button class="btn btn-sm btn-secondary" onclick="toggleAllAnswers(this)">Show Answers</button>
      <button class="btn btn-sm btn-primary" onclick="saveCurrentContent()">Save Article</button>
    </div>
  `;

  addChatMessage('system', html);
}

// Toggle all answers in the last exercise
window.toggleAllAnswers = function(btn) {
  const messageDiv = btn.closest('.chat-message');
  const answers = messageDiv.querySelectorAll('.exercise-answer, .exercise-explanation');
  const isShowing = btn.textContent === 'Show Answers';

  answers.forEach(el => {
    if (isShowing) {
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  });

  btn.textContent = isShowing ? 'Hide Answers' : 'Show Answers';
};

// Save current content (global for button onclick)
window.saveCurrentContent = async function() {
  if (!currentContent) {
    showToast('No content to save', 'error');
    return;
  }

  try {
    await saveContent(currentContent);
    showToast('Article saved', 'success');
  } catch (error) {
    console.error('Error saving content:', error);
    showToast('Failed to save', 'error');
  }
};

// Save custom activity
async function saveCustomActivity() {
  const name = document.getElementById('customActivityName').value.trim();
  const prompt = document.getElementById('customActivityPrompt').value.trim();

  if (!name || !prompt) {
    showToast('Name and prompt are required', 'error');
    return;
  }

  customActivities.push({ name, prompt });
  await saveCustomActivities();

  // Clear form and close modal
  document.getElementById('customActivityName').value = '';
  document.getElementById('customActivityPrompt').value = '';
  closeModal('addActivityModal');

  showToast('Custom activity added', 'success');
}

// Open saved articles modal
async function openSavedArticlesModal() {
  await loadSavedArticles();
  openModal('savedArticlesModal');
}

// Load saved articles
async function loadSavedArticles() {
  const items = await getSavedItems();
  const container = document.getElementById('savedArticlesList');

  if (items.length === 0) {
    container.innerHTML = '<p class="no-items">No saved articles yet</p>';
    return;
  }

  container.innerHTML = '';
  items.slice(0, 10).forEach(item => {
    const itemEl = document.createElement('div');
    itemEl.className = 'saved-item';

    const langName = getLanguageName(item.sourceLanguage);
    const date = new Date(item.createdAt).toLocaleDateString();

    itemEl.innerHTML = `
      <div class="saved-item-info">
        <div class="saved-item-title">${item.title}</div>
        <div class="saved-item-meta">${langName} • ${date}</div>
      </div>
      <div class="saved-item-actions">
        <button data-action="load">Load</button>
        <button data-action="delete">Del</button>
      </div>
    `;

    itemEl.querySelector('[data-action="load"]').addEventListener('click', () => {
      loadSavedItem(item);
      closeModal('savedArticlesModal');
    });

    itemEl.querySelector('[data-action="delete"]').addEventListener('click', () => {
      deleteSavedArticle(item.id);
    });

    container.appendChild(itemEl);
  });
}

// Load a saved item
function loadSavedItem(item) {
  currentContent = {
    title: item.title,
    url: item.url,
    content: item.content,
    sourceLanguage: item.sourceLanguage
  };

  const wordCount = item.content.split(/\s+/).length;
  const langName = getLanguageName(item.sourceLanguage);
  const status = document.getElementById('contentStatus');
  status.textContent = `${wordCount} words (${langName})`;
  status.classList.add('has-content');

  updateGenerateButton();
  showToast('Article loaded', 'success');
}

// Delete a saved article
async function deleteSavedArticle(id) {
  if (confirm('Delete this article?')) {
    await deleteSavedItem(id);
    await loadSavedArticles();
    showToast('Article deleted', 'success');
  }
}

// Save settings
async function saveSettingsHandler() {
  const apiKey = document.getElementById('apiKeyInput').value.trim();
  await updateSettings({ apiKey });
  currentSettings.apiKey = apiKey;
  closeModal('settingsModal');
  showToast('Settings saved', 'success');
}

// Save content edit
function saveContentEdit() {
  const newContent = document.getElementById('contentEditor').value;
  if (currentContent) {
    currentContent.content = newContent;
    const langResult = detectLanguage(newContent);
    currentContent.sourceLanguage = langResult.language;

    const wordCount = newContent.split(/\s+/).length;
    const status = document.getElementById('contentStatus');
    status.textContent = `${wordCount} words (${langResult.name})`;
  }
  closeModal('editorModal');
  showToast('Content updated', 'success');
}

// Helper functions
function getLanguageName(code) {
  const languages = getSupportedLanguages();
  const lang = languages.find(l => l.code === code);
  return lang ? lang.name : code;
}

function showToast(message, type = 'info') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = `toast ${type}`;
  toast.classList.remove('hidden');

  setTimeout(() => {
    toast.classList.add('hidden');
  }, 2500);
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', init);
