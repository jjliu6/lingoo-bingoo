# Lingoo Bingoo - Subscription & Pricing

## 付费层级 Pricing Tiers

### 🆓 Free Tier  免费版

**Price:** $0

**Features:**
- 1 exercise per day
- All 14 activity types
- All difficulty levels (A1-C2)
- No history saving
- No custom activities

**限制：**
- 每天1次练习
- 全部14种活动类型
- 全部难度等级 (A1-C2)
- 无法保存历史
- 无法创建自定义活动

---

### 💼 Basic Tier  基础版

**Price:** $4.99/month or $49.90/year (2 months free)

**Features:**
- **15 exercises per day**
- All 14 activity types
- All difficulty levels
- **Save & export history** (30-day retention)
- **Up to 3 custom activities**

**功能：**
- **每天15次练习**
- 全部14种活动类型
- 全部难度等级
- **保存和导出历史**（30天记录）
- **最多3个自定义活动**

**Cost Analysis:**
- API cost: ~$0.68/month (at max usage)
- Stripe fees: ~$0.44/month
- Server: ~$0.15/month
- **Total cost: ~$1.27/month**
- **Profit margin: ~74%**

---

### ⭐ Pro Tier  专业版

**Price:** $9.99/month or $99.90/year (2 months free)

**Features:**
- **50 exercises per day**
- All 14 activity types
- All difficulty levels
- **Save & export history** (unlimited retention)
- **Unlimited custom activities**
- Priority support
- Remove branding watermark

**功能：**
- **每天50次练习**
- 全部14种活动类型
- 全部难度等级
- **保存和导出历史**（无限期保留）
- **无限制自定义活动**
- 优先客服支持
- 移除品牌水印

**Cost Analysis:**
- API cost: ~$3.00/month (at max usage, 1500 exercises)
- Stripe fees: ~$0.59/month
- Server: ~$0.30/month
- **Total cost: ~$3.89/month**
- **Profit margin: ~61%**

---

## Implementation Details

### File Structure

```
lingo-bingo/
├── subscription/
│   └── subscription.js          # Subscription management & permissions
├── storage/
│   └── storage.js               # Modified with permission checks
├── sidepanel/
│   ├── main.js                  # Updated with subscription logic
│   ├── index.html               # Added subscription UI
│   └── styles.css               # Subscription styles
└── dev-tools.js                 # Developer testing utilities
```

### Key Functions

**subscription.js:**
- `getUserSubscription()` - Get user's current tier
- `checkPermission(action)` - Check if user can perform action
- `incrementUsage()` - Track daily usage
- `getRemainingExercises()` - Get remaining exercises for today
- `getTierDetails(tierId)` - Get tier configuration
- `cleanupOldHistory()` - Remove old history based on retention policy

### Permission Types

1. **generateExercise** - Generate learning activities
   - Free: 1/day
   - Basic: 15/day
   - Pro: 50/day

2. **saveHistory** - Save articles to history
   - Free: ❌ Not allowed
   - Basic: ✅ 30-day retention
   - Pro: ✅ Unlimited retention

3. **exportHistory** - Export history data
   - Free: ❌ Not allowed
   - Basic: ✅ Allowed
   - Pro: ✅ Allowed

4. **addCustomActivity** - Create custom learning activities
   - Free: ❌ 0 allowed
   - Basic: ✅ Up to 3
   - Pro: ✅ Unlimited

---

## Testing

### Developer Tools

Load `dev-tools.js` in the browser console to test different subscription tiers:

```javascript
// Switch tiers
devTools.switchToFree()    // Test free tier (1/day limit)
devTools.switchToBasic()   // Test basic tier (15/day)
devTools.switchToPro()     // Test pro tier (50/day)

// Manage usage
devTools.resetUsage()      // Reset daily count to 0
devTools.setUsage(10)      // Set usage to specific count
devTools.viewSubscription() // View current subscription

// Test hitting daily limit
devTools.switchToFree()
devTools.setUsage(1)       // Next exercise will trigger upgrade prompt
```

### Manual Testing Checklist

#### Free Tier
- [ ] Can use 1 exercise per day
- [ ] Second exercise shows upgrade prompt
- [ ] Cannot save articles (shows upgrade prompt)
- [ ] Cannot create custom activities (shows upgrade prompt)
- [ ] Usage resets at midnight

#### Basic Tier
- [ ] Can use 15 exercises per day
- [ ] 16th exercise shows upgrade prompt
- [ ] Can save articles
- [ ] Can create up to 3 custom activities
- [ ] 4th custom activity shows upgrade prompt
- [ ] History shows 30-day retention

#### Pro Tier
- [ ] Can use 50 exercises per day
- [ ] Can save unlimited articles
- [ ] Can create unlimited custom activities
- [ ] Upgrade button hidden in settings
- [ ] Usage badge shows Pro status

---

## User Flow

### First-Time User
1. Opens extension → Defaults to **Free tier**
2. Tries 1 exercise → Works
3. Tries 2nd exercise → Sees upgrade prompt
4. Clicks "View Plans" → Opens pricing page

### Upgrading User
1. User subscribes on website
2. Backend updates subscription in Chrome storage
3. Extension reads new tier on next load
4. User sees increased limits immediately

### Premium User Experience
1. No upgrade prompts
2. Full feature access
3. Badge shows "Pro" status
4. Usage counter displays generous limits

---

## Backend Integration (Future)

When ready to implement payment processing:

### Required Backend Endpoints

```
POST   /api/subscribe        - Create subscription (Stripe)
POST   /api/cancel           - Cancel subscription
GET    /api/subscription     - Get current subscription
POST   /api/webhook          - Stripe webhook handler
```

### Authentication Flow

1. User signs in (Google OAuth recommended)
2. Extension stores auth token
3. All API calls include token
4. Backend verifies token and returns subscription tier
5. Extension caches tier locally

### Stripe Integration

```javascript
// Example backend webhook handler
stripe.webhooks.construct(request.body, signature);

switch (event.type) {
  case 'customer.subscription.created':
    updateUserSubscription(userId, 'basic');
    break;
  case 'customer.subscription.deleted':
    updateUserSubscription(userId, 'free');
    break;
}
```

---

## Migration Path

### Phase 1: Local Testing (Current)
- ✅ Subscription tiers defined
- ✅ Permission system implemented
- ✅ UI components created
- ✅ Dev tools for testing

### Phase 2: Backend Setup
- [ ] Create payment processing backend
- [ ] Integrate Stripe
- [ ] Implement user authentication
- [ ] Add webhook handlers

### Phase 3: Production Launch
- [ ] Remove API key input (use backend instead)
- [ ] Add user login flow
- [ ] Implement subscription sync
- [ ] Launch pricing page
- [ ] Marketing & launch

---

## Pricing Rationale

### Why $4.99 and $9.99?

1. **Market positioning:** Lower than competitors
   - Duolingo Plus: $12.99/month
   - Grammarly: $12/month
   - ChatGPT Plus: $20/month

2. **Cost coverage:** Healthy profit margins
   - Basic: 74% margin
   - Pro: 61% margin

3. **Psychological pricing:** $4.99 feels much cheaper than $5.00

4. **Value proposition:**
   - Basic: Less than a coffee per month
   - Pro: Less than two coffees per month

### Annual Discount

- **17% off** (2 months free)
- Improves cash flow
- Reduces churn
- Industry standard

---

## Next Steps

1. ✅ Implement subscription system
2. ✅ Add UI components
3. ✅ Test all tiers
4. 🔄 Build backend API
5. 🔄 Integrate Stripe
6. 🔄 Launch pricing page
7. 🔄 Submit to Chrome Web Store

---

## Questions?

For implementation questions, check:
- `subscription/subscription.js` - Core logic
- `dev-tools.js` - Testing utilities
- `SUBSCRIPTION.md` - This document
