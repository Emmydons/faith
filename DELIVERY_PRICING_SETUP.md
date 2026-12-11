# Delivery Pricing System Setup

## What Changed
- Removed Terminal Africa API dependency
- Created admin-managed delivery pricing system
- Removed star ratings from shop page (kept on product page only)
- Fixed price display on shop page to prevent discount cutoff

## Setup Steps

### 1. Run Database Migration
Execute the SQL migration to create the `delivery_locations` table:

```bash
# Via Supabase Dashboard:
# - Go to SQL Editor
# - Paste content from: scripts/03-delivery-locations.sql
# - Click "Run"

# OR via psql:
psql -h db.qlkieiqsockqjdzciwik.supabase.co -U postgres -d postgres -f scripts/03-delivery-locations.sql
```

This creates:
- `delivery_locations` table with state-wise delivery pricing
- RLS policies (public can read, admins can modify)
- 46 pre-populated Nigerian states with default prices

### 2. Access Admin Delivery Management
1. Go to `/admin` dashboard
2. Click "Delivery Pricing" in the sidebar
3. You can now:
   - ✏️ Edit prices for any state
   - ➕ Add new locations
   - ✅ Toggle active/inactive states
   - 🗑️ Delete locations

### 3. How It Works

**Checkout Flow:**
1. Customer selects state
2. System fetches price from `/api/delivery/price?state=StateNamel`
3. Price is cached for 15 minutes
4. Fallback default: ₦4000 if state not found

**Admin Management:**
- Admin can set any price per state
- Inactive locations won't appear in checkout
- Changes take effect immediately (cache refreshes in 15 min)

## Removed Features
✌️ Terminal Africa API removed from:
- `app/checkout/page.tsx` (now uses `/api/delivery/price`)
- Still imported but unused: `getTerminalAfricaAllQuotes`, `getShippingFeeWithTerminalAfrica`

## UI Changes
📊 Shop Page (`components/product-card.tsx`):
- ✂️ Removed: Star ratings display
- ✂️ Removed: Review count badge
- 📉 Reduced: Price font size (text-base instead of text-2xl)
- ✨ Result: Better space, no discount cutoff

⭐ Product Page (`app/product/[slug]/page.tsx`):
- ⭐ Kept: Star ratings (top product info)
- ⭐ Kept: Average rating display
- ⭐ Kept: Reviews section

## Fix Applied
🐛 Fixed "update-failed" error:
- Removed `updated_at` field from order update (may not exist in schema)
- Better error logging in `/api/payment/update-order`
- Success page now displays order even if update partially fails

## Environment Variables
No new env vars needed! The system uses existing:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## Testing
1. Go to checkout
2. Select a state (e.g., "Benin", "Lagos", "Akwa Ibom")
3. Shipping fee should update from database
4. Try admin panel: `/admin/delivery`

## Troubleshooting

**Q: Delivery price shows as ₦4000 (default)?**
A: Either:
- State not in database - add it via admin panel
- RLS policy blocked read - check Supabase permissions
- API cache - wait 15 minutes or restart server

**Q: Can't access admin delivery page?**
A: Make sure you're:
- Logged in as admin
- Go to `/admin/delivery` directly or via sidebar

**Q: Old Terminal Africa code still showing?**
A: It's safe to leave. Only the checkout uses `/api/delivery/price` now.
