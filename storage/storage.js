// Storage management module for Lingoo Bingoo
import { checkPermission } from '../subscription/subscription.js';

/**
 * Generate a UUID for saved items
 * @returns {string} - UUID string
 */
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

/**
 * Save extracted content to storage
 * @param {Object} content - The content object to save
 * @returns {Promise<Object>} - The saved item with ID and timestamp
 * @throws {Error} - If user doesn't have permission to save
 */
export async function saveContent(content) {
  // Check if user has permission to save history
  const permission = await checkPermission('saveHistory');
  if (!permission.allowed) {
    throw new Error(permission.reason);
  }

  const savedItem = {
    id: generateUUID(),
    title: content.title || 'Untitled',
    url: content.url || '',
    sourceLanguage: content.sourceLanguage || 'unknown',
    content: content.content || '',
    createdAt: Date.now()
  };

  const { savedItems = [] } = await chrome.storage.local.get('savedItems');
  savedItems.unshift(savedItem); // Add to beginning

  // Keep only last 100 items
  if (savedItems.length > 100) {
    savedItems.pop();
  }

  await chrome.storage.local.set({ savedItems });
  return savedItem;
}

/**
 * Get all saved content items
 * @returns {Promise<Array>} - Array of saved items
 */
export async function getSavedItems() {
  const { savedItems = [] } = await chrome.storage.local.get('savedItems');
  return savedItems;
}

/**
 * Delete a saved item by ID
 * @param {string} id - The item ID to delete
 * @returns {Promise<void>}
 */
export async function deleteSavedItem(id) {
  const { savedItems = [] } = await chrome.storage.local.get('savedItems');
  const filtered = savedItems.filter(item => item.id !== id);
  await chrome.storage.local.set({ savedItems: filtered });
}

/**
 * Get a saved item by ID
 * @param {string} id - The item ID
 * @returns {Promise<Object|null>} - The saved item or null
 */
export async function getSavedItemById(id) {
  const { savedItems = [] } = await chrome.storage.local.get('savedItems');
  return savedItems.find(item => item.id === id) || null;
}

/**
 * Update settings
 * @param {Object} settings - Settings object to merge
 * @returns {Promise<void>}
 */
export async function updateSettings(settings) {
  const currentSettings = await getSettings();
  const newSettings = { ...currentSettings, ...settings };
  await chrome.storage.local.set({ settings: newSettings });
}

/**
 * Get all settings
 * @returns {Promise<Object>} - Settings object
 */
export async function getSettings() {
  const { settings = {} } = await chrome.storage.local.get('settings');
  return {
    uiLanguage: settings.uiLanguage || 'en',
    targetLanguage: settings.targetLanguage || 'en',
    instructionLanguage: settings.instructionLanguage || 'en',
    difficulty: settings.difficulty || 'B1',
    apiKey: settings.apiKey || '',
    modelName: settings.modelName || 'gemini-2.5-flash',
    ...settings
  };
}

/**
 * Get activity preferences (enabled/disabled and order)
 * @returns {Promise<Object>} - Activity preferences
 */
export async function getActivityPreferences() {
  const { activityPreferences = {} } = await chrome.storage.local.get('activityPreferences');
  return {
    disabledActivities: activityPreferences.disabledActivities || [],
    activityOrder: activityPreferences.activityOrder || [],
    customActivities: activityPreferences.customActivities || []
  };
}

/**
 * Save activity preferences
 * @param {Object} preferences - Activity preferences object
 * @returns {Promise<void>}
 */
export async function saveActivityPreferences(preferences) {
  await chrome.storage.local.set({ activityPreferences: preferences });
}

/**
 * Clear all saved content (not settings)
 * @returns {Promise<void>}
 */
export async function clearSavedItems() {
  await chrome.storage.local.set({ savedItems: [] });
}

/**
 * Export all data
 * @returns {Promise<Object>} - All stored data
 */
export async function exportData() {
  const data = await chrome.storage.local.get(null);
  return data;
}

/**
 * Import data (merge with existing)
 * @param {Object} data - Data to import
 * @returns {Promise<void>}
 */
export async function importData(data) {
  await chrome.storage.local.set(data);
}
