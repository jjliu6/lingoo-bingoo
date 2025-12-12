// Developer tools for testing subscription tiers
// Open browser console and run these commands to test different subscription tiers

// Switch to Free tier
async function switchToFree() {
  await chrome.storage.local.set({
    subscription: {
      tier: 'free',
      status: 'active',
      startDate: null,
      expiryDate: null,
      billingCycle: null
    }
  });
  console.log('✅ Switched to Free tier');
  location.reload();
}

// Switch to Basic tier
async function switchToBasic() {
  await chrome.storage.local.set({
    subscription: {
      tier: 'basic',
      status: 'active',
      startDate: Date.now(),
      expiryDate: Date.now() + (30 * 24 * 60 * 60 * 1000), // 30 days from now
      billingCycle: 'monthly'
    }
  });
  console.log('✅ Switched to Basic tier ($4.99/month)');
  location.reload();
}

// Switch to Pro tier
async function switchToPro() {
  await chrome.storage.local.set({
    subscription: {
      tier: 'pro',
      status: 'active',
      startDate: Date.now(),
      expiryDate: Date.now() + (365 * 24 * 60 * 60 * 1000), // 1 year from now
      billingCycle: 'annual'
    }
  });
  console.log('✅ Switched to Pro tier ($9.99/month)');
  location.reload();
}

// Reset usage (clear daily usage counter)
async function resetUsage() {
  await chrome.storage.local.set({
    usage: {
      date: new Date().toDateString(),
      count: 0
    }
  });
  console.log('✅ Usage reset to 0');
  location.reload();
}

// Set usage to specific count (for testing limits)
async function setUsage(count) {
  await chrome.storage.local.set({
    usage: {
      date: new Date().toDateString(),
      count: count
    }
  });
  console.log(`✅ Usage set to ${count}`);
  location.reload();
}

// View current subscription
async function viewSubscription() {
  const data = await chrome.storage.local.get(['subscription', 'usage']);
  console.log('Current subscription:', data.subscription || 'Free (default)');
  console.log('Current usage:', data.usage || { date: 'today', count: 0 });
}

// Export functions to window for console access
if (typeof window !== 'undefined') {
  window.devTools = {
    switchToFree,
    switchToBasic,
    switchToPro,
    resetUsage,
    setUsage,
    viewSubscription
  };

  console.log(`
🛠️  Developer Tools Loaded
========================

Test subscription tiers:
  devTools.switchToFree()    - Switch to Free tier (1/day)
  devTools.switchToBasic()   - Switch to Basic tier (15/day)
  devTools.switchToPro()     - Switch to Pro tier (50/day)

Manage usage:
  devTools.resetUsage()      - Reset daily usage to 0
  devTools.setUsage(10)      - Set usage to specific count
  devTools.viewSubscription() - View current subscription & usage

Example: Test reaching daily limit on Free tier
  devTools.switchToFree()
  devTools.setUsage(1)       - Next exercise will hit limit
  `);
}
