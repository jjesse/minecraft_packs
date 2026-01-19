# Compass Store - Minecraft Bedrock Edition

A compass-activated store system for Minecraft Bedrock servers that allows players to buy and sell items using emeralds as currency.

## Features

- **Compass Activation**: Right-click a compass to open the store interface
- **Buy System**: Purchase items from a curated store inventory
- **Sell System**: Sell items back to the store for emeralds
- **Quantity Selection**: Buy/sell multiple items at once with slider interface
- **Store Inventory Limits**: Limited stock that depletes and restocks automatically every 30 minutes
- **Admin Panel**: In-game management for admins (restock, view stock, adjust prices)
- **Transaction Logging**: All purchases/sales logged to server console
- **10 Available Items**: Diamonds, iron, gold, food, building materials, and more
- **Smart Validation**: Checks for sufficient funds, inventory space, stock availability
- **Color-Coded Messages**: Success (green) and error (red) messages
- **Auto-Onboarding**: New players receive compass and 10 starter emeralds

## Prerequisites

- **Minecraft Bedrock Edition Server** (Version 1.20.0 or higher)
- **Experimental Features** enabled on the world
- Server access to copy behavior packs

## Installation

### Step 1: Deploy the Behavior Pack

Copy the behavior pack to your Minecraft world's behavior_packs folder:

```bash
# Navigate to your Minecraft world folder
cd /path/to/your/minecraft/worlds/YOUR_WORLD_NAME/

# Create behavior_packs folder if it doesn't exist
mkdir -p behavior_packs

# Copy the compass_store_bp folder
cp -r /path/to/compass_store_bp behavior_packs/
```

**Example for local world:**
```bash
cp -r compass_store_bp /home/jjesse/minecraft/worlds/test/behavior_packs/
```

### Step 2: Enable the Behavior Pack

Create or edit `world_behavior_packs.json` in your world folder:

```bash
cd /path/to/your/minecraft/worlds/YOUR_WORLD_NAME/
```

Create/edit `world_behavior_packs.json` with:

```json
[
  {
    "pack_id": "a7f5c3d8-e2b4-4f6a-9c1d-8e7f6a5b4c3d",
    "version": [1, 0, 0]
  }
]
```

### Step 3: Enable Beta APIs (Experiments)

**CRITICAL**: The scripting API requires Beta APIs to be enabled.

#### Option A: New World (Recommended)
1. Create a new world through Minecraft
2. Before creating, go to **Experiments** section
3. Enable **"Beta APIs"** toggle
4. Create the world
5. Stop the server and deploy the behavior pack (Steps 1-2)
6. Restart the server

#### Option B: Existing World
If your world already exists, you need to enable experiments in the world settings:

1. **If using Minecraft Bedrock Dedicated Server**: 
   - Stop the server
   - Edit `server.properties` and ensure experiments are allowed
   - Start server and use world settings to enable Beta APIs

2. **If using local world**:
   - Load the world in Minecraft
   - Go to Settings → Experiments
   - Enable "Beta APIs"
   - Reload the world

3. **Manual NBT Editing** (Advanced):
   - Use NBT editing tools to modify `level.dat`
   - This is not recommended unless you're familiar with NBT structure

### Step 4: Restart the Server

After deploying the pack and enabling experiments:

```bash
# Restart your Minecraft server
# The method depends on how you run your server
```

## Testing

### 1. Give Yourself Items

Connect to the server and run these commands:

```
/give @s compass
/give @s emerald 64
```

### 2. Test the Store

1. **Hold the compass** in your hand
2. **Right-click (use)** the compass
3. The store menu should appear with "Buy Items" and "Sell Items" buttons

### 3. Test Buying

1. Click **"Buy Items"**
2. Select an item (e.g., Diamond for 10 emeralds)
3. If you have enough emeralds, the transaction completes
4. Check your inventory for the new item
5. Verify emeralds were deducted

### 4. Test Selling

1. Click **"Sell Items"**
2. Select an item you own (e.g., Diamond for 7 emeralds)
3. The item is removed from inventory
4. Emeralds are added to your inventory

### 5. Test Error Handling

**Insufficient Funds:**
```
/clear @s emerald
```
Try to buy an item - you should see an error message.

**Inventory Full:**
Fill your inventory with items and try to buy something.

**Don't Have Item:**
Try to sell an item you don't have in your inventory.

## Advanced Features

### Quantity Selection

Players can now buy or sell multiple items at once:

1. Open the store with your compass
2. Select Buy or Sell
3. Choose an item
4. A slider appears asking "How many do you want to buy/sell?"
5. Select quantity (1-10)
6. Confirm the transaction

**Note:** Maximum purchase quantity is limited by available stock.

### Store Inventory & Stock Limits

Each item has limited stock that depletes as players purchase:

- Stock levels are shown in the buy menu: "Stock: 50"
- When stock runs low, you'll see "Out of Stock" messages
- **Auto-Restock**: Store automatically refills every 30 minutes
- Selling items back to the store increases stock (up to maximum)

**Current Stock Levels:**
- Diamonds: 50 max
- Iron Ingots: 200 max
- Ender Pearls: 20 max
- (See full list in Available Items section)

### Admin Panel

Admins can access special store management features:

**Who is an Admin?**
- Players listed in the ADMINS array (edit `scripts/main.js` line 14)
- Players with the "admin" tag: `/tag @s add admin`

**Admin Panel Features:**
1. Open store with compass
2. Click "Admin Panel" button (only visible to admins)
3. Options available:
   - **Restock Store** - Instantly refill all items to max stock
   - **View Stock Levels** - See current inventory with color-coded percentages (green >50%, yellow >20%, red <20%)

**Admin Script Commands:**

Restock the store manually:
```
/scriptevent store:restock
```

Change item prices:
```
/scriptevent store:setprice <item_name> <new_price>
```
Example: `/scriptevent store:setprice diamond 15`

Add stock to specific items:
```
/scriptevent store:addstock <item_name> <amount>
```
Example: `/scriptevent store:addstock diamond 10`

**Setting Up Admins:**

Edit `compass_store_bp/scripts/main.js` line 14:
```javascript
const ADMINS = ["jjesse", "YourUsername", "AnotherAdmin"];
```

Or use tags in-game:
```
/tag PlayerName add admin
```

### Transaction Logging

All store transactions are logged to the server console for monitoring:

**Log Format:**
```
[Store Log] 2026-01-19T16:45:00.000Z | PlayerName | BUY | Diamond x5 | 50 emeralds
[Store Log] 2026-01-19T16:45:30.000Z | PlayerName | SELL | Iron Ingot x10 | 10 emeralds
```

**What's Logged:**
- All purchases and sales
- Admin price changes
- Admin stock additions
- Manual restocks

**Viewing Logs:**
Check the terminal where `bedrock_server` is running, or view the server log file.

## Store Configuration

Edit `compass_store_bp/scripts/main.js` to customize:

### Currency System

```javascript
// Change currency item (default: emeralds)
const CURRENCY_ITEM = "minecraft:emerald";
```

### Store Inventory

```javascript
// Add, remove, or modify items
const STORE_ITEMS = [
    { id: "minecraft:diamond", name: "Diamond", buyPrice: 10, sellPrice: 7 },
    { id: "minecraft:iron_ingot", name: "Iron Ingot", buyPrice: 2, sellPrice: 1 },
    // Add your own items here
];
```

**Item Properties:**
- `id`: Minecraft item identifier (e.g., "minecraft:diamond")
- `name`: Display name in the store
- `buyPrice`: Cost to purchase (in emeralds)
- `sellPrice`: Amount received when selling (0 = can't sell)
- `quantity`: (optional) Amount given/required per transaction (default: 1)
- `stock`: Current available inventory
- `maxStock`: Maximum inventory capacity

### Adjusting Auto-Restock Interval

Edit line 28 to change how often the store restocks:
```javascript
const RESTOCK_INTERVAL = 36000; // 30 minutes (in ticks, 20 ticks = 1 second)
```

Common intervals:
- 10 minutes: `12000`
- 30 minutes: `36000` (default)
- 1 hour: `72000`
- 2 hours: `144000`

## Available Items

| Item | Buy Price | Sell Price | Quantity |
|------|-----------|------------|----------|
| Diamond | 10 | 7 | 1 |
| Iron Ingot | 2 | 1 | 1 |
| Gold Ingot | 3 | 2 | 1 |
| Bread | 1 | 0 | 1 |
| Cooked Beef | 2 | 1 | 1 |
| Arrow | 5 | 3 | 16 |
| Oak Log | 4 | 2 | 16 |
| Cobblestone | 3 | 1 | 64 |
| Glass | 4 | 2 | 16 |
| Ender Pearl | 15 | 10 | 1 |

## Troubleshooting

### Store doesn't open when using compass

**Check:**
- Beta APIs are enabled in world experiments
- Behavior pack is in the correct `behavior_packs/` folder
- `world_behavior_packs.json` exists with correct pack UUID
- Server logs for script errors

**View server logs:**
```bash
tail -f /path/to/server/logs/latest.log
```

### "Script Error" or crashes

**Common causes:**
- Beta APIs not enabled
- Minecraft version too old (need 1.20.0+)
- Incorrect `@minecraft/server-ui` module version

**Check manifest.json dependencies:**
```json
"dependencies": [
  {
    "module_name": "@minecraft/server",
    "version": "1.8.0"
  },
  {
    "module_name": "@minecraft/server-ui",
    "version": "1.2.0"
  }
]
```

### Behavior pack not loading

1. Verify folder structure:
```
behavior_packs/
└── compass_store_bp/
    ├── manifest.json
    └── scripts/
        └── main.js
```

2. Check `world_behavior_packs.json` has correct UUID:
```bash
grep "pack_id" world_behavior_packs.json
# Should show: "pack_id": "a7f5c3d8-e2b4-4f6a-9c1d-8e7f6a5b4c3d"
```

3. Restart server after any changes

### Transactions not working

- Verify you're using emeralds as currency
- Check inventory has space
- Ensure you have the required items for selling
- Look for error messages in chat

## Server Deployment

### For Production Servers

1. **Test first** in a local/development world
2. **Backup** your world before deploying
3. **Schedule downtime** for server restart
4. Deploy during low-traffic periods
5. **Monitor logs** after deployment
6. Have a **rollback plan** ready

### Multiplayer Considerations

- Multiple players can use the store simultaneously
- Each player's transactions are independent
- Currency is per-player (not shared)
- Store inventory is shared (stock depletes for all players)
- Auto-restock runs server-wide every 30 minutes

### Player Onboarding

**Automatic:** New players receive a compass and 10 starter emeralds on first spawn.

**Manual (if needed):**
```
/give @p compass 1
/give @p emerald 32
```

Consider creating a spawn area with instructions on how to use the store.

## Development

### Project Structure

```
compass_store_bp/
├── manifest.json          # Pack metadata and dependencies
└── scripts/
    └── main.js           # Store logic and UI
```

### Making Changes

1. Edit `scripts/main.js`
2. Save changes
3. Restart server (or use `/reload` if available)
4. Test changes in-game

### Adding New Items

```javascript
// Add to STORE_ITEMS array
{ 
    id: "minecraft:netherite_ingot", 
    name: "Netherite Ingot", 
    buyPrice: 50, 
    sellPrice: 35 
}
```

## Version Information

- **Pack Version**: 1.0.0
- **Minecraft Version**: 1.20.0+
- **@minecraft/server**: 1.8.0
- **@minecraft/server-ui**: 1.2.0

## Additional Documentation

- **[ENHANCEMENTS.md](ENHANCEMENTS.md)** - Detailed Phase 6 features documentation
- **[TODO.md](TODO.md)** - Development progress and completed phases

## Support

For issues, questions, or contributions:
- Repository: https://gitlab.jessefamily.local/jesse-family/minecraft_store.git
- Check server logs for error messages
- Verify all prerequisites are met

## License

This project is for private server use. Modify as needed for your server's requirements.

## Credits

Created for the Jesse Family Minecraft server.
