// Lingo Bingo - Side Panel Main JavaScript
import { detectLanguage, getSupportedLanguages } from '../utils/languageDetection.js';
import { saveContent, getSavedItems, deleteSavedItem, getSettings, updateSettings } from '../storage/storage.js';
import { generateActivity, getActivityTypes } from '../api/llm.js';

// State
let currentContent = null;
let currentSettings = null;
let translations = {};
let currentExercise = null;
let showingAnswers = false;

// Activity types with their i18n keys
const ACTIVITY_KEYS = {
  keywordDrill: 'keywordDrill',
  paraphrasing: 'paraphrasing',
  synonymMatching: 'synonymMatching',
  antonymMatching: 'antonymMatching',
  wordFamilyGrouping: 'wordFamilyGrouping',
  oneSentenceSummary: 'oneSentenceSummary',
  creativeSentence: 'creativeSentence',
  microStory: 'microStory',
  trueFalse: 'trueFalse',
  guidedSentence: 'guidedSentence',
  fillInBlank: 'fillInBlank',
  dialogueCompletion: 'dialogueCompletion',
  clozeTest: 'clozeTest',
  errorCorrection: 'errorCorrection'
};

// Initialize the application
async function init() {
  await loadSettings();
  await loadTranslations(currentSettings.uiLanguage);
  updateUI();
  setupEventListeners();
  await loadSavedArticles();
  populateActivitiesGrid();
  populateSourceLanguageDropdown();
}

// Load settings from storage
async function loadSettings() {
  currentSettings = await getSettings();
  document.getElementById('targetLanguage').value = currentSettings.targetLanguage;
  document.getElementById('instructionLanguage').value = currentSettings.instructionLanguage;
  document.getElementById('difficulty').value = currentSettings.difficulty;
  document.getElementById('apiKeyInput').value = currentSettings.apiKey || '';
  updateUILanguageButton();
}

// Load translations
async function loadTranslations(lang) {
  try {
    const response = await fetch(`../i18n/${lang}.json`);
    translations = await response.json();
  } catch (error) {
    console.error('Failed to load translations:', error);
    // Fallback to English
    const response = await fetch('../i18n/en.json');
    translations = await response.json();
  }
}

// Update all UI text based on current language
function updateUI() {
  document.querySelectorAll('[data-i18n]').forEach(element => {
    const key = element.getAttribute('data-i18n');
    const text = getTranslation(key);
    if (text) {
      element.textContent = text;
    }
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
    const key = element.getAttribute('data-i18n-placeholder');
    const text = getTranslation(key);
    if (text) {
      element.placeholder = text;
    }
  });

  // Update activity buttons if they exist
  populateActivitiesGrid();
}

// Get nested translation value
function getTranslation(key) {
  const keys = key.split('.');
  let value = translations;
  for (const k of keys) {
    if (value && typeof value === 'object') {
      value = value[k];
    } else {
      return null;
    }
  }
  return value;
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

  // Settings
  document.getElementById('settingsBtn').addEventListener('click', openSettingsModal);
  document.getElementById('closeSettingsBtn').addEventListener('click', closeSettingsModal);
  document.getElementById('saveSettingsBtn').addEventListener('click', saveSettingsHandler);

  // Page Import
  document.getElementById('useCurrentPageBtn').addEventListener('click', extractCurrentPage);
  document.getElementById('useSelectedTextBtn').addEventListener('click', extractSelectedText);
  document.getElementById('saveContentBtn').addEventListener('click', saveCurrentContent);
  document.getElementById('editContentBtn').addEventListener('click', openContentEditor);

  // Activities Toggle
  document.getElementById('toggleActivitiesBtn').addEventListener('click', toggleActivitiesSection);

  // Content Editor
  document.getElementById('closeEditorBtn').addEventListener('click', closeContentEditor);
  document.getElementById('cancelEditBtn').addEventListener('click', closeContentEditor);
  document.getElementById('saveEditBtn').addEventListener('click', saveContentEdit);

  // Language Settings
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

  document.getElementById('sourceLanguageSelect').addEventListener('change', (e) => {
    if (e.target.value !== 'auto' && currentContent) {
      currentContent.sourceLanguage = e.target.value;
      document.getElementById('detectedLang').textContent = getLanguageName(e.target.value);
    }
  });

  // Exercise Modal
  document.getElementById('closeExerciseBtn').addEventListener('click', closeExerciseModal);
  document.getElementById('showAnswersBtn').addEventListener('click', toggleAnswers);
  document.getElementById('newExerciseBtn').addEventListener('click', closeExerciseModal);
}

// Toggle UI language
async function toggleUILanguage() {
  const newLang = currentSettings.uiLanguage === 'en' ? 'zh' : 'en';
  currentSettings.uiLanguage = newLang;
  await updateSettings({ uiLanguage: newLang });
  await loadTranslations(newLang);
  updateUILanguageButton();
  updateUI();
  showToast(getTranslation('common.success'));
}

// Extract current page content
async function extractCurrentPage() {
  const btn = document.getElementById('useCurrentPageBtn');
  const originalText = btn.querySelector('span').textContent;
  btn.disabled = true;
  btn.querySelector('span').textContent = getTranslation('pageImport.extracting');

  try {
    const result = await chrome.runtime.sendMessage({ action: 'extractPageContent' });

    if (result.error) {
      throw new Error(result.error);
    }

    // Detect language
    const langResult = detectLanguage(result.content);
    result.sourceLanguage = langResult.language;

    currentContent = result;

    // Update UI
    document.getElementById('contentInfo').classList.remove('hidden');
    document.getElementById('contentTitle').textContent = result.title || 'Untitled';
    document.getElementById('contentPreview').textContent = result.content.substring(0, 500) + (result.content.length > 500 ? '...' : '');
    document.getElementById('detectedLang').textContent = `${langResult.name} (${getTranslation('pageImport.detected')})`;

    // Update source language dropdown
    const sourceSelect = document.getElementById('sourceLanguageSelect');
    sourceSelect.value = 'auto';

    showToast(getTranslation('pageImport.extractSuccess'), 'success');
  } catch (error) {
    console.error('Error extracting page:', error);
    showToast(`${getTranslation('pageImport.extractError')}: ${error.message}`, 'error');
  } finally {
    btn.disabled = false;
    btn.querySelector('span').textContent = originalText;
  }
}

// Save current content
async function saveCurrentContent() {
  if (!currentContent) {
    showToast(getTranslation('pageImport.noContent'), 'error');
    return;
  }

  try {
    await saveContent(currentContent);
    showToast(getTranslation('pageImport.contentSaved'), 'success');
    await loadSavedArticles();
  } catch (error) {
    console.error('Error saving content:', error);
    showToast(getTranslation('common.error'), 'error');
  }
}

// Open content editor
function openContentEditor() {
  if (!currentContent) return;

  document.getElementById('contentEditor').value = currentContent.content;
  document.getElementById('editorModal').classList.remove('hidden');
}

// Close content editor
function closeContentEditor() {
  document.getElementById('editorModal').classList.add('hidden');
}

// Save content edit
function saveContentEdit() {
  const newContent = document.getElementById('contentEditor').value;
  if (currentContent) {
    currentContent.content = newContent;
    document.getElementById('contentPreview').textContent = newContent.substring(0, 500) + (newContent.length > 500 ? '...' : '');

    // Re-detect language
    const langResult = detectLanguage(newContent);
    currentContent.sourceLanguage = langResult.language;
    document.getElementById('detectedLang').textContent = `${langResult.name} (${getTranslation('pageImport.detected')})`;
  }
  closeContentEditor();
  showToast(getTranslation('common.success'), 'success');
}

// Populate source language dropdown
function populateSourceLanguageDropdown() {
  const select = document.getElementById('sourceLanguageSelect');
  const languages = getSupportedLanguages();

  // Clear existing options except auto
  while (select.children.length > 1) {
    select.removeChild(select.lastChild);
  }

  languages.forEach(lang => {
    const option = document.createElement('option');
    option.value = lang.code;
    option.textContent = `${lang.name} (${lang.nativeName})`;
    select.appendChild(option);
  });
}

// Populate activities grid
function populateActivitiesGrid() {
  const grid = document.getElementById('activitiesGrid');
  grid.innerHTML = '';

  Object.entries(ACTIVITY_KEYS).forEach(([activityId, i18nKey]) => {
    const button = document.createElement('button');
    button.className = 'activity-btn';
    button.textContent = getTranslation(`activities.${i18nKey}`) || activityId;
    button.dataset.activity = activityId;
    button.addEventListener('click', () => generateExercise(activityId));
    grid.appendChild(button);
  });
}

// Generate exercise
async function generateExercise(activityType) {
  if (!currentContent) {
    showToast(getTranslation('errors.noContent'), 'error');
    return;
  }

  if (!currentSettings.apiKey) {
    showToast(getTranslation('errors.noApiKey'), 'error');
    openSettingsModal();
    return;
  }

  // Open exercise modal
  document.getElementById('exerciseModal').classList.remove('hidden');
  document.getElementById('exerciseLoading').classList.remove('hidden');
  document.getElementById('exerciseContent').classList.add('hidden');
  showingAnswers = false;
  document.getElementById('showAnswersBtn').textContent = getTranslation('exercise.showAnswers');

  try {
    const exercise = await generateActivity({
      activityType,
      content: currentContent.content,
      sourceLanguage: currentContent.sourceLanguage,
      targetLanguage: currentSettings.targetLanguage,
      instructionLanguage: currentSettings.instructionLanguage,
      difficulty: currentSettings.difficulty,
      apiKey: currentSettings.apiKey
    });

    currentExercise = exercise;
    displayExercise(exercise);
  } catch (error) {
    console.error('Error generating exercise:', error);
    showToast(`${getTranslation('errors.apiError')}: ${error.message}`, 'error');
    closeExerciseModal();
  }
}

// Display exercise
function displayExercise(exercise) {
  document.getElementById('exerciseLoading').classList.add('hidden');
  document.getElementById('exerciseContent').classList.remove('hidden');

  // Title
  document.getElementById('exerciseTitle').textContent = exercise.activityName || getTranslation('exercise.title');

  // Instructions
  document.getElementById('exerciseInstructions').textContent = exercise.instructions || '';

  // Items
  const itemsContainer = document.getElementById('exerciseItems');
  itemsContainer.innerHTML = '';

  if (exercise.items && Array.isArray(exercise.items)) {
    exercise.items.forEach((item, index) => {
      const itemEl = document.createElement('div');
      itemEl.className = 'exercise-item';

      // Question
      const questionEl = document.createElement('div');
      questionEl.className = 'exercise-item-question';
      questionEl.textContent = `${index + 1}. ${item.question || item.prompt || ''}`;
      itemEl.appendChild(questionEl);

      // Options (if any)
      if (item.options && Array.isArray(item.options)) {
        const optionsEl = document.createElement('div');
        optionsEl.className = 'exercise-item-options';
        item.options.forEach((option, optIndex) => {
          const label = document.createElement('label');
          const input = document.createElement('input');
          input.type = 'radio';
          input.name = `question-${index}`;
          input.value = option;
          label.appendChild(input);
          label.appendChild(document.createTextNode(` ${String.fromCharCode(65 + optIndex)}. ${option}`));
          optionsEl.appendChild(label);
        });
        itemEl.appendChild(optionsEl);
      }

      // Answer (hidden initially)
      if (item.answer) {
        const answerEl = document.createElement('div');
        answerEl.className = 'exercise-item-answer answer-hidden';
        answerEl.innerHTML = `<strong>${getTranslation('exercise.showAnswers')}:</strong> ${item.answer}`;
        itemEl.appendChild(answerEl);
      }

      // Explanation (hidden initially)
      if (item.explanation) {
        const explanationEl = document.createElement('div');
        explanationEl.className = 'exercise-item-explanation answer-hidden';
        explanationEl.innerHTML = `<strong>${getTranslation('exercise.explanation')}:</strong> ${item.explanation}`;
        itemEl.appendChild(explanationEl);
      }

      itemsContainer.appendChild(itemEl);
    });
  }

  // Tips
  const tipsContainer = document.getElementById('exerciseTips');
  if (exercise.tips) {
    tipsContainer.textContent = exercise.tips;
    tipsContainer.classList.remove('hidden');
  } else {
    tipsContainer.classList.add('hidden');
  }
}

// Toggle answers visibility
function toggleAnswers() {
  showingAnswers = !showingAnswers;
  const btn = document.getElementById('showAnswersBtn');
  const answerElements = document.querySelectorAll('.exercise-item-answer, .exercise-item-explanation');

  if (showingAnswers) {
    btn.textContent = getTranslation('exercise.hideAnswers');
    answerElements.forEach(el => el.classList.remove('answer-hidden'));
  } else {
    btn.textContent = getTranslation('exercise.showAnswers');
    answerElements.forEach(el => el.classList.add('answer-hidden'));
  }
}

// Close exercise modal
function closeExerciseModal() {
  document.getElementById('exerciseModal').classList.add('hidden');
  currentExercise = null;
  showingAnswers = false;
}

// Load saved articles
async function loadSavedArticles() {
  const items = await getSavedItems();
  const container = document.getElementById('savedArticlesList');

  if (items.length === 0) {
    container.innerHTML = `<p class="no-items">${getTranslation('savedArticles.noItems')}</p>`;
    return;
  }

  container.innerHTML = '';
  items.slice(0, 10).forEach(item => {
    const itemEl = document.createElement('div');
    itemEl.className = 'saved-item';

    const infoEl = document.createElement('div');
    infoEl.className = 'saved-item-info';

    const titleEl = document.createElement('div');
    titleEl.className = 'saved-item-title';
    titleEl.textContent = item.title;

    const metaEl = document.createElement('div');
    metaEl.className = 'saved-item-meta';
    metaEl.textContent = `${getLanguageName(item.sourceLanguage)} • ${formatDate(item.createdAt)}`;

    infoEl.appendChild(titleEl);
    infoEl.appendChild(metaEl);

    const actionsEl = document.createElement('div');
    actionsEl.className = 'saved-item-actions';

    const loadBtn = document.createElement('button');
    loadBtn.className = 'btn-small';
    loadBtn.textContent = getTranslation('savedArticles.load');
    loadBtn.addEventListener('click', () => loadSavedItem(item));

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn-small';
    deleteBtn.textContent = getTranslation('savedArticles.delete');
    deleteBtn.addEventListener('click', () => deleteSavedArticle(item.id));

    actionsEl.appendChild(loadBtn);
    actionsEl.appendChild(deleteBtn);

    itemEl.appendChild(infoEl);
    itemEl.appendChild(actionsEl);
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

  document.getElementById('contentInfo').classList.remove('hidden');
  document.getElementById('contentTitle').textContent = item.title;
  document.getElementById('contentPreview').textContent = item.content.substring(0, 500) + (item.content.length > 500 ? '...' : '');
  document.getElementById('detectedLang').textContent = getLanguageName(item.sourceLanguage);

  showToast(getTranslation('common.success'), 'success');
}

// Delete a saved article
async function deleteSavedArticle(id) {
  if (confirm(getTranslation('savedArticles.confirmDelete'))) {
    await deleteSavedItem(id);
    await loadSavedArticles();
    showToast(getTranslation('common.success'), 'success');
  }
}

// Settings modal handlers
function openSettingsModal() {
  document.getElementById('settingsModal').classList.remove('hidden');
}

function closeSettingsModal() {
  document.getElementById('settingsModal').classList.add('hidden');
}

async function saveSettingsHandler() {
  const apiKey = document.getElementById('apiKeyInput').value.trim();
  await updateSettings({ apiKey });
  currentSettings.apiKey = apiKey;
  closeSettingsModal();
  showToast(getTranslation('settings.settingsSaved'), 'success');
}

// Helper functions
function getLanguageName(code) {
  const languages = getSupportedLanguages();
  const lang = languages.find(l => l.code === code);
  return lang ? lang.name : code;
}

function formatDate(timestamp) {
  const date = new Date(timestamp);
  return date.toLocaleDateString();
}

function showToast(message, type = 'info') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = `toast ${type}`;
  toast.classList.remove('hidden');

  setTimeout(() => {
    toast.classList.add('hidden');
  }, 3000);
}

// Toggle activities section visibility
function toggleActivitiesSection() {
  const container = document.getElementById('activitiesContainer');
  const btn = document.getElementById('toggleActivitiesBtn');

  container.classList.toggle('collapsed');
  btn.classList.toggle('collapsed');
}

// Extract selected text from the page
async function extractSelectedText() {
  const btn = document.getElementById('useSelectedTextBtn');
  const originalText = btn.querySelector('span').textContent;
  btn.disabled = true;
  btn.querySelector('span').textContent = getTranslation('pageImport.extracting');

  try {
    const result = await chrome.runtime.sendMessage({ action: 'getSelectedText' });

    if (result.error) {
      throw new Error(result.error);
    }

    if (!result.selectedText || result.selectedText.trim().length === 0) {
      showToast(getTranslation('pageImport.noSelection'), 'error');
      return;
    }

    // Detect language
    const langResult = detectLanguage(result.selectedText);

    currentContent = {
      title: result.title || 'Selected Text',
      url: result.url || '',
      content: result.selectedText.trim(),
      sourceLanguage: langResult.language
    };

    // Update UI
    document.getElementById('contentInfo').classList.remove('hidden');
    document.getElementById('contentTitle').textContent = currentContent.title;
    document.getElementById('contentPreview').textContent = currentContent.content.substring(0, 500) + (currentContent.content.length > 500 ? '...' : '');
    document.getElementById('detectedLang').textContent = `${langResult.name} (${getTranslation('pageImport.detected')})`;

    // Update source language dropdown
    const sourceSelect = document.getElementById('sourceLanguageSelect');
    sourceSelect.value = 'auto';

    showToast(getTranslation('pageImport.selectionSuccess'), 'success');
  } catch (error) {
    console.error('Error extracting selected text:', error);
    showToast(`${getTranslation('pageImport.extractError')}: ${error.message}`, 'error');
  } finally {
    btn.disabled = false;
    btn.querySelector('span').textContent = originalText;
  }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', init);
