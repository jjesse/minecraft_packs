import { world, ItemStack, system } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";

// ===========================
// CONFIGURATION
// ===========================

// Currency: Using emeralds as the store currency
const CURRENCY_ITEM = "minecraft:emerald";

// Admin player names (can use /tag for more advanced permissions)
const ADMINS = ["jjesse", "AdminName"]; // Add admin player names here

// Store inventory with items, prices, and stock
const STORE_ITEMS = [
    { id: "minecraft:diamond", name: "Diamond", buyPrice: 10, sellPrice: 7, stock: 50, maxStock: 50 },
    { id: "minecraft:iron_ingot", name: "Iron Ingot", buyPrice: 2, sellPrice: 1, stock: 200, maxStock: 200 },
    { id: "minecraft:gold_ingot", name: "Gold Ingot", buyPrice: 3, sellPrice: 2, stock: 150, maxStock: 150 },
    { id: "minecraft:bread", name: "Bread", buyPrice: 1, sellPrice: 0, stock: 300, maxStock: 300 },
    { id: "minecraft:cooked_beef", name: "Cooked Beef", buyPrice: 2, sellPrice: 1, stock: 200, maxStock: 200 },
    { id: "minecraft:arrow", name: "Arrow", buyPrice: 5, sellPrice: 3, quantity: 16, stock: 100, maxStock: 100 },
    { id: "minecraft:oak_log", name: "Oak Log", buyPrice: 4, sellPrice: 2, quantity: 16, stock: 150, maxStock: 150 },
    { id: "minecraft:cobblestone", name: "Cobblestone", buyPrice: 3, sellPrice: 1, quantity: 64, stock: 500, maxStock: 500 },
    { id: "minecraft:glass", name: "Glass", buyPrice: 4, sellPrice: 2, quantity: 16, stock: 100, maxStock: 100 },
    { id: "minecraft:ender_pearl", name: "Ender Pearl", buyPrice: 15, sellPrice: 10, stock: 20, maxStock: 20 }
];

// Store restocks every 30 minutes (36000 ticks)
const RESTOCK_INTERVAL = 36000;

// ===========================
// HELPER FUNCTIONS
// ===========================

/**
 * Check if player is an admin
 */
function isAdmin(player) {
    return ADMINS.includes(player.name) || player.hasTag("admin");
}

/**
 * Log transaction to console
 */
function logTransaction(player, action, itemName, quantity, price) {
    const timestamp = new Date().toISOString();
    console.warn(`§e[Store Log] ${timestamp} | ${player.name} | ${action} | ${itemName} x${quantity} | ${price} emeralds`);
}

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

/**
 * Find item in store by id
 */
function findStoreItem(itemId) {
    return STORE_ITEMS.find(item => item.id === itemId);
}

/**
 * Restock store inventory
 */
function restockStore() {
    STORE_ITEMS.forEach(item => {
        item.stock = item.maxStock;
    });
    world.sendMessage("§a§lStore Restocked!§r\n§7All items are back in stock!");
    console.warn("[Store] Inventory restocked to maximum levels");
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
    
    // Add admin button if player is admin
    if (isAdmin(player)) {
        form.button("§c§lAdmin Panel\n§rManage store settings", "textures/items/command_block");
    }
    
    form.show(player).then(response => {
        if (response.canceled) return;
        
        if (response.selection === 0) {
            showBuyMenu(player);
        } else if (response.selection === 1) {
            showSellMenu(player);
        } else if (response.selection === 2 && isAdmin(player)) {
            showAdminMenu(player);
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
        const stockText = `§7Stock: ${item.stock}`;
        form.button(
            `§r${item.name}${qtyText}\n§aPrice: ${item.buyPrice} emeralds | ${stockText}`,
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
        
        // Show quantity selection
        const selectedItem = STORE_ITEMS[response.selection];
        showQuantitySelection(player, selectedItem, "buy");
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
        const sellableItems = STORE_ITEMS.filter(i => i.sellPrice > 0);
        if (response.selection === sellableItems.length) {
            showMainStoreMenu(player);
            return;
        }
        
        // Show quantity selection
        const selectedItem = sellableItems[response.selection];
        showQuantitySelection(player, selectedItem, "sell");
    });
}

/**
 * Show quantity selection form
 */
function showQuantitySelection(player, item, type) {
    const qty = item.quantity || 1;
    const maxQty = type === "buy" ? Math.min(10, Math.floor(item.stock / qty)) : 10;
    
    const form = new ModalFormData()
        .title(type === "buy" ? "§a§lBuy Items" : "§e§lSell Items")
        .slider(`How many ${item.name} do you want to ${type}?`, 1, maxQty, 1, 1);
    
    form.show(player).then(response => {
        if (response.canceled) {
            // Go back to previous menu
            if (type === "buy") {
                showBuyMenu(player);
            } else {
                showSellMenu(player);
            }
            return;
        }
        
        const quantity = response.formValues[0];
        
        if (type === "buy") {
            handleBuyTransaction(player, item, quantity);
        } else {
            handleSellTransaction(player, item, quantity);
        }
    });
}

/**
 * Show admin panel
 */
function showAdminMenu(player) {
    const form = new ActionFormData()
        .title("§c§lAdmin Panel")
        .body("§7Manage store settings")
        .button("§a§lRestock Store\n§rRefill all inventory", "textures/items/chest")
        .button("§e§lView Stock Levels\n§rCheck current inventory", "textures/items/book")
        .button("§c§lBack to Main Menu");
    
    form.show(player).then(response => {
        if (response.canceled) return;
        
        if (response.selection === 0) {
            restockStore();
            showAdminMenu(player);
        } else if (response.selection === 1) {
            showStockLevels(player);
        } else if (response.selection === 2) {
            showMainStoreMenu(player);
        }
    });
}

/**
 * Show current stock levels
 */
function showStockLevels(player) {
    let stockInfo = "§7Current Stock Levels:\n\n";
    
    STORE_ITEMS.forEach(item => {
        const percentage = Math.round((item.stock / item.maxStock) * 100);
        const color = percentage > 50 ? "§a" : percentage > 20 ? "§e" : "§c";
        stockInfo += `${color}${item.name}: ${item.stock}/${item.maxStock} (${percentage}%)\n`;
    });
    
    const form = new ActionFormData()
        .title("§e§lStock Levels")
        .body(stockInfo)
        .button("§c§lBack");
    
    form.show(player).then(response => {
        showAdminMenu(player);
    });
}

// ===========================
// TRANSACTION HANDLERS
// ===========================

/**
 * Handle buy transaction
 */
function handleBuyTransaction(player, item, quantity) {
    const qty = item.quantity || 1;
    const totalQty = qty * quantity;
    const totalPrice = item.buyPrice * quantity;
    
    // Check store stock
    if (item.stock < totalQty) {
        player.sendMessage(`§c§lOut of Stock!§r\n§7The store only has §e${item.stock} ${item.name}§7 in stock.`);
        showBuyMenu(player);
        return;
    }
    
    // Check if player has enough currency
    if (!hasCurrency(player, totalPrice)) {
        player.sendMessage(`§c§lInsufficient Funds!§r\n§7You need §a${totalPrice} emeralds§7 but only have §c${countItems(player, CURRENCY_ITEM)}§7.`);
        showBuyMenu(player);
        return;
    }
    
    // Try to add item to inventory
    if (!addItems(player, item.id, totalQty)) {
        player.sendMessage(`§c§lInventory Full!§r\n§7You don't have enough space to purchase this item.`);
        showBuyMenu(player);
        return;
    }
    
    // Deduct currency
    if (!deductCurrency(player, totalPrice)) {
        player.sendMessage(`§c§lTransaction Failed!§r\n§7Could not deduct currency.`);
        showBuyMenu(player);
        return;
    }
    
    // Update stock
    item.stock -= totalQty;
    
    // Log transaction
    logTransaction(player, "BUY", item.name, quantity, totalPrice);
    
    // Success!
    const qtyText = totalQty > 1 ? ` x${totalQty}` : "";
    player.sendMessage(`§a§lPurchase Successful!§r\n§7You bought §e${item.name}${qtyText}§7 for §a${totalPrice} emeralds§7.`);
    
    // Return to buy menu
    showBuyMenu(player);
}

/**
 * Handle sell transaction
 */
function handleSellTransaction(player, item, quantity) {
    const qty = item.quantity || 1;
    const totalQty = qty * quantity;
    const totalPrice = item.sellPrice * quantity;
    
    // Check if player has the item
    if (countItems(player, item.id) < totalQty) {
        player.sendMessage(`§c§lInsufficient Items!§r\n§7You need §e${totalQty} ${item.name}§7 to sell but don't have enough.`);
        showSellMenu(player);
        return;
    }
    
    // Remove item from inventory
    if (!removeItems(player, item.id, totalQty)) {
        player.sendMessage(`§c§lTransaction Failed!§r\n§7Could not remove items from inventory.`);
        showSellMenu(player);
        return;
    }
    
    // Add currency
    if (!addCurrency(player, totalPrice)) {
        player.sendMessage(`§c§lTransaction Failed!§r\n§7Your inventory is full. Items returned.`);
        // Return the items
        addItems(player, item.id, totalQty);
        showSellMenu(player);
        return;
    }
    
    // Update stock (items sold back to store increase stock)
    item.stock = Math.min(item.stock + totalQty, item.maxStock);
    
    // Log transaction
    logTransaction(player, "SELL", item.name, quantity, totalPrice);
    
    // Success!
    const qtyText = totalQty > 1 ? ` x${totalQty}` : "";
    player.sendMessage(`§a§lSale Successful!§r\n§7You sold §e${item.name}${qtyText}§7 for §a${totalPrice} emeralds§7.`);
    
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

/**
 * Admin commands via script events
 */
system.afterEvents.scriptEventReceive.subscribe((event) => {
    const { id, message, sourceEntity } = event;
    
    if (!sourceEntity || sourceEntity.typeId !== "minecraft:player") return;
    const player = sourceEntity;
    
    if (!isAdmin(player)) {
        player.sendMessage("§c§lAccess Denied!§r\n§7You don't have permission to use admin commands.");
        return;
    }
    
    // Format: /scriptevent store:command arguments
    if (id === "store:restock") {
        restockStore();
        player.sendMessage("§a§lStore restocked successfully!");
    } else if (id === "store:setprice") {
        // Format: /scriptevent store:setprice diamond 15
        const args = message.split(" ");
        if (args.length < 2) {
            player.sendMessage("§cUsage: /scriptevent store:setprice <item> <price>");
            return;
        }
        
        const itemName = args[0];
        const newPrice = parseInt(args[1]);
        
        const item = STORE_ITEMS.find(i => i.name.toLowerCase() === itemName.toLowerCase());
        if (!item) {
            player.sendMessage(`§cItem "${itemName}" not found in store.`);
            return;
        }
        
        item.buyPrice = newPrice;
        player.sendMessage(`§aSet ${item.name} price to ${newPrice} emeralds.`);
        logTransaction(player, "ADMIN_SETPRICE", item.name, 0, newPrice);
    } else if (id === "store:addstock") {
        // Format: /scriptevent store:addstock diamond 10
        const args = message.split(" ");
        if (args.length < 2) {
            player.sendMessage("§cUsage: /scriptevent store:addstock <item> <amount>");
            return;
        }
        
        const itemName = args[0];
        const amount = parseInt(args[1]);
        
        const item = STORE_ITEMS.find(i => i.name.toLowerCase() === itemName.toLowerCase());
        if (!item) {
            player.sendMessage(`§cItem "${itemName}" not found in store.`);
            return;
        }
        
        item.stock = Math.min(item.stock + amount, item.maxStock);
        player.sendMessage(`§aAdded ${amount} ${item.name} to store stock. Current: ${item.stock}/${item.maxStock}`);
        logTransaction(player, "ADMIN_ADDSTOCK", item.name, amount, 0);
    }
});

// ===========================
// INITIALIZATION
// ===========================

// Auto-restock every 30 minutes
system.runInterval(() => {
    restockStore();
}, RESTOCK_INTERVAL);

// Startup message
console.warn("§a[Compass Store] Store system loaded successfully!");
console.warn("§a[Compass Store] Features: Quantity selection, Admin commands, Transaction logging, Inventory limits");
console.warn("§a[Compass Store] Auto-restock interval: 30 minutes");
