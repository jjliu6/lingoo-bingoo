// Subscription and pricing management for Lingoo Bingoo

// Pricing tiers configuration
export const SUBSCRIPTION_TIERS = {
  FREE: {
    id: 'free',
    name: 'Free',
    nameZh: '免费版',
    price: 0,
    priceAnnual: 0,
    dailyLimit: 1,
    features: {
      canSaveHistory: false,
      canExportHistory: false,
      customActivitiesLimit: 0,
      historyRetentionDays: 0
    },
    displayFeatures: {
      en: [
        '1 exercise per day',
        'All 14 activity types',
        'All difficulty levels (A1-C2)',
        'No history saving'
      ],
      zh: [
        '每天1次练习',
        '全部14种活动类型',
        '全部难度等级 (A1-C2)',
        '无法保存历史'
      ]
    }
  },
  BASIC: {
    id: 'basic',
    name: 'Basic',
    nameZh: '基础版',
    price: 4.99,
    priceAnnual: 49.90,
    dailyLimit: 15,
    features: {
      canSaveHistory: true,
      canExportHistory: true,
      customActivitiesLimit: 3,
      historyRetentionDays: 30
    },
    displayFeatures: {
      en: [
        '15 exercises per day',
        'Save & export history',
        '30-day history retention',
        'Up to 3 custom activities'
      ],
      zh: [
        '每天15次练习',
        '保存和导出历史',
        '30天历史记录',
        '最多3个自定义活动'
      ]
    }
  },
  PRO: {
    id: 'pro',
    name: 'Pro',
    nameZh: '专业版',
    price: 9.99,
    priceAnnual: 99.90,
    dailyLimit: 50,
    features: {
      canSaveHistory: true,
      canExportHistory: true,
      customActivitiesLimit: Infinity,
      historyRetentionDays: Infinity
    },
    displayFeatures: {
      en: [
        '50 exercises per day',
        'Save & export history',
        'Unlimited history retention',
        'Unlimited custom activities',
        'Priority support',
        'Remove branding watermark'
      ],
      zh: [
        '每天50次练习',
        '保存和导出历史',
        '无限历史记录',
        '无限自定义活动',
        '优先客服支持',
        '移除品牌水印'
      ]
    }
  }
};

/**
 * Get current user subscription from storage
 * @returns {Promise<Object>} - User subscription data
 */
export async function getUserSubscription() {
  const { subscription } = await chrome.storage.local.get('subscription');

  // Default to free tier
  if (!subscription) {
    return {
      tier: 'free',
      status: 'active',
      startDate: null,
      expiryDate: null,
      billingCycle: null // 'monthly' or 'annual'
    };
  }

  return subscription;
}

/**
 * Update user subscription
 * @param {Object} subscriptionData - Subscription data to save
 * @returns {Promise<void>}
 */
export async function updateSubscription(subscriptionData) {
  await chrome.storage.local.set({ subscription: subscriptionData });
}

/**
 * Get usage data for today
 * @returns {Promise<Object>} - Usage data with count and date
 */
export async function getTodayUsage() {
  const { usage } = await chrome.storage.local.get('usage');
  const today = new Date().toDateString();

  if (!usage || usage.date !== today) {
    // Reset usage for new day
    return { date: today, count: 0 };
  }

  return usage;
}

/**
 * Increment usage count
 * @returns {Promise<Object>} - Updated usage data
 */
export async function incrementUsage() {
  const usage = await getTodayUsage();
  usage.count += 1;
  await chrome.storage.local.set({ usage });
  return usage;
}

/**
 * Check if user can perform an action
 * @param {string} action - Action to check ('generateExercise', 'saveHistory', 'exportHistory', 'addCustomActivity')
 * @returns {Promise<Object>} - { allowed: boolean, reason: string, remaining: number }
 */
export async function checkPermission(action) {
  const subscription = await getUserSubscription();
  const tier = SUBSCRIPTION_TIERS[subscription.tier.toUpperCase()];

  if (!tier) {
    return { allowed: false, reason: 'Invalid subscription tier' };
  }

  switch (action) {
    case 'generateExercise': {
      const usage = await getTodayUsage();
      const remaining = tier.dailyLimit - usage.count;

      if (usage.count >= tier.dailyLimit) {
        return {
          allowed: false,
          reason: `Daily limit reached (${tier.dailyLimit} exercises)`,
          remaining: 0,
          needsUpgrade: true
        };
      }

      return { allowed: true, remaining };
    }

    case 'saveHistory': {
      if (!tier.features.canSaveHistory) {
        return {
          allowed: false,
          reason: 'History saving not available in Free tier',
          needsUpgrade: true
        };
      }
      return { allowed: true };
    }

    case 'exportHistory': {
      if (!tier.features.canExportHistory) {
        return {
          allowed: false,
          reason: 'History export not available in Free tier',
          needsUpgrade: true
        };
      }
      return { allowed: true };
    }

    case 'addCustomActivity': {
      const { activityPreferences = {} } = await chrome.storage.local.get('activityPreferences');
      const customActivities = activityPreferences.customActivities || [];
      const currentCount = customActivities.length;

      if (currentCount >= tier.features.customActivitiesLimit) {
        return {
          allowed: false,
          reason: `Custom activity limit reached (${tier.features.customActivitiesLimit})`,
          needsUpgrade: true
        };
      }

      return { allowed: true, remaining: tier.features.customActivitiesLimit - currentCount };
    }

    default:
      return { allowed: false, reason: 'Unknown action' };
  }
}

/**
 * Get remaining exercises for today
 * @returns {Promise<number>} - Number of remaining exercises
 */
export async function getRemainingExercises() {
  const subscription = await getUserSubscription();
  const tier = SUBSCRIPTION_TIERS[subscription.tier.toUpperCase()];
  const usage = await getTodayUsage();

  return Math.max(0, tier.dailyLimit - usage.count);
}

/**
 * Get subscription tier details
 * @param {string} tierId - Tier ID ('free', 'basic', 'pro')
 * @returns {Object|null} - Tier configuration
 */
export function getTierDetails(tierId) {
  return SUBSCRIPTION_TIERS[tierId.toUpperCase()] || null;
}

/**
 * Get all tiers for pricing display
 * @returns {Array} - Array of all tiers
 */
export function getAllTiers() {
  return Object.values(SUBSCRIPTION_TIERS);
}

/**
 * Clean up old history based on retention policy
 * @returns {Promise<void>}
 */
export async function cleanupOldHistory() {
  const subscription = await getUserSubscription();
  const tier = SUBSCRIPTION_TIERS[subscription.tier.toUpperCase()];

  if (tier.features.historyRetentionDays === Infinity) {
    return; // No cleanup needed for unlimited retention
  }

  if (tier.features.historyRetentionDays === 0) {
    // Free tier - clear all history
    await chrome.storage.local.set({ savedItems: [] });
    return;
  }

  // Remove items older than retention period
  const { savedItems = [] } = await chrome.storage.local.get('savedItems');
  const cutoffDate = Date.now() - (tier.features.historyRetentionDays * 24 * 60 * 60 * 1000);

  const filteredItems = savedItems.filter(item => item.createdAt >= cutoffDate);

  if (filteredItems.length !== savedItems.length) {
    await chrome.storage.local.set({ savedItems: filteredItems });
  }
}

/**
 * Format price for display
 * @param {number} price - Price value
 * @param {string} lang - Language code ('en' or 'zh')
 * @returns {string} - Formatted price
 */
export function formatPrice(price, lang = 'en') {
  if (price === 0) {
    return lang === 'en' ? 'Free' : '免费';
  }
  return `$${price.toFixed(2)}`;
}

/**
 * Get upgrade message for blocked action
 * @param {string} reason - Reason for blocking
 * @param {string} lang - Language code
 * @returns {string} - User-friendly upgrade message
 */
export function getUpgradeMessage(reason, lang = 'en') {
  const messages = {
    en: {
      dailyLimit: 'You\'ve reached your daily limit! Upgrade to Basic ($4.99/mo) for 15 exercises per day, or Pro ($9.99/mo) for 50 exercises.',
      saveHistory: 'History saving is available in Basic ($4.99/mo) and Pro ($9.99/mo) plans.',
      exportHistory: 'History export is available in Basic ($4.99/mo) and Pro ($9.99/mo) plans.',
      customActivity: 'You\'ve reached your custom activity limit. Upgrade to Pro ($9.99/mo) for unlimited custom activities.'
    },
    zh: {
      dailyLimit: '您已达到每日使用限制！升级到基础版（$4.99/月）可每天使用15次，或专业版（$9.99/月）可每天使用50次。',
      saveHistory: '保存历史功能在基础版（$4.99/月）和专业版（$9.99/月）中可用。',
      exportHistory: '导出历史功能在基础版（$4.99/月）和专业版（$9.99/月）中可用。',
      customActivity: '您已达到自定义活动限制。升级到专业版（$9.99/月）可无限制创建自定义活动。'
    }
  };

  if (reason.includes('Daily limit')) return messages[lang].dailyLimit;
  if (reason.includes('History saving')) return messages[lang].saveHistory;
  if (reason.includes('History export')) return messages[lang].exportHistory;
  if (reason.includes('Custom activity')) return messages[lang].customActivity;

  return reason;
}
