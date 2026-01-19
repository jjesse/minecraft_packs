import { world, ItemStack } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";

// ===========================
// CONFIGURATION
// ===========================

// Currency: Using emeralds as the store currency
const CURRENCY_ITEM = "minecraft:emerald";

// Store inventory with items and their buy prices
const STORE_ITEMS = [
    { id: "minecraft:diamond", name: "Diamond", buyPrice: 10, sellPrice: 7 },
    { id: "minecraft:iron_ingot", name: "Iron Ingot", buyPrice: 2, sellPrice: 1 },
    { id: "minecraft:gold_ingot", name: "Gold Ingot", buyPrice: 3, sellPrice: 2 },
    { id: "minecraft:bread", name: "Bread", buyPrice: 1, sellPrice: 0 },
    { id: "minecraft:cooked_beef", name: "Cooked Beef", buyPrice: 2, sellPrice: 1 },
    { id: "minecraft:arrow", name: "Arrow (x16)", buyPrice: 5, sellPrice: 3, quantity: 16 },
    { id: "minecraft:oak_log", name: "Oak Log (x16)", buyPrice: 4, sellPrice: 2, quantity: 16 },
    { id: "minecraft:cobblestone", name: "Cobblestone (x64)", buyPrice: 3, sellPrice: 1, quantity: 64 },
    { id: "minecraft:glass", name: "Glass (x16)", buyPrice: 4, sellPrice: 2, quantity: 16 },
    { id: "minecraft:ender_pearl", name: "Ender Pearl", buyPrice: 15, sellPrice: 10 }
];

// ===========================
// HELPER FUNCTIONS
// ===========================

/**
 * Count how many of a specific item a player has
 */
function countItems(player, itemId) {
    const inventory = player.getComponent("inventory").container;
    let count = 0;
    
    for (let i = 0; i < inventory.size; i++) {
        const item = inventory.getItem(i);
        if (item && item.typeId === itemId) {
            count += item.amount;
        }
    }
    
    return count;
}

/**
 * Add items to player inventory
 */
function addItems(player, itemId, amount) {
    const inventory = player.getComponent("inventory").container;
    const itemStack = new ItemStack(itemId, amount);
    
    try {
        inventory.addItem(itemStack);
        return true;
    } catch (e) {
        return false; // Inventory full
    }
}

/**
 * Remove items from player inventory
 */
function removeItems(player, itemId, amount) {
    const inventory = player.getComponent("inventory").container;
    let remaining = amount;
    
    for (let i = 0; i < inventory.size && remaining > 0; i++) {
        const item = inventory.getItem(i);
        if (item && item.typeId === itemId) {
            if (item.amount <= remaining) {
                remaining -= item.amount;
                inventory.setItem(i, undefined);
            } else {
                item.amount -= remaining;
                inventory.setItem(i, item);
                remaining = 0;
            }
        }
    }
    
    return remaining === 0;
}

/**
 * Check if player has enough currency
 */
function hasCurrency(player, amount) {
    return countItems(player, CURRENCY_ITEM) >= amount;
}

/**
 * Add currency to player
 */
function addCurrency(player, amount) {
    return addItems(player, CURRENCY_ITEM, amount);
}

/**
 * Deduct currency from player
 */
function deductCurrency(player, amount) {
    return removeItems(player, CURRENCY_ITEM, amount);
}

// ===========================
// STORE UI FUNCTIONS
// ===========================

/**
 * Display main store menu
 */
function showMainStoreMenu(player) {
    const form = new ActionFormData()
        .title("§6§lCompass Store")
        .body("Welcome to the store! What would you like to do?")
        .button("§a§lBuy Items\n§rPurchase items with emeralds", "textures/items/emerald")
        .button("§e§lSell Items\n§rSell items for emeralds", "textures/items/gold_ingot");
    
    form.show(player).then(response => {
        if (response.canceled) return;
        
        if (response.selection === 0) {
            showBuyMenu(player);
        } else if (response.selection === 1) {
            showSellMenu(player);
        }
    });
}

/**
 * Display buy menu
 */
function showBuyMenu(player) {
    const currency = countItems(player, CURRENCY_ITEM);
    
    const form = new ActionFormData()
        .title("§a§lBuy Items")
        .body(`§eYour Emeralds: §a${currency}\n§7Select an item to purchase:`);
    
    // Add each item as a button
    STORE_ITEMS.forEach(item => {
        const qty = item.quantity || 1;
        const qtyText = qty > 1 ? ` x${qty}` : "";
        form.button(
            `§r${item.name}${qtyText}\n§aPrice: ${item.buyPrice} emeralds`,
            `textures/items/${item.id.replace("minecraft:", "")}`
        );
    });
    
    form.button("§c§lBack to Main Menu");
    
    form.show(player).then(response => {
        if (response.canceled) return;
        
        // Check if "Back" button was pressed
        if (response.selection === STORE_ITEMS.length) {
            showMainStoreMenu(player);
            return;
        }
        
        // Process purchase
        const selectedItem = STORE_ITEMS[response.selection];
        handleBuyTransaction(player, selectedItem);
    });
}

/**
 * Display sell menu
 */
function showSellMenu(player) {
    const currency = countItems(player, CURRENCY_ITEM);
    
    const form = new ActionFormData()
        .title("§e§lSell Items")
        .body(`§eYour Emeralds: §a${currency}\n§7Select an item to sell:`);
    
    // Add each item as a button
    STORE_ITEMS.forEach(item => {
        if (item.sellPrice > 0) {
            const playerHas = countItems(player, item.id);
            const qty = item.quantity || 1;
            const qtyText = qty > 1 ? ` x${qty}` : "";
            form.button(
                `§r${item.name}${qtyText}\n§eYou have: ${playerHas} | §aValue: ${item.sellPrice} emeralds`
            );
        }
    });
    
    form.button("§c§lBack to Main Menu");
    
    form.show(player).then(response => {
        if (response.canceled) return;
        
        // Check if "Back" button was pressed
        if (response.selection === STORE_ITEMS.filter(i => i.sellPrice > 0).length) {
            showMainStoreMenu(player);
            return;
        }
        
        // Process sale
        const sellableItems = STORE_ITEMS.filter(i => i.sellPrice > 0);
        const selectedItem = sellableItems[response.selection];
        handleSellTransaction(player, selectedItem);
    });
}

// ===========================
// TRANSACTION HANDLERS
// ===========================

/**
 * Handle buy transaction
 */
function handleBuyTransaction(player, item) {
    const price = item.buyPrice;
    const quantity = item.quantity || 1;
    
    // Check if player has enough currency
    if (!hasCurrency(player, price)) {
        player.sendMessage(`§c§lInsufficient Funds!§r\n§7You need §a${price} emeralds§7 but only have §c${countItems(player, CURRENCY_ITEM)}§7.`);
        return;
    }
    
    // Try to add item to inventory
    if (!addItems(player, item.id, quantity)) {
        player.sendMessage(`§c§lInventory Full!§r\n§7You don't have enough space to purchase this item.`);
        return;
    }
    
    // Deduct currency
    if (!deductCurrency(player, price)) {
        // This shouldn't happen since we checked, but just in case
        player.sendMessage(`§c§lTransaction Failed!§r\n§7Could not deduct currency.`);
        return;
    }
    
    // Success!
    const qtyText = quantity > 1 ? ` x${quantity}` : "";
    player.sendMessage(`§a§lPurchase Successful!§r\n§7You bought §e${item.name}${qtyText}§7 for §a${price} emeralds§7.`);
    
    // Return to buy menu
    showBuyMenu(player);
}

/**
 * Handle sell transaction
 */
function handleSellTransaction(player, item) {
    const sellPrice = item.sellPrice;
    const quantity = item.quantity || 1;
    
    // Check if player has the item
    if (countItems(player, item.id) < quantity) {
        player.sendMessage(`§c§lInsufficient Items!§r\n§7You need §e${quantity} ${item.name}§7 to sell but don't have enough.`);
        return;
    }
    
    // Remove item from inventory
    if (!removeItems(player, item.id, quantity)) {
        player.sendMessage(`§c§lTransaction Failed!§r\n§7Could not remove items from inventory.`);
        return;
    }
    
    // Add currency
    if (!addCurrency(player, sellPrice)) {
        player.sendMessage(`§c§lTransaction Failed!§r\n§7Your inventory is full. Items returned.`);
        // Return the items
        addItems(player, item.id, quantity);
        return;
    }
    
    // Success!
    const qtyText = quantity > 1 ? ` x${quantity}` : "";
    player.sendMessage(`§a§lSale Successful!§r\n§7You sold §e${item.name}${qtyText}§7 for §a${sellPrice} emeralds§7.`);
    
    // Return to sell menu
    showSellMenu(player);
}

// ===========================
// EVENT LISTENERS
// ===========================

/**
 * Listen for compass use to open store
 */
world.afterEvents.itemUse.subscribe((event) => {
    const player = event.source;
    const item = event.itemStack;
    
    // Check if the item used is a compass
    if (item && item.typeId === "minecraft:compass") {
        showMainStoreMenu(player);
    }
});

/**
 * Give compass and starter emeralds to players on spawn
 */
world.afterEvents.playerSpawn.subscribe((event) => {
    const player = event.player;
    
    // Only give items on initial spawn (when player first joins)
    if (event.initialSpawn) {
        // Check if player already has a compass
        const hasCompass = countItems(player, "minecraft:compass") > 0;
        
        if (!hasCompass) {
            addItems(player, "minecraft:compass", 1);
            addItems(player, "minecraft:emerald", 10);
            player.sendMessage("§a§lWelcome!§r\n§7You received a §ecompass§7 and §a10 emeralds§7.\n§7Use your compass to access the store!");
        }
    }
});

// Startup message
console.warn("§a[Compass Store] Store system loaded successfully!");
