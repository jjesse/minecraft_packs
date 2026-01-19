# Compass Store System - Technical Overview

## How It Works

This system creates an interactive store that players can access by using a compass item in Minecraft Bedrock Edition. The implementation uses the Minecraft Bedrock Scripting API through VS Code and the Blockception extension.

## Architecture

### 1. **Behavior Pack Structure**

The solution requires a Minecraft Bedrock behavior pack with the following components:

- `manifest.json` - Defines the pack metadata and script module dependencies
- `scripts/main.js` or `scripts/main.ts` - Main script file containing the store logic
- Pack folder structure follows Bedrock standards

### 2. **Event-Driven Activation**

```typescript
// Listen for compass use
world.afterEvents.itemUse.subscribe((event) => {
  if (event.itemStack.typeId === 'minecraft:compass') {
    openStore(event.source);
  }
});
```

When a player right-clicks/uses a compass, the event triggers the store UI.

### 3. **Interactive UI System**

The store uses Minecraft's **ActionFormData** API to create a form-based interface:

- **Main Menu**: Choose between "Buy Items" and "Sell Items"
- **Buy Menu**: List of items with prices that players can purchase
- **Sell Menu**: List of items players can sell for currency

### 4. **Inventory & Currency Management**

**Currency Options:**

- **Emeralds/Diamonds** - Use actual Minecraft items as currency
- **Scoreboard** - Create a virtual currency system (e.g., "coins" objective)

**Transaction Flow:**

1. Check if player has sufficient funds (inventory or scoreboard)
2. Verify inventory space for purchases
3. Execute the transaction:
   - **Buy**: Deduct currency, add item to inventory
   - **Sell**: Remove item from inventory, add currency
4. Display confirmation message

### 5. **Data Persistence**

Store configuration (prices, available items) can be:

- Hard-coded in the script for simplicity
- Stored in dynamic properties for runtime modification
- Configured via JSON files (advanced)

## Technical Flow Diagram

```
Player Uses Compass
       ↓
Event Handler Triggered
       ↓
Display Main Menu (ActionFormData)
       ↓
   [Buy Items] or [Sell Items]
       ↓
Display Item List with Prices
       ↓
Player Selects Item
       ↓
Validate Transaction (funds/inventory)
       ↓
Execute Transaction
       ↓
Send Confirmation Message
```

## Key Components

### Script Module

- **@minecraft/server** - Core API for events, players, inventory, UI
- Requires experimental gameplay features enabled on the server

### Event Handling

- `itemUse` event for compass detection
- `subscribe()` pattern for event listeners

### UI Forms

- `ActionFormData` - Button-based selection menus
- `ModalFormData` - (Optional) for quantity input in advanced versions

### Inventory API

- `player.getComponent('inventory')` - Access player inventory
- `container.addItem()` / `container.removeItem()` - Item transactions

### Scoreboard API (if using virtual currency)

- `world.scoreboard.addObjective()` - Create currency objective
- `scoreboard.getScore()` / `scoreboard.setScore()` - Read/write currency values

## Example Transaction Logic

```typescript
function buyItem(player, itemType, cost) {
  const inventory = player.getComponent('inventory').container;
  
  // Check if player has enough emeralds
  const emeraldCount = countItems(inventory, 'minecraft:emerald');
  
  if (emeraldCount >= cost) {
    // Remove emeralds
    removeItems(inventory, 'minecraft:emerald', cost);
    
    // Add purchased item
    inventory.addItem(new ItemStack(itemType, 1));
    
    player.sendMessage(`§aPurchased ${itemType} for ${cost} emeralds!`);
  } else {
    player.sendMessage(`§cNot enough emeralds! Need ${cost}, have ${emeraldCount}`);
  }
}
```

## Deployment

1. Package the behavior pack folder
2. Copy to server's `behavior_packs/` directory
3. Enable in `world_behavior_packs.json`
4. Restart server or reload world
5. Enable "Beta APIs" experimental toggle

## Multiplayer Considerations

- Multiple players can use the store simultaneously
- Each transaction is isolated to the player's inventory
- No shared store inventory (unless implemented separately)
- Server-side validation prevents exploits

## Future Enhancements

- Stock limits for store items
- Dynamic pricing based on supply/demand
- Shop owner/admin configuration interface
- Multiple stores with different inventories
- Trade history logging
