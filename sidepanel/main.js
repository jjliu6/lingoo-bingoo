// Lingoo Bingoo - Carousel-Based UI with Chat Input
import { detectLanguage, getSupportedLanguages } from '../utils/languageDetection.js';
import { saveContent, getSavedItems, deleteSavedItem, getSettings, updateSettings, getActivityPreferences, saveActivityPreferences } from '../storage/storage.js';
import { generateActivity, getActivityTypes } from '../api/llm.js';
import { getUserSubscription, getRemainingExercises, checkPermission, incrementUsage, getUpgradeMessage, getTierDetails } from '../subscription/subscription.js';

// State
let currentContent = null;
let currentSettings = null;
let translations = {};
let customActivities = [];
let allActivities = [];
let activityPreferences = { disabledActivities: [], activityOrder: [], customActivities: [] };
let carouselIndex = 0;
let selectedActivity = null;
let currentExercise = null;
let currentQuestionIndex = 0;
let hintBarVisible = true;
const ACTIVITIES_PER_PAGE = 6;

// Friendly hint messages for different states (English only)
const HINTS = {
  noContent: ["Ready to learn? Click 'Full Page' or select text first! 📖", "Hey there! Grab some content to get started~ 🎯", "Step 1: Import content from any webpage! ✨"],
  hasContent: ["Nice! Now pick an activity and let's roll~ 🎲", "Content loaded! Choose your adventure above 🚀", "Great catch! Time to pick a learning activity 🎮"],
  generating: ["Cooking up something good... 🍳", "AI is thinking hard for you... 🧠", "Generating your exercise... ✨"],
  exerciseReady: ["Click 'Start Exercise' when you're ready! 💪", "Your exercise is ready - let's go! 🏃", "Game time! Hit that start button 🎯"],
  inExercise: ["You got this! Click an option or type below 📝", "Take your time, no rush~ 🌟", "Trust yourself and answer! 💡"],
  exerciseComplete: ["Amazing job! Save or try another activity 🎉", "You did it! What's next? 🌈", "Champion! Ready for more? 🏆"]
};

// Get random hint for current state
function getRandomHint(state) {
  const hints = HINTS[state] || HINTS.noContent;
  return hints[Math.floor(Math.random() * hints.length)];
}

// Update hint bar based on current state
function updateHint(state) {
  if (!hintBarVisible) return;
  const hintText = document.getElementById('hintText');
  if (hintText) {
    hintText.textContent = getRandomHint(state);
  }
}

// Initialize the application
async function init() {
  await loadSettings();
  await loadTranslations(currentSettings.uiLanguage);
  await loadActivityPreferencesData();
  await loadHintBarPreference();
  buildActivityList();
  renderCarousel();
  setupEventListeners();
  updateUILanguageButton();
  applyTranslations();
  updateHint('noContent');
  await loadSavedArticles();
  await updateRemainingDisplay();
  await updateSubscriptionDisplay();
}

// Load hint bar visibility preference
async function loadHintBarPreference() {
  const { hintBarHidden = false } = await chrome.storage.local.get('hintBarHidden');
  hintBarVisible = !hintBarHidden;
  const hintBar = document.getElementById('hintBar');
  const hintRestore = document.getElementById('hintRestore');
  if (hintBar && hintBarHidden) {
    hintBar.classList.add('collapsed');
    if (hintRestore) hintRestore.classList.add('visible');
  }
}

// Toggle hint bar visibility
function toggleHintBar() {
  const hintBar = document.getElementById('hintBar');
  const hintRestore = document.getElementById('hintRestore');
  hintBarVisible = !hintBarVisible;

  if (hintBarVisible) {
    hintBar.classList.remove('collapsed');
    hintRestore.classList.remove('visible');
    // Update hint based on current state
    if (currentExercise) {
      updateHint('inExercise');
    } else if (currentContent) {
      updateHint('hasContent');
    } else {
      updateHint('noContent');
    }
  } else {
    hintBar.classList.add('collapsed');
    hintRestore.classList.add('visible');
  }

  // Save preference
  chrome.storage.local.set({ hintBarHidden: !hintBarVisible });
}

// Restore hint bar
function restoreHintBar() {
  hintBarVisible = true;
  const hintBar = document.getElementById('hintBar');
  const hintRestore = document.getElementById('hintRestore');
  hintBar.classList.remove('collapsed');
  hintRestore.classList.remove('visible');

  // Update hint based on current state
  if (currentExercise) {
    updateHint('inExercise');
  } else if (currentContent) {
    updateHint('hasContent');
  } else {
    updateHint('noContent');
  }

  chrome.storage.local.set({ hintBarHidden: false });
}

// Start fresh - reset everything for a new learning session
function startFresh() {
  // Reset all state
  currentContent = null;
  currentExercise = null;
  currentQuestionIndex = 0;
  selectedActivity = null;
  carouselIndex = 0;

  // Reset UI
  const contentStatus = document.getElementById('contentStatus');
  contentStatus.textContent = 'No content';
  contentStatus.classList.remove('has-content');

  // Clear chat
  const chatMessages = document.getElementById('chatMessages');
  chatMessages.innerHTML = `<div class="chat-welcome">
    <p><strong>Welcome to Lingoo Bingoo!</strong></p>
    <p>1. Import content (Full Page or Selected)</p>
    <p>2. Click an activity to generate exercise</p>
    <p>3. Interact with exercises below</p>
  </div>`;

  // Reset carousel
  renderCarousel();

  // Update hint
  updateHint('noContent');

  showToast('Ready for new session!', 'success');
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
    ...customActivities.map((a, i) => ({ id: `custom_${i}`, name: a.name, type: 'custom', prompt: a.prompt, lightweight: false }))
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
    if (activity.lightweight) {
      btn.classList.add('lightweight');
    }
    if (selectedActivity === activity.id) {
      btn.classList.add('selected');
    }
    if (!currentContent) {
      btn.disabled = true;
    }
    // Add lightning icon for lightweight activities
    btn.innerHTML = activity.lightweight
      ? `<span class="quick-icon">⚡</span>${activity.name}`
      : activity.name;
    btn.title = activity.lightweight
      ? `${activity.name} (Quick read - no quiz)`
      : activity.name;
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

  // Check usage permission
  const permission = await checkPermission('generateExercise');
  if (!permission.allowed) {
    const upgradeMsg = getUpgradeMessage(permission.reason, currentSettings.uiLanguage);
    addChatMessage('system', `
      <div style="padding: 12px; background: var(--error-bg, #fee); border-left: 3px solid var(--error-color);">
        <p><strong>⚠️ ${permission.reason}</strong></p>
        <p style="margin-top: 8px;">${upgradeMsg}</p>
        <button class="btn btn-primary btn-sm" onclick="window.open('https://lingobingo.com/pricing', '_blank')" style="margin-top: 8px;">
          ${currentSettings.uiLanguage === 'en' ? 'View Plans' : '查看套餐'}
        </button>
      </div>
    `);
    showToast(permission.reason, 'error');
    return;
  }

  selectedActivity = activity.id;
  renderCarousel();

  // Show remaining exercises
  const remaining = permission.remaining;
  if (remaining !== undefined && remaining <= 5) {
    showToast(`${remaining} exercises remaining today`, 'info');
  }

  // Generate exercise immediately
  addChatMessage('loading', '<div class="spinner-small"></div> Generating ' + activity.name + '...');
  updateHint('generating');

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

    // Increment usage count after successful generation
    await incrementUsage();

    removeLastChatMessage();
    displayExerciseInChat(exercise);

    // Update remaining count display
    await updateRemainingDisplay();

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

CRITICAL: You MUST respond with ONLY valid JSON. No text before or after. No markdown code blocks.

Guidelines:
- Generate 5-8 exercise items (not too many)
- Target language: ${currentSettings.targetLanguage}
- Instructions in: ${currentSettings.instructionLanguage}
- Difficulty: ${currentSettings.difficulty}
- Base exercises on the source content below

Custom activity requirements:
${customActivity.prompt}

SOURCE CONTENT (${currentContent.sourceLanguage}):
${currentContent.content.substring(0, 2500)}

RESPOND WITH THIS EXACT JSON STRUCTURE ONLY:
{
  "activityType": "custom",
  "activityName": "${customActivity.name}",
  "difficulty": "${currentSettings.difficulty}",
  "instructions": "Clear instructions for the learner",
  "items": [
    {
      "question": "The exercise item or prompt",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answer": "The correct answer",
      "explanation": "Why this is correct"
    }
  ],
  "tips": "General tips for the exercise"
}

Remember: ONLY JSON, nothing else!`;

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
  // Chat buttons event delegation - handle all buttons with data-action attribute
  document.getElementById('chatMessages').addEventListener('click', function(e) {
    const button = e.target.closest('[data-action]');
    if (!button) return;

    const action = button.getAttribute('data-action');
    const answer = button.getAttribute('data-answer');

    switch(action) {
      case 'startExercise':
        window.startExercise();
        break;
      case 'nextQuestion':
        window.nextQuestion();
        break;
      case 'submitAnswer':
        if (answer) window.submitAnswer(answer);
        break;
      case 'saveCurrentContent':
        window.saveCurrentContent();
        break;
      case 'clearChat':
        window.clearChat();
        break;
    }
  });

  // UI Language Toggle
  document.getElementById('uiLanguageToggle').addEventListener('click', toggleUILanguage);

  // Hint Bar Toggle
  document.getElementById('hintToggle').addEventListener('click', toggleHintBar);
  document.getElementById('hintRestore').addEventListener('click', restoreHintBar);

  // Refresh Button - Start Fresh
  document.getElementById('refreshBtn').addEventListener('click', startFresh);

  // Settings Modal
  document.getElementById('settingsBtn').addEventListener('click', () => {
    renderActivityManager();
    updateSubscriptionDisplay();
    openModal('settingsModal');
  });
  document.getElementById('closeSettingsBtn').addEventListener('click', () => closeModal('settingsModal'));
  document.getElementById('saveSettingsBtn').addEventListener('click', saveSettingsHandler);

  // Upgrade button
  document.getElementById('upgradeBtn').addEventListener('click', () => {
    window.open('https://lingobingo.com/pricing', '_blank');
  });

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

// Toggle UI language (disabled - English only for now)
async function toggleUILanguage() {
  // Language toggle disabled - always use English
  showToast('English only mode', 'info');
}

// Apply translations to UI elements
function applyTranslations() {
  // Header
  const appTitle = document.querySelector('.app-title');
  if (appTitle) appTitle.textContent = getTranslation('appName');

  // Import buttons
  const fullPageBtn = document.getElementById('useCurrentPageBtn');
  if (fullPageBtn) fullPageBtn.textContent = getTranslation('pageImport.useCurrentPage');

  const selectedBtn = document.getElementById('useSelectedTextBtn');
  if (selectedBtn) selectedBtn.textContent = getTranslation('pageImport.useSelectedText');

  // Saved articles header
  const savedHeader = document.querySelector('#savedArticlesToggle span:first-child');
  if (savedHeader) savedHeader.textContent = '📚 ' + getTranslation('savedArticles.title');

  // Settings modal
  const settingsTitle = document.querySelector('#settingsModal .modal-title');
  if (settingsTitle) settingsTitle.textContent = getTranslation('settings.title');

  const saveSettingsBtn = document.getElementById('saveSettingsBtn');
  if (saveSettingsBtn) saveSettingsBtn.textContent = getTranslation('settings.saveSettings');

  // Labels in settings
  const apiKeyLabel = document.querySelector('label[for="apiKeyInput"]');
  if (apiKeyLabel) apiKeyLabel.textContent = getTranslation('settings.apiKey');

  const targetLangLabel = document.querySelector('label[for="targetLanguage"]');
  if (targetLangLabel) targetLangLabel.textContent = getTranslation('languageSettings.targetLanguage');

  const instructionLangLabel = document.querySelector('label[for="instructionLanguage"]');
  if (instructionLangLabel) instructionLangLabel.textContent = getTranslation('languageSettings.instructionLanguage');

  const difficultyLabel = document.querySelector('label[for="difficulty"]');
  if (difficultyLabel) difficultyLabel.textContent = getTranslation('languageSettings.difficulty');

  // Chat input placeholder
  const chatInput = document.getElementById('chatInput');
  if (chatInput) {
    chatInput.placeholder = 'Type your answer or message...';
  }

  // Send button
  const chatSendBtn = document.getElementById('chatSendBtn');
  if (chatSendBtn) chatSendBtn.textContent = getTranslation('common.submit');

  // Add custom activity modal
  const addActivityTitle = document.querySelector('#addActivityModal .modal-title');
  if (addActivityTitle) {
    addActivityTitle.textContent = 'Add Custom Activity';
  }

  const saveCustomBtn = document.getElementById('saveCustomActivityBtn');
  if (saveCustomBtn) {
    saveCustomBtn.textContent = 'Save Activity';
  }

  // Activity manager buttons
  const addCustomBtn = document.getElementById('addCustomActivityBtn');
  if (addCustomBtn) {
    addCustomBtn.textContent = '+ Add Custom';
  }

  const resetBtn = document.getElementById('resetActivitiesBtn');
  if (resetBtn) {
    resetBtn.textContent = 'Reset Order';
  }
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

  input.value = '';

  // If there's an active exercise, submit the answer
  if (currentExercise && currentQuestionIndex < currentExercise.items.length) {
    window.submitAnswer(message);
    return;
  }

  // Add user message to chat
  addChatMessage('user', message);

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
    updateHint('hasContent');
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
    updateHint('hasContent');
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

// Display exercise in chat - start interactive session
function displayExerciseInChat(exercise) {
  // Clear previous chat and start fresh exercise session
  const chatMessages = document.getElementById('chatMessages');
  chatMessages.innerHTML = '';

  console.log('Exercise received:', exercise);

  // Validate and normalize exercise data
  if (!exercise || typeof exercise !== 'object') {
    addChatMessage('system', '<p style="color: var(--error-color);">Failed to parse exercise. Please try again.</p>');
    return;
  }

  // Check if this is a lightweight activity (no quiz, just content to read)
  if (exercise.lightweight === true && exercise.content && Array.isArray(exercise.content)) {
    displayLightweightActivity(exercise);
    return;
  }

  // Ensure items is an array
  if (!exercise.items || !Array.isArray(exercise.items)) {
    exercise.items = [];
  }

  // If no items, show error
  if (exercise.items.length === 0) {
    addChatMessage('system', `
      <h3>${exercise.activityName || 'Exercise'}</h3>
      <p style="color: var(--error-color);">No exercise items were generated. This might be due to API limitations.</p>
      <p>Please try again or choose a different activity.</p>
      <button class="btn btn-secondary btn-sm" data-action="clearChat">Try Again</button>
    `);
    return;
  }

  // Store exercise for interactive session
  currentExercise = exercise;
  currentQuestionIndex = 0;

  // Show exercise introduction
  let introHtml = `<h3>${exercise.activityName || 'Exercise'}</h3>`;
  if (exercise.instructions) {
    introHtml += `<p>${exercise.instructions}</p>`;
  }
  if (exercise.tips) {
    introHtml += `<p style="font-size: 11px; color: var(--text-secondary);"><strong>Tips:</strong> ${exercise.tips}</p>`;
  }
  introHtml += `<p style="margin-top: 8px;"><strong>Total questions: ${exercise.items.length}</strong></p>`;
  introHtml += `<button class="btn btn-primary btn-sm" data-action="startExercise">Start Exercise</button>`;

  addChatMessage('system', introHtml);
  updateHint('exerciseReady');
}

// Display lightweight activity (no quiz, just readable content)
function displayLightweightActivity(activity) {
  let html = `<div class="lightweight-activity">
    <h3>${activity.activityName || 'Quick Learn'} ⚡</h3>
    <p style="font-size: 11px; color: var(--text-secondary); margin-bottom: 12px;">Quick read • No quiz needed</p>
    <div class="lightweight-content">`;

  activity.content.forEach((item, index) => {
    html += `
      <div class="lightweight-item">
        <div class="lightweight-title">${item.title || ''}</div>
        ${item.subtitle ? `<div class="lightweight-subtitle">${item.subtitle}</div>` : ''}
        ${item.description ? `<div class="lightweight-description">${item.description}</div>` : ''}
      </div>`;
  });

  html += `</div>
    <div class="lightweight-actions" style="margin-top: 16px;">
      <button class="btn btn-secondary btn-sm" data-action="clearChat">Try Another Activity</button>
      <button class="btn btn-primary btn-sm" data-action="saveCurrentContent">Save Article</button>
    </div>
  </div>`;

  addChatMessage('system', html);
  updateHint('exerciseComplete');
}

// Start the exercise - show first question
window.startExercise = function() {
  if (!currentExercise || !currentExercise.items || currentExercise.items.length === 0) {
    addChatMessage('system', '<p>No questions available.</p>');
    return;
  }
  showCurrentQuestion();
};

// Show current question
function showCurrentQuestion() {
  if (!currentExercise || !currentExercise.items || currentQuestionIndex >= currentExercise.items.length) {
    showExerciseComplete();
    return;
  }

  const item = currentExercise.items[currentQuestionIndex];
  const totalQuestions = currentExercise.items.length;

  console.log('Showing question:', currentQuestionIndex, item);

  // Validate item has content
  if (!item || (!item.question && !item.prompt)) {
    // Skip invalid items
    currentQuestionIndex++;
    showCurrentQuestion();
    return;
  }

  const questionText = item.question || item.prompt || 'Question';

  let html = `<div class="question-header">Question ${currentQuestionIndex + 1} of ${totalQuestions}</div>`;
  html += `<div class="question-text">${questionText}</div>`;

  if (item.options && Array.isArray(item.options) && item.options.length > 0) {
    html += `<div class="question-options">`;
    item.options.forEach((option, optIndex) => {
      const optionLetter = String.fromCharCode(65 + optIndex);
      html += `<button class="option-btn" data-action="submitAnswer" data-answer="${optionLetter}">${optionLetter}. ${option}</button>`;
    });
    html += `</div>`;
    html += `<p style="font-size: 10px; color: var(--text-secondary); margin-top: 6px;">Click an option or type your answer below</p>`;
  } else {
    html += `<p style="font-size: 11px; color: var(--text-secondary); margin-top: 8px;">Type your answer in the chat box below and press Enter</p>`;
  }

  addChatMessage('system', html);
  updateHint('inExercise');
}

// Submit answer for current question
window.submitAnswer = async function(answer) {
  if (!currentExercise || currentQuestionIndex >= currentExercise.items.length) {
    return;
  }

  const item = currentExercise.items[currentQuestionIndex];

  // Show user's answer
  addChatMessage('user', answer);

  // Evaluate the answer
  const isCorrect = evaluateAnswer(answer, item);

  // Show feedback
  let feedbackHtml = '';
  if (isCorrect) {
    feedbackHtml = `<div class="feedback correct">
      <strong>✓ Correct!</strong>
      <p>${item.explanation || 'Well done!'}</p>
    </div>`;
  } else {
    feedbackHtml = `<div class="feedback incorrect">
      <strong>✗ Not quite right</strong>
      <p><strong>Correct answer:</strong> ${item.answer}</p>
      <p>${item.explanation || ''}</p>
    </div>`;
  }

  // Add encouragement
  const encouragements = isCorrect
    ? ['Great job!', 'Excellent!', 'Keep it up!', 'Perfect!', 'You got it!']
    : ['Don\'t worry, keep learning!', 'You\'ll get the next one!', 'Good try!', 'Learning from mistakes!'];
  const encouragement = encouragements[Math.floor(Math.random() * encouragements.length)];
  feedbackHtml += `<p style="margin-top: 6px; font-style: italic;">${encouragement}</p>`;

  addChatMessage('system', feedbackHtml);

  // Move to next question
  currentQuestionIndex++;

  // Show next question button or completion
  if (currentQuestionIndex < currentExercise.items.length) {
    setTimeout(() => {
      addChatMessage('system', `<button class="btn btn-primary btn-sm" data-action="nextQuestion">Next Question →</button>`);
    }, 500);
  } else {
    setTimeout(() => {
      showExerciseComplete();
    }, 1000);
  }
};

// Evaluate user's answer against correct answer
function evaluateAnswer(userAnswer, item) {
  const correctAnswer = (item.answer || '').toLowerCase().trim();
  const userAnswerLower = userAnswer.toLowerCase().trim();

  // Direct match
  if (userAnswerLower === correctAnswer) return true;

  // Check if user selected correct option letter
  if (item.options && item.options.length > 0) {
    // If user typed just a letter (A, B, C, D)
    if (userAnswerLower.length === 1) {
      const optionIndex = userAnswerLower.charCodeAt(0) - 97; // a=0, b=1, etc
      if (optionIndex >= 0 && optionIndex < item.options.length) {
        const selectedOption = item.options[optionIndex].toLowerCase().trim();
        if (correctAnswer.includes(selectedOption) || selectedOption.includes(correctAnswer)) {
          return true;
        }
      }
    }
    // Check if the correct answer is one of the options
    for (let i = 0; i < item.options.length; i++) {
      if (item.options[i].toLowerCase().trim() === correctAnswer ||
          correctAnswer.includes(item.options[i].toLowerCase().trim())) {
        const correctLetter = String.fromCharCode(97 + i); // a, b, c, d
        if (userAnswerLower === correctLetter || userAnswerLower.startsWith(correctLetter + '.')) {
          return true;
        }
      }
    }
  }

  // Partial match (for open-ended questions)
  if (correctAnswer.includes(userAnswerLower) || userAnswerLower.includes(correctAnswer)) {
    return true;
  }

  return false;
}

// Show next question
window.nextQuestion = function() {
  showCurrentQuestion();
};

// Show exercise completion summary
function showExerciseComplete() {
  let html = `<div class="exercise-complete">
    <h3>🎉 Exercise Complete!</h3>
    <p>You've finished all ${currentExercise.items.length} questions.</p>
    <p style="margin-top: 8px;">Great work on your ${currentSettings.targetLanguage} practice!</p>
    <div class="complete-actions">
      <button class="btn btn-primary btn-sm" data-action="saveCurrentContent">Save Article</button>
      <button class="btn btn-secondary btn-sm" data-action="clearChat">New Activity</button>
    </div>
  </div>`;

  addChatMessage('system', html);
  updateHint('exerciseComplete');

  // Reset exercise state
  currentExercise = null;
  currentQuestionIndex = 0;
}

// Clear chat for new activity
window.clearChat = function() {
  const chatMessages = document.getElementById('chatMessages');
  chatMessages.innerHTML = `<div class="chat-welcome">
    <p>Select an activity above to start learning!</p>
  </div>`;
  currentExercise = null;
  currentQuestionIndex = 0;
  selectedActivity = null;
  renderCarousel();
  updateHint(currentContent ? 'hasContent' : 'noContent');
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

    // Check if it's a permission error
    if (error.message.includes('not available') || error.message.includes('Free tier')) {
      const upgradeMsg = getUpgradeMessage(error.message, currentSettings.uiLanguage);
      addChatMessage('system', `
        <div style="padding: 12px; background: var(--error-bg, #fee); border-left: 3px solid var(--error-color);">
          <p><strong>⚠️ ${error.message}</strong></p>
          <p style="margin-top: 8px;">${upgradeMsg}</p>
          <button class="btn btn-primary btn-sm" onclick="window.open('https://lingobingo.com/pricing', '_blank')" style="margin-top: 8px;">
            ${currentSettings.uiLanguage === 'en' ? 'View Plans' : '查看套餐'}
          </button>
        </div>
      `);
    }

    showToast(error.message || 'Failed to save', 'error');
  }
};

// Update remaining exercises display
async function updateRemainingDisplay() {
  const remaining = await getRemainingExercises();
  const subscription = await getUserSubscription();
  const tier = getTierDetails(subscription.tier);

  // Update status bar if exists
  const statusElement = document.getElementById('usageStatus');
  if (statusElement && tier) {
    statusElement.textContent = currentSettings.uiLanguage === 'en'
      ? `${remaining}/${tier.dailyLimit} today`
      : `今日 ${remaining}/${tier.dailyLimit}`;
  }
}

// Update subscription display in settings
async function updateSubscriptionDisplay() {
  const subscription = await getUserSubscription();
  const tier = getTierDetails(subscription.tier);
  const remaining = await getRemainingExercises();
  const lang = currentSettings.uiLanguage;

  if (!tier) return;

  // Update tier badge
  const tierBadge = document.getElementById('tierBadge');
  if (tierBadge) {
    tierBadge.textContent = lang === 'en' ? tier.name : tier.nameZh;
    tierBadge.className = `tier-badge tier-${tier.id}`;
  }

  // Update usage
  const tierUsage = document.getElementById('tierUsage');
  if (tierUsage) {
    tierUsage.textContent = lang === 'en'
      ? `${remaining}/${tier.dailyLimit} exercises today`
      : `今日 ${remaining}/${tier.dailyLimit} 次练习`;
  }

  // Update features list
  const featuresContainer = document.getElementById('subscriptionFeatures');
  if (featuresContainer) {
    const features = tier.displayFeatures[lang] || tier.displayFeatures.en;
    featuresContainer.innerHTML = features.map(f =>
      `<div class="feature-item">✓ ${f}</div>`
    ).join('');
  }

  // Update upgrade button
  const upgradeBtn = document.getElementById('upgradeBtn');
  if (upgradeBtn) {
    if (tier.id === 'pro') {
      upgradeBtn.style.display = 'none';
    } else {
      upgradeBtn.style.display = 'block';
      upgradeBtn.textContent = lang === 'en'
        ? (tier.id === 'free' ? 'Upgrade to Basic or Pro' : 'Upgrade to Pro')
        : (tier.id === 'free' ? '升级至基础版或专业版' : '升级至专业版');
    }
  }
}

// Save custom activity
async function saveCustomActivityHandler() {
  const name = document.getElementById('customActivityName').value.trim();
  const prompt = document.getElementById('customActivityPrompt').value.trim();

  if (!name || !prompt) {
    showToast('Name and prompt are required', 'error');
    return;
  }

  // Check permission to add custom activity
  const permission = await checkPermission('addCustomActivity');
  if (!permission.allowed) {
    const upgradeMsg = getUpgradeMessage(permission.reason, currentSettings.uiLanguage);
    showToast(permission.reason, 'error');

    // Show upgrade modal/message
    if (confirm(upgradeMsg + '\n\n' + (currentSettings.uiLanguage === 'en' ? 'Go to pricing page?' : '前往定价页面？'))) {
      window.open('https://lingobingo.com/pricing', '_blank');
    }
    return;
  }

  customActivities.push({ name, prompt });
  await saveActivityPreferencesData();

  document.getElementById('customActivityName').value = '';
  document.getElementById('customActivityPrompt').value = '';
  closeModal('addActivityModal');

  const remaining = permission.remaining !== undefined ? permission.remaining : '∞';
  showToast(
    currentSettings.uiLanguage === 'en'
      ? `Custom activity added (${remaining} slots remaining)`
      : `已添加自定义活动（剩余 ${remaining} 个位置）`,
    'success'
  );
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
