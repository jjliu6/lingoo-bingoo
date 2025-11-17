// Lingo Bingo - Carousel-Based UI with Chat Input
import { detectLanguage, getSupportedLanguages } from '../utils/languageDetection.js';
import { saveContent, getSavedItems, deleteSavedItem, getSettings, updateSettings, getActivityPreferences, saveActivityPreferences } from '../storage/storage.js';
import { generateActivity, getActivityTypes } from '../api/llm.js';

// State
let currentContent = null;
let currentSettings = null;
let translations = {};
let customActivities = [];
let allActivities = [];
let activityPreferences = { disabledActivities: [], activityOrder: [], customActivities: [] };
let carouselIndex = 0;
let selectedActivity = null;
const ACTIVITIES_PER_PAGE = 6;

// Initialize the application
async function init() {
  await loadSettings();
  await loadTranslations(currentSettings.uiLanguage);
  await loadActivityPreferencesData();
  buildActivityList();
  renderCarousel();
  setupEventListeners();
  updateUILanguageButton();
  await loadSavedArticles();
}

// Load settings from storage
async function loadSettings() {
  currentSettings = await getSettings();
  document.getElementById('targetLanguage').value = currentSettings.targetLanguage;
  document.getElementById('instructionLanguage').value = currentSettings.instructionLanguage;
  document.getElementById('difficulty').value = currentSettings.difficulty;
  document.getElementById('apiKeyInput').value = currentSettings.apiKey || '';
  document.getElementById('modelName').value = currentSettings.modelName || 'gemini-2.5-flash';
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

// Load activity preferences from storage
async function loadActivityPreferencesData() {
  activityPreferences = await getActivityPreferences();
  customActivities = activityPreferences.customActivities || [];
}

// Save activity preferences to storage
async function saveActivityPreferencesData() {
  activityPreferences.customActivities = customActivities;
  await saveActivityPreferences(activityPreferences);
  buildActivityList();
  renderCarousel();
  renderActivityManager();
}

// Build combined activity list respecting preferences
function buildActivityList() {
  const builtInActivities = getActivityTypes();

  // Create full list with all activities
  let fullList = [
    ...builtInActivities.map(a => ({ ...a, type: 'builtin' })),
    ...customActivities.map((a, i) => ({ id: `custom_${i}`, name: a.name, type: 'custom', prompt: a.prompt }))
  ];

  // Apply custom order if exists
  if (activityPreferences.activityOrder && activityPreferences.activityOrder.length > 0) {
    const orderedList = [];
    const remainingActivities = [...fullList];

    // Add activities in specified order
    for (const activityId of activityPreferences.activityOrder) {
      const index = remainingActivities.findIndex(a => a.id === activityId);
      if (index !== -1) {
        orderedList.push(remainingActivities[index]);
        remainingActivities.splice(index, 1);
      }
    }

    // Add any new activities not in the order
    orderedList.push(...remainingActivities);
    fullList = orderedList;
  }

  // Filter out disabled activities for the carousel
  allActivities = fullList.filter(a => !activityPreferences.disabledActivities.includes(a.id));
}

// Render activity manager in settings
function renderActivityManager() {
  const container = document.getElementById('activityManagerList');
  const countSpan = document.getElementById('activityCount');

  const builtInActivities = getActivityTypes();
  let fullList = [
    ...builtInActivities.map(a => ({ ...a, type: 'builtin' })),
    ...customActivities.map((a, i) => ({ id: `custom_${i}`, name: a.name, type: 'custom', prompt: a.prompt }))
  ];

  // Apply custom order
  if (activityPreferences.activityOrder && activityPreferences.activityOrder.length > 0) {
    const orderedList = [];
    const remainingActivities = [...fullList];

    for (const activityId of activityPreferences.activityOrder) {
      const index = remainingActivities.findIndex(a => a.id === activityId);
      if (index !== -1) {
        orderedList.push(remainingActivities[index]);
        remainingActivities.splice(index, 1);
      }
    }
    orderedList.push(...remainingActivities);
    fullList = orderedList;
  }

  const enabledCount = fullList.filter(a => !activityPreferences.disabledActivities.includes(a.id)).length;
  countSpan.textContent = `(${enabledCount}/${fullList.length} enabled)`;

  container.innerHTML = '';
  fullList.forEach((activity, index) => {
    const isDisabled = activityPreferences.disabledActivities.includes(activity.id);
    const item = document.createElement('div');
    item.className = `activity-manager-item ${isDisabled ? 'disabled' : ''}`;
    item.dataset.activityId = activity.id;

    item.innerHTML = `
      <div class="activity-toggle ${isDisabled ? '' : 'active'}" data-id="${activity.id}" title="Toggle activity"></div>
      <span class="activity-name" title="${activity.name}">${activity.name}</span>
      <span class="activity-type ${activity.type}">${activity.type === 'custom' ? 'Custom' : 'Built-in'}</span>
      <div class="activity-controls">
        <button class="move-up" title="Move up" ${index === 0 ? 'disabled' : ''}>↑</button>
        <button class="move-down" title="Move down" ${index === fullList.length - 1 ? 'disabled' : ''}>↓</button>
        ${activity.type === 'custom' ? '<button class="delete-btn" title="Delete">×</button>' : ''}
      </div>
    `;

    // Toggle handler
    item.querySelector('.activity-toggle').addEventListener('click', () => toggleActivity(activity.id));

    // Move up handler
    item.querySelector('.move-up').addEventListener('click', () => moveActivity(activity.id, -1));

    // Move down handler
    item.querySelector('.move-down').addEventListener('click', () => moveActivity(activity.id, 1));

    // Delete handler for custom activities
    if (activity.type === 'custom') {
      item.querySelector('.delete-btn').addEventListener('click', () => deleteCustomActivity(activity.id));
    }

    container.appendChild(item);
  });
}

// Toggle activity enabled/disabled
async function toggleActivity(activityId) {
  const index = activityPreferences.disabledActivities.indexOf(activityId);
  if (index === -1) {
    activityPreferences.disabledActivities.push(activityId);
  } else {
    activityPreferences.disabledActivities.splice(index, 1);
  }
  await saveActivityPreferencesData();
}

// Move activity up or down
async function moveActivity(activityId, direction) {
  const builtInActivities = getActivityTypes();
  let fullList = [
    ...builtInActivities.map(a => ({ ...a, type: 'builtin' })),
    ...customActivities.map((a, i) => ({ id: `custom_${i}`, name: a.name, type: 'custom', prompt: a.prompt }))
  ];

  // Build current order
  let currentOrder = activityPreferences.activityOrder.length > 0
    ? [...activityPreferences.activityOrder]
    : fullList.map(a => a.id);

  // Ensure all activities are in the order
  fullList.forEach(a => {
    if (!currentOrder.includes(a.id)) {
      currentOrder.push(a.id);
    }
  });

  // Find and move
  const currentIndex = currentOrder.indexOf(activityId);
  if (currentIndex === -1) return;

  const newIndex = currentIndex + direction;
  if (newIndex < 0 || newIndex >= currentOrder.length) return;

  // Swap
  [currentOrder[currentIndex], currentOrder[newIndex]] = [currentOrder[newIndex], currentOrder[currentIndex]];

  activityPreferences.activityOrder = currentOrder;
  await saveActivityPreferencesData();
}

// Delete custom activity
async function deleteCustomActivity(activityId) {
  const customIndex = parseInt(activityId.replace('custom_', ''), 10);
  if (isNaN(customIndex) || customIndex < 0 || customIndex >= customActivities.length) {
    showToast('Activity not found', 'error');
    return;
  }

  customActivities.splice(customIndex, 1);

  // Update order to remove the deleted activity and reindex custom activities
  activityPreferences.activityOrder = activityPreferences.activityOrder.filter(id => id !== activityId);

  // Reindex remaining custom activities in the order
  activityPreferences.activityOrder = activityPreferences.activityOrder.map(id => {
    if (id.startsWith('custom_')) {
      const idx = parseInt(id.replace('custom_', ''), 10);
      if (idx > customIndex) {
        return `custom_${idx - 1}`;
      }
    }
    return id;
  });

  // Also update disabled list
  activityPreferences.disabledActivities = activityPreferences.disabledActivities.filter(id => id !== activityId);
  activityPreferences.disabledActivities = activityPreferences.disabledActivities.map(id => {
    if (id.startsWith('custom_')) {
      const idx = parseInt(id.replace('custom_', ''), 10);
      if (idx > customIndex) {
        return `custom_${idx - 1}`;
      }
    }
    return id;
  });

  await saveActivityPreferencesData();
  showToast('Activity deleted', 'success');
}

// Reset activities to default order
async function resetActivitiesOrder() {
  activityPreferences.activityOrder = [];
  activityPreferences.disabledActivities = [];
  await saveActivityPreferencesData();
  showToast('Activities reset to default', 'success');
}

// Render carousel
function renderCarousel() {
  const track = document.getElementById('carouselTrack');
  const indicator = document.getElementById('carouselIndicator');

  // Get activities for current page
  const start = carouselIndex * ACTIVITIES_PER_PAGE;
  const pageActivities = allActivities.slice(start, start + ACTIVITIES_PER_PAGE);

  // Render activity buttons
  track.innerHTML = '';
  pageActivities.forEach(activity => {
    const btn = document.createElement('button');
    btn.className = 'activity-btn';
    if (selectedActivity === activity.id) {
      btn.classList.add('selected');
    }
    if (!currentContent) {
      btn.disabled = true;
    }
    btn.textContent = activity.name;
    btn.title = activity.name;
    btn.addEventListener('click', () => handleActivityClick(activity));
    track.appendChild(btn);
  });

  // Fill empty slots if less than 4
  for (let i = pageActivities.length; i < ACTIVITIES_PER_PAGE; i++) {
    const placeholder = document.createElement('div');
    placeholder.className = 'activity-btn';
    placeholder.style.visibility = 'hidden';
    track.appendChild(placeholder);
  }

  // Render indicator dots
  const totalPages = Math.ceil(allActivities.length / ACTIVITIES_PER_PAGE);
  indicator.innerHTML = '';
  for (let i = 0; i < totalPages; i++) {
    const dot = document.createElement('span');
    dot.className = 'carousel-dot';
    if (i === carouselIndex) {
      dot.classList.add('active');
    }
    dot.addEventListener('click', () => {
      carouselIndex = i;
      renderCarousel();
    });
    indicator.appendChild(dot);
  }
}

// Handle activity button click
async function handleActivityClick(activity) {
  if (!currentContent) {
    showToast('Import content first', 'error');
    return;
  }

  if (!currentSettings.apiKey) {
    showToast('Set API key in Settings', 'error');
    openModal('settingsModal');
    return;
  }

  selectedActivity = activity.id;
  renderCarousel();

  // Generate exercise immediately
  addChatMessage('loading', '<div class="spinner-small"></div> Generating ' + activity.name + '...');

  try {
    let exercise;

    if (activity.type === 'custom') {
      exercise = await generateCustomActivity(activity);
    } else {
      exercise = await generateActivity({
        activityType: activity.id,
        content: currentContent.content,
        sourceLanguage: currentContent.sourceLanguage,
        targetLanguage: currentSettings.targetLanguage,
        instructionLanguage: currentSettings.instructionLanguage,
        difficulty: currentSettings.difficulty,
        apiKey: currentSettings.apiKey,
        modelName: currentSettings.modelName
      });
    }

    removeLastChatMessage();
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

  const modelName = currentSettings.modelName || 'gemini-2.5-flash';
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1/models/${modelName}:generateContent?key=${currentSettings.apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 2048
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
  document.getElementById('settingsBtn').addEventListener('click', () => {
    renderActivityManager();
    openModal('settingsModal');
  });
  document.getElementById('closeSettingsBtn').addEventListener('click', () => closeModal('settingsModal'));
  document.getElementById('saveSettingsBtn').addEventListener('click', saveSettingsHandler);

  // Add Custom Activity Modal
  document.getElementById('addCustomActivityBtn').addEventListener('click', () => openModal('addActivityModal'));
  document.getElementById('closeAddActivityBtn').addEventListener('click', () => closeModal('addActivityModal'));
  document.getElementById('saveCustomActivityBtn').addEventListener('click', saveCustomActivityHandler);

  // Reset Activities
  document.getElementById('resetActivitiesBtn').addEventListener('click', resetActivitiesOrder);

  // Content Editor Modal
  document.getElementById('closeEditorBtn').addEventListener('click', () => closeModal('editorModal'));
  document.getElementById('cancelEditBtn').addEventListener('click', () => closeModal('editorModal'));
  document.getElementById('saveEditBtn').addEventListener('click', saveContentEdit);

  // Page Import
  document.getElementById('useCurrentPageBtn').addEventListener('click', extractCurrentPage);
  document.getElementById('useSelectedTextBtn').addEventListener('click', extractSelectedText);

  // Carousel Navigation
  document.getElementById('carouselPrev').addEventListener('click', () => {
    const totalPages = Math.ceil(allActivities.length / ACTIVITIES_PER_PAGE);
    carouselIndex = (carouselIndex - 1 + totalPages) % totalPages;
    renderCarousel();
  });

  document.getElementById('carouselNext').addEventListener('click', () => {
    const totalPages = Math.ceil(allActivities.length / ACTIVITIES_PER_PAGE);
    carouselIndex = (carouselIndex + 1) % totalPages;
    renderCarousel();
  });

  // Saved Articles Foldable
  document.getElementById('savedArticlesToggle').addEventListener('click', toggleSavedArticles);

  // Chat Input
  document.getElementById('chatSendBtn').addEventListener('click', handleChatSend);
  document.getElementById('chatInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      handleChatSend();
    }
  });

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

// Toggle saved articles section
function toggleSavedArticles() {
  const section = document.getElementById('savedArticlesSection');
  const icon = document.getElementById('foldIcon');

  section.classList.toggle('hidden');
  icon.classList.toggle('open');
}

// Handle chat send
async function handleChatSend() {
  const input = document.getElementById('chatInput');
  const message = input.value.trim();

  if (!message) return;

  // Add user message to chat
  addChatMessage('user', message);
  input.value = '';

  // Check if there's content and API key
  if (!currentContent) {
    addChatMessage('system', '<p>Please import content first using "Full Page" or "Selected" buttons.</p>');
    return;
  }

  if (!currentSettings.apiKey) {
    addChatMessage('system', '<p>Please set your Google AI API key in Settings first.</p>');
    return;
  }

  // Process the message with AI
  addChatMessage('loading', '<div class="spinner-small"></div> Thinking...');

  try {
    const response = await processUserMessage(message);
    removeLastChatMessage();
    addChatMessage('system', response);
  } catch (error) {
    removeLastChatMessage();
    addChatMessage('system', `<p style="color: var(--error-color);">Error: ${error.message}</p>`);
  }
}

// Process user message with AI
async function processUserMessage(message) {
  const prompt = `You are a helpful language learning assistant. The user is learning ${currentSettings.targetLanguage} at ${currentSettings.difficulty} level.

They have imported content in ${currentContent.sourceLanguage}. Help them with their question or request related to language learning.

User's message: "${message}"

Provide a helpful, concise response. If they're asking about vocabulary, grammar, or translations, give clear explanations. If they're submitting an answer, provide feedback.

Keep your response brief and focused. Format in simple HTML (use <p>, <strong>, <ul>, <li> tags as needed).`;

  const modelName = currentSettings.modelName || 'gemini-2.5-flash';
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1/models/${modelName}:generateContent?key=${currentSettings.apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1024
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
    throw new Error('No response from AI');
  }

  return generatedContent;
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

    renderCarousel(); // Re-enable activity buttons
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

    renderCarousel(); // Re-enable activity buttons
    showToast('Selected text imported', 'success');
  } catch (error) {
    console.error('Error extracting selected text:', error);
    status.textContent = 'Selection failed';
    showToast(`Error: ${error.message}`, 'error');
  } finally {
    btn.disabled = false;
  }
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
          html += `<label><input type="radio" name="q${Date.now()}_${index}"> ${optionLetter}. ${option}</label>`;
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
      <button class="btn btn-sm btn-secondary" onclick="window.toggleAllAnswers(this)">Show Answers</button>
      <button class="btn btn-sm btn-primary" onclick="window.saveCurrentContent()">Save Article</button>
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
    await loadSavedArticles();
  } catch (error) {
    console.error('Error saving content:', error);
    showToast('Failed to save', 'error');
  }
};

// Save custom activity
async function saveCustomActivityHandler() {
  const name = document.getElementById('customActivityName').value.trim();
  const prompt = document.getElementById('customActivityPrompt').value.trim();

  if (!name || !prompt) {
    showToast('Name and prompt are required', 'error');
    return;
  }

  customActivities.push({ name, prompt });
  await saveActivityPreferencesData();

  document.getElementById('customActivityName').value = '';
  document.getElementById('customActivityPrompt').value = '';
  closeModal('addActivityModal');

  showToast('Custom activity added', 'success');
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

  renderCarousel(); // Re-enable activity buttons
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
  const modelName = document.getElementById('modelName').value;
  await updateSettings({ apiKey, modelName });
  currentSettings.apiKey = apiKey;
  currentSettings.modelName = modelName;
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
