# Phase 6 Enhancements - Feature Documentation

## New Features

### 1. Item Quantity Selection ✓

Players can now buy/sell multiple items at once using a slider interface.

**How it works:**

- Select an item from Buy/Sell menu
- A slider appears asking "How many do you want to buy/sell?"
- Choose quantity (1-10, limited by stock for buying)
- Transaction processes the selected quantity

**Example:** Buy 5 diamonds at once for 50 emeralds instead of buying 1 at a time.

---

### 2. Store Inventory Limits ✓

Each item now has limited stock that depletes when purchased and restocks automatically.

**Current Stock Levels:**

| Item | Max Stock |
|------|-----------|
| Diamond | 50 |
| Iron Ingot | 200 |
| Gold Ingot | 150 |
| Bread | 300 |
| Cooked Beef | 200 |
| Arrow (x16) | 100 |
| Oak Log (x16) | 150 |
| Cobblestone (x64) | 500 |
| Glass (x16) | 100 |
| Ender Pearl | 20 |

**Restock Schedule:**

- Automatic restock every **30 minutes**
- Admins can manually restock anytime via Admin Panel

**Player Experience:**

- Buy menu shows current stock levels
- "Out of Stock" message if trying to buy more than available
- Selling items to the store increases stock (up to max)

---

### 3. Admin Commands ✓

#### In-Game Admin Panel

Admins see an "Admin Panel" button in the main store menu with options to:

- **Restock Store** - Instantly refill all items to max stock
- **View Stock Levels** - See current inventory with color-coded percentages

#### Script Event Commands

Use `/scriptevent` commands for advanced management:

**Restock Store:**

```
/scriptevent store:restock
```

**Set Item Price:**

```
/scriptevent store:setprice <item_name> <new_price>
```

Example: `/scriptevent store:setprice diamond 15`

**Add Stock:**

```
/scriptevent store:addstock <item_name> <amount>
```

Example: `/scriptevent store:addstock diamond 10`

#### Admin Configuration

Edit [scripts/main.js](../compass_store_bp/scripts/main.js) line 14:

```javascript
const ADMINS = ["jjesse", "YourName"]; // Add admin player names here
```

Or use tags in-game:

```
/tag @p add admin
```

---

### 4. Transaction Logging ✓

All purchases and sales are now logged to the server console for monitoring and auditing.

**Log Format:**

```
[Store Log] 2026-01-19T16:45:00.000Z | PlayerName | BUY | Diamond x5 | 50 emeralds
[Store Log] 2026-01-19T16:45:30.000Z | PlayerName | SELL | Iron Ingot x10 | 10 emeralds
```

**What's Logged:**

- Timestamp (ISO 8601 format)
- Player name
- Action (BUY, SELL, ADMIN_SETPRICE, ADMIN_ADDSTOCK)
- Item name and quantity
- Transaction amount in emeralds

**Admin Actions Logged:**

- Price changes
- Manual stock additions
- Manual restocks

**View Logs:**
Check the server console or dedicated server log file where bedrock_server is running.

---

## Configuration

### Adjusting Stock Levels

Edit `STORE_ITEMS` in [scripts/main.js](../compass_store_bp/scripts/main.js):

```javascript
{ 
    id: "minecraft:diamond", 
    name: "Diamond", 
    buyPrice: 10, 
    sellPrice: 7, 
    stock: 50,      // Current stock
    maxStock: 50    // Maximum capacity
}
```

### Changing Restock Interval

Edit line 28 in [scripts/main.js](../compass_store_bp/scripts/main.js):

```javascript
const RESTOCK_INTERVAL = 36000; // 30 minutes in ticks (20 ticks = 1 second)
```

Common intervals:

- 10 minutes: `12000`
- 30 minutes: `36000` (default)
- 1 hour: `72000`
- 2 hours: `144000`

### Adjusting Max Purchase Quantity

Edit line 287 in [scripts/main.js](../compass_store_bp/scripts/main.js):

```javascript
const maxQty = type === "buy" ? Math.min(10, Math.floor(item.stock / qty)) : 10;
//                                         ^^                                 ^^
//                                    Max buy limit                      Max sell limit
```

---

## Testing the New Features

### Test Quantity Selection

1. Open store with compass
2. Go to Buy Items
3. Select any item
4. Use slider to select quantity (try 5)
5. Confirm purchase
6. Verify you received the correct amount

### Test Stock Limits

1. Check current stock in buy menu
2. Buy large quantities until stock is low
3. Verify "Out of Stock" message appears
4. Wait for auto-restock or use admin panel
5. Confirm stock is refilled

### Test Admin Panel

1. Login as admin player (name in ADMINS list)
2. Open compass store
3. Verify "Admin Panel" button appears
4. Click Admin Panel
5. Test Restock and View Stock features

### Test Script Commands

```
/scriptevent store:restock
/scriptevent store:setprice diamond 20
/scriptevent store:addstock diamond 25
```

### Test Transaction Logs

1. Make several purchases and sales
2. Check server console output
3. Verify all transactions are logged with timestamp

---

## Troubleshooting

### Admin Panel not appearing

- Check player name is in ADMINS array
- Or add tag: `/tag @s add admin`
- Restart server after changing ADMINS list

### Quantity slider not showing

- Ensure you're running Minecraft 1.20.0+
- Check Beta APIs are enabled
- Verify `@minecraft/server-ui` module version 1.2.0 in manifest.json

### Stock not restocking

- Check server console for restock messages
- Verify server has been running for 30+ minutes
- Use admin panel to manually restock

### Script events not working

- Ensure player is admin
- Check command syntax: `/scriptevent store:command arguments`
- Item names are case-insensitive but must match store names

---

## Performance Notes

- Transaction logging adds minimal overhead
- Stock tracking updates in memory (no disk I/O)
- Auto-restock runs once every 30 minutes
- Suitable for servers with 10-50+ concurrent players

---

## Future Enhancement Ideas

- [ ] Per-player purchase limits (daily/weekly)
- [ ] Dynamic pricing based on supply/demand
- [ ] Multiple store locations with different inventories
- [ ] Item categories and search functionality
- [ ] Player-to-player trading system
- [ ] Store discounts/sales events
- [ ] Loyalty program with rewards
