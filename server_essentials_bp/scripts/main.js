import { world, system, ItemStack } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";

// ===========================
// CONFIGURATION
// ===========================

const CONFIG = {
    maxHomes: 3,                    // Maximum homes per player
    spawnCooldown: 300,             // Spawn cooldown in seconds (5 minutes)
    tpaCooldown: 60,                // TPA cooldown in seconds (1 minute)
    tpaExpireTime: 60,              // TPA request expires after 60 seconds
    teleportDelay: 3,               // Seconds before teleport executes
    cancelOnMove: true,             // Cancel teleport if player moves
    activationItem: "minecraft:clock"  // Item to open essentials menu (clock/watch)
};

// ===========================
// DATA STORAGE
// ===========================

/**
 * Player homes database
 * Structure: { playerName: { homeName: { x, y, z, dimension } } }
 */
const playerHomes = new Map();

/**
 * Spawn location (set by admins)
 */
let spawnLocation = null;

/**
 * Player cooldowns
 */
const cooldowns = new Map();

/**
 * TPA requests
 * Structure: { targetName: { from: playerName, timestamp: Date } }
 */
const tpaRequests = new Map();

/**
 * Pending teleports (for countdown)
 */
const pendingTeleports = new Map();

// ===========================
// UTILITY FUNCTIONS
// ===========================

/**
 * Check if player has permission (admin)
 */
function isAdmin(player) {
    return player.hasTag("admin") || player.isOp();
}

/**
 * Get player's location
 */
function getLocation(player) {
    const pos = player.location;
    return {
        x: Math.floor(pos.x),
        y: Math.floor(pos.y),
        z: Math.floor(pos.z),
        dimension: player.dimension.id
    };
}

/**
 * Format location for display
 */
function formatLocation(loc) {
    return `X: ${loc.x}, Y: ${loc.y}, Z: ${loc.z}`;
}

/**
 * Check cooldown
 */
function checkCooldown(player, type) {
    const key = `${player.name}_${type}`;
    const lastUse = cooldowns.get(key);
    
    if (!lastUse) return { ready: true };
    
    const cooldownTime = type === "spawn" ? CONFIG.spawnCooldown : CONFIG.tpaCooldown;
    const elapsed = (Date.now() - lastUse) / 1000;
    const remaining = Math.ceil(cooldownTime - elapsed);
    
    if (remaining > 0) {
        return { ready: false, remaining };
    }
    
    return { ready: true };
}

/**
 * Set cooldown
 */
function setCooldown(player, type) {
    const key = `${player.name}_${type}`;
    cooldowns.set(key, Date.now());
}

/**
 * Teleport player with delay
 */
function teleportWithDelay(player, location, callback) {
    const startPos = getLocation(player);
    const teleportId = player.name + "_" + Date.now();
    
    pendingTeleports.set(player.name, {
        id: teleportId,
        startPos,
        targetLoc: location,
        countdown: CONFIG.teleportDelay,
        callback
    });
    
    player.sendMessage(`§eTeleporting in §a${CONFIG.teleportDelay}§e seconds... Don't move!`);
}

/**
 * Cancel teleport
 */
function cancelTeleport(player, reason) {
    if (pendingTeleports.has(player.name)) {
        pendingTeleports.delete(player.name);
        player.sendMessage(`§c§lTeleport Cancelled!§r\n§7${reason}`);
    }
}

// ===========================
// HOME SYSTEM
// ===========================

/**
 * Set a home
 */
function setHome(player, homeName) {
    if (!playerHomes.has(player.name)) {
        playerHomes.set(player.name, {});
    }
    
    const homes = playerHomes.get(player.name);
    const homeCount = Object.keys(homes).length;
    
    // Check max homes limit
    if (!homes[homeName] && homeCount >= CONFIG.maxHomes) {
        player.sendMessage(`§c§lLimit Reached!§r\n§7You can only have §e${CONFIG.maxHomes}§7 homes. Delete one first with /home delete <name>`);
        return;
    }
    
    const location = getLocation(player);
    homes[homeName] = location;
    
    player.sendMessage(`§a§lHome Set!§r\n§7Home §e${homeName}§7 set at ${formatLocation(location)}`);
}

/**
 * Delete a home
 */
function deleteHome(player, homeName) {
    if (!playerHomes.has(player.name)) {
        player.sendMessage(`§c§lNo Homes!§r\n§7You don't have any homes set.`);
        return;
    }
    
    const homes = playerHomes.get(player.name);
    
    if (!homes[homeName]) {
        player.sendMessage(`§c§lHome Not Found!§r\n§7Home §e${homeName}§7 doesn't exist.`);
        return;
    }
    
    delete homes[homeName];
    player.sendMessage(`§a§lHome Deleted!§r\n§7Home §e${homeName}§7 has been removed.`);
}

/**
 * List homes
 */
function listHomes(player) {
    if (!playerHomes.has(player.name)) {
        player.sendMessage(`§e§lYour Homes§r\n§7You don't have any homes set. Use §e/home set <name>§7 to create one.`);
        return;
    }
    
    const homes = playerHomes.get(player.name);
    const homeNames = Object.keys(homes);
    
    if (homeNames.length === 0) {
        player.sendMessage(`§e§lYour Homes§r\n§7You don't have any homes set. Use §e/home set <name>§7 to create one.`);
        return;
    }
    
    let message = `§e§lYour Homes§r §7(${homeNames.length}/${CONFIG.maxHomes})§r\n`;
    homeNames.forEach(name => {
        const loc = homes[name];
        message += `§a${name}§7: ${formatLocation(loc)}\n`;
    });
    message += `§7Use §e/home <name>§7 to teleport`;
    
    player.sendMessage(message);
}

/**
 * Teleport to home
 */
function teleportHome(player, homeName) {
    if (!playerHomes.has(player.name)) {
        player.sendMessage(`§c§lNo Homes!§r\n§7You don't have any homes set.`);
        return;
    }
    
    const homes = playerHomes.get(player.name);
    const home = homes[homeName];
    
    if (!home) {
        player.sendMessage(`§c§lHome Not Found!§r\n§7Home §e${homeName}§7 doesn't exist. Use §e/home list§7 to see your homes.`);
        return;
    }
    
    teleportWithDelay(player, home, () => {
        player.teleport(
            { x: home.x + 0.5, y: home.y, z: home.z + 0.5 },
            { dimension: world.getDimension(home.dimension) }
        );
        player.sendMessage(`§a§lTeleported!§r\n§7Welcome home to §e${homeName}§7!`);
    });
}

// ===========================
// SPAWN SYSTEM
// ===========================

/**
 * Set spawn location
 */
function setSpawn(player) {
    if (!isAdmin(player)) {
        player.sendMessage(`§c§lAccess Denied!§r\n§7Only admins can set spawn.`);
        return;
    }
    
    spawnLocation = getLocation(player);
    player.sendMessage(`§a§lSpawn Set!§r\n§7Spawn location set at ${formatLocation(spawnLocation)}`);
    world.sendMessage(`§e[Server] §7Spawn has been updated by §e${player.name}`);
}

/**
 * Teleport to spawn
 */
function teleportSpawn(player) {
    if (!spawnLocation) {
        player.sendMessage(`§c§lNo Spawn!§r\n§7Spawn location has not been set yet.`);
        return;
    }
    
    // Check cooldown
    const cooldown = checkCooldown(player, "spawn");
    if (!cooldown.ready) {
        player.sendMessage(`§c§lCooldown!§r\n§7Please wait §e${cooldown.remaining}§7 seconds before using /spawn again.`);
        return;
    }
    
    teleportWithDelay(player, spawnLocation, () => {
        player.teleport(
            { x: spawnLocation.x + 0.5, y: spawnLocation.y, z: spawnLocation.z + 0.5 },
            { dimension: world.getDimension(spawnLocation.dimension) }
        );
        player.sendMessage(`§a§lTeleported!§r\n§7Welcome to spawn!`);
        setCooldown(player, "spawn");
    });
}

// ===========================
// TPA SYSTEM
// ===========================

/**
 * Send TPA request
 */
function sendTpaRequest(fromPlayer, toPlayer) {
    if (fromPlayer.name === toPlayer.name) {
        fromPlayer.sendMessage(`§c§lError!§r\n§7You can't teleport to yourself!`);
        return;
    }
    
    // Check cooldown
    const cooldown = checkCooldown(fromPlayer, "tpa");
    if (!cooldown.ready) {
        fromPlayer.sendMessage(`§c§lCooldown!§r\n§7Please wait §e${cooldown.remaining}§7 seconds before sending another request.`);
        return;
    }
    
    // Store request
    tpaRequests.set(toPlayer.name, {
        from: fromPlayer.name,
        timestamp: Date.now()
    });
    
    fromPlayer.sendMessage(`§a§lRequest Sent!§r\n§7Teleport request sent to §e${toPlayer.name}§7. Expires in ${CONFIG.tpaExpireTime} seconds.`);
    toPlayer.sendMessage(`§e§l${fromPlayer.name}§r §7wants to teleport to you!\n§aAccept: §e/tpaccept§7 | §cDeny: §e/tpdeny§7\n§7Expires in ${CONFIG.tpaExpireTime} seconds.`);
    
    setCooldown(fromPlayer, "tpa");
    
    // Auto-expire request
    system.runTimeout(() => {
        if (tpaRequests.has(toPlayer.name)) {
            const request = tpaRequests.get(toPlayer.name);
            if (request.from === fromPlayer.name) {
                tpaRequests.delete(toPlayer.name);
                fromPlayer.sendMessage(`§c§lRequest Expired!§r\n§7Your teleport request to §e${toPlayer.name}§7 has expired.`);
                toPlayer.sendMessage(`§7Teleport request from §e${fromPlayer.name}§7 has expired.`);
            }
        }
    }, CONFIG.tpaExpireTime * 20);
}

/**
 * Accept TPA request
 */
function acceptTpa(player) {
    if (!tpaRequests.has(player.name)) {
        player.sendMessage(`§c§lNo Requests!§r\n§7You don't have any pending teleport requests.`);
        return;
    }
    
    const request = tpaRequests.get(player.name);
    const fromPlayer = world.getAllPlayers().find(p => p.name === request.from);
    
    if (!fromPlayer) {
        player.sendMessage(`§c§lPlayer Offline!§r\n§7§e${request.from}§7 is no longer online.`);
        tpaRequests.delete(player.name);
        return;
    }
    
    tpaRequests.delete(player.name);
    
    const targetLoc = getLocation(player);
    teleportWithDelay(fromPlayer, targetLoc, () => {
        fromPlayer.teleport(
            { x: targetLoc.x + 0.5, y: targetLoc.y, z: targetLoc.z + 0.5 },
            { dimension: player.dimension }
        );
        fromPlayer.sendMessage(`§a§lTeleported!§r\n§7Teleported to §e${player.name}§7!`);
        player.sendMessage(`§a§e${fromPlayer.name}§a teleported to you!`);
    });
}

/**
 * Deny TPA request
 */
function denyTpa(player) {
    if (!tpaRequests.has(player.name)) {
        player.sendMessage(`§c§lNo Requests!§r\n§7You don't have any pending teleport requests.`);
        return;
    }
    
    const request = tpaRequests.get(player.name);
    const fromPlayer = world.getAllPlayers().find(p => p.name === request.from);
    
    tpaRequests.delete(player.name);
    
    player.sendMessage(`§c§lRequest Denied!§r\n§7You denied the teleport request from §e${request.from}§7.`);
    
    if (fromPlayer) {
        fromPlayer.sendMessage(`§c§lRequest Denied!§r\n§7§e${player.name}§7 denied your teleport request.`);
    }
}

// ===========================
// UI MENU SYSTEM
// ===========================

/**
 * Show main essentials menu
 */
async function showMainMenu(player) {
    const form = new ActionFormData()
        .title("§l§6Server Essentials")
        .body("§7Choose an option:")
        .button("§2§lHomes\n§7Manage your homes", "textures/ui/home_button")
        .button("§9§lSpawn\n§7Teleport to spawn", "textures/ui/worldsIcon")
        .button("§d§lTeleport Requests\n§7TPA system", "textures/ui/dressing_room_skins");
    
    const response = await form.show(player);
    
    if (response.canceled) return;
    
    switch (response.selection) {
        case 0: showHomesMenu(player); break;
        case 1: teleportSpawn(player); break;
        case 2: showTPAMenu(player); break;
    }
}

/**
 * Show homes management menu
 */
async function showHomesMenu(player) {
    const homes = playerHomes.get(player.name) || {};
    const homeNames = Object.keys(homes);
    
    const form = new ActionFormData()
        .title("§l§2Homes")
        .body(homeNames.length > 0 
            ? `§7You have §a${homeNames.length}§7/§a${CONFIG.maxHomes}§7 homes:\n§e${homeNames.join(", ")}`
            : `§7You have no homes set.\n§7Use §aSet Home§7 to create one.`)
        .button("§a§lSet Home\n§7Save current location", "textures/ui/color_plus")
        .button("§e§lTeleport to Home\n§7Go to a saved home", "textures/ui/send_icon")
        .button("§c§lDelete Home\n§7Remove a home", "textures/ui/cancel");
    
    const response = await form.show(player);
    
    if (response.canceled) return;
    
    switch (response.selection) {
        case 0: showSetHomeForm(player); break;
        case 1: showTeleportHomeForm(player); break;
        case 2: showDeleteHomeForm(player); break;
    }
}

/**
 * Show set home form
 */
async function showSetHomeForm(player) {
    const homes = playerHomes.get(player.name) || {};
    
    if (Object.keys(homes).length >= CONFIG.maxHomes) {
        player.sendMessage(`§c§lHome Limit!§r\n§7You can only have §e${CONFIG.maxHomes}§7 homes. Delete one first.`);
        return;
    }
    
    const form = new ModalFormData()
        .title("§l§aSet Home")
        .textField("§7Home Name:", "e.g., base, farm, mine");
    
    const response = await form.show(player);
    
    if (response.canceled) return;
    
    const homeName = response.formValues[0].toString().trim().toLowerCase();
    
    if (!homeName) {
        player.sendMessage(`§c§lInvalid Name!§r\n§7Please enter a valid home name.`);
        return;
    }
    
    setHome(player, homeName);
}

/**
 * Show teleport home form
 */
async function showTeleportHomeForm(player) {
    const homes = playerHomes.get(player.name) || {};
    const homeNames = Object.keys(homes);
    
    if (homeNames.length === 0) {
        player.sendMessage(`§c§lNo Homes!§r\n§7You haven't set any homes yet.`);
        return;
    }
    
    const form = new ModalFormData()
        .title("§l§eTeleport to Home")
        .dropdown("§7Select a home:", homeNames);
    
    const response = await form.show(player);
    
    if (response.canceled) return;
    
    const selectedHome = homeNames[response.formValues[0]];
    teleportHome(player, selectedHome);
}

/**
 * Show delete home form
 */
async function showDeleteHomeForm(player) {
    const homes = playerHomes.get(player.name) || {};
    const homeNames = Object.keys(homes);
    
    if (homeNames.length === 0) {
        player.sendMessage(`§c§lNo Homes!§r\n§7You haven't set any homes yet.`);
        return;
    }
    
    const form = new ModalFormData()
        .title("§l§cDelete Home")
        .dropdown("§7Select a home to delete:", homeNames);
    
    const response = await form.show(player);
    
    if (response.canceled) return;
    
    const selectedHome = homeNames[response.formValues[0]];
    deleteHome(player, selectedHome);
}

/**
 * Show TPA menu
 */
async function showTPAMenu(player) {
    const onlinePlayers = world.getAllPlayers().filter(p => p.name !== player.name);
    
    if (onlinePlayers.length === 0) {
        player.sendMessage(`§c§lNo Players!§r\n§7No other players are online.`);
        return;
    }
    
    const form = new ActionFormData()
        .title("§l§dTeleport Requests")
        .body("§7Request to teleport to another player:")
        .button("§a§lSend TPA Request\n§7Request to teleport to someone", "textures/ui/send_icon")
        .button("§e§lAccept Request\n§7Accept pending request", "textures/ui/check")
        .button("§c§lDeny Request\n§7Deny pending request", "textures/ui/cancel");
    
    const response = await form.show(player);
    
    if (response.canceled) return;
    
    switch (response.selection) {
        case 0: showSendTPAForm(player, onlinePlayers); break;
        case 1: acceptTpa(player); break;
        case 2: denyTpa(player); break;
    }
}

/**
 * Show send TPA form
 */
async function showSendTPAForm(player, onlinePlayers) {
    const playerNames = onlinePlayers.map(p => p.name);
    
    const form = new ModalFormData()
        .title("§l§aSend TPA Request")
        .dropdown("§7Select a player:", playerNames);
    
    const response = await form.show(player);
    
    if (response.canceled) return;
    
    const targetPlayer = onlinePlayers[response.formValues[0]];
    sendTpaRequest(player, targetPlayer);
}

// ===========================
// COMMAND HANDLERS
// ===========================

/**
 * Parse and execute commands using system events
 * Note: In Minecraft 1.21.132, we use system.afterEvents.scriptEventReceive
 * Commands use short namespace "e:" for easier typing
 */
system.afterEvents.scriptEventReceive.subscribe((event) => {
    const { id, message, sourceEntity: player } = event;
    
    // Only handle our custom namespace (shortened to "e:")
    if (!id.startsWith("e:")) return;
    if (!player) return;
    
    // Extract command from event ID (e.g., "e:home" -> "home")
    const command = id.substring("e:".length).toLowerCase();
    const args = message ? message.split(" ").filter(a => a.length > 0) : [];
    
    console.warn(`[Server Essentials] Command: ${command}, Args: [${args.join(", ")}]`);
    
    // HOME COMMANDS
    if (command === "home") {
        if (args.length === 0) {
            listHomes(player);
        } else if (args[0] === "set" && args.length === 2) {
            setHome(player, args[1]);
        } else if (args[0] === "delete" && args.length === 2) {
            deleteHome(player, args[1]);
        } else if (args[0] === "list") {
            listHomes(player);
        } else if (args.length === 1) {
            teleportHome(player, args[0]);
        } else {
            player.sendMessage(`§e§lHome Commands§r
§7/scriptevent e:home §a- List your homes
§7/scriptevent e:home set <name> §a- Set a home
§7/scriptevent e:home <name> §a- Teleport to home
§7/scriptevent e:home delete <name> §a- Delete a home
§7Or use a §eClock§7 to open the menu!`);
        }
    }
    
    // SPAWN COMMANDS
    else if (command === "spawn") {
        teleportSpawn(player);
    }
    
    else if (command === "setspawn") {
        setSpawn(player);
    }
    
    // TPA COMMANDS
    else if (command === "tpa") {
        if (args.length === 1) {
            const targetPlayer = world.getAllPlayers().find(p => p.name === args[0]);
            if (!targetPlayer) {
                player.sendMessage(`§c§lPlayer Not Found!§r\n§7Player §e${args[0]}§7 is not online.`);
            } else {
                sendTpaRequest(player, targetPlayer);
            }
        } else {
            player.sendMessage(`§e§lTPA Commands§r
§7/scriptevent e:tpa <player> §a- Request to teleport to a player
§7/scriptevent e:tpaccept §a- Accept a teleport request
§7/scriptevent e:tpdeny §a- Deny a teleport request
§7Or use a §eClock§7 to open the menu!`);
        }
    }
    
    else if (command === "tpaccept") {
        acceptTpa(player);
    }
    
    else if (command === "tpdeny") {
        denyTpa(player);
    }
});

// ===========================
// TELEPORT COUNTDOWN SYSTEM
// ===========================

/**
 * Handle teleport countdown and movement detection
 */
system.runInterval(() => {
    for (const [playerName, teleportData] of pendingTeleports.entries()) {
        const player = world.getAllPlayers().find(p => p.name === playerName);
        
        if (!player) {
            pendingTeleports.delete(playerName);
            continue;
        }
        
        // Check if player moved
        if (CONFIG.cancelOnMove) {
            const currentPos = getLocation(player);
            if (currentPos.x !== teleportData.startPos.x || 
                currentPos.y !== teleportData.startPos.y || 
                currentPos.z !== teleportData.startPos.z) {
                cancelTeleport(player, "You moved!");
                continue;
            }
        }
        
        // Countdown
        teleportData.countdown--;
        
        if (teleportData.countdown <= 0) {
            // Execute teleport
            teleportData.callback();
            pendingTeleports.delete(playerName);
        } else {
            // Show countdown
            player.onScreenDisplay.setActionBar(`§eTeleporting in §a${teleportData.countdown}§e...`);
        }
    }
}, 20); // Run every second

// ===========================
// INITIALIZATION
// ===========================

console.warn("§a[Server Essentials] Loaded successfully!");
console.warn("§a[Server Essentials] Commands: /home, /spawn, /tpa, /tpaccept, /tpdeny");
console.warn(`§a[Server Essentials] Config: ${CONFIG.maxHomes} max homes, ${CONFIG.spawnCooldown}s spawn cooldown`);

// ===========================
// ITEM-BASED UI ACTIVATION
// ===========================

/**
 * Handle clock item use to open essentials menu
 */
world.afterEvents.itemUse.subscribe((event) => {
    const { source: player, itemStack } = event;
    
    if (itemStack.typeId === CONFIG.activationItem) {
        showMainMenu(player);
    }
});

/**
 * Give players a clock on spawn (first join or if they don't have one)
 */
world.afterEvents.playerSpawn.subscribe((event) => {
    const { player, initialSpawn } = event;
    
    const inventory = player.getComponent("inventory");
    if (!inventory || !inventory.container) return;
    
    // Check if player already has a clock
    let hasClock = false;
    for (let i = 0; i < inventory.container.size; i++) {
        const item = inventory.container.getItem(i);
        if (item && item.typeId === CONFIG.activationItem) {
            hasClock = true;
            break;
        }
    }
    
    // Give clock if they don't have one
    if (!hasClock) {
        const clock = new ItemStack(CONFIG.activationItem, 1);
        clock.nameTag = "§6§lServer Essentials\n§7Right-click to open menu";
        inventory.container.addItem(clock);
        
        // Only show welcome message on first spawn
        if (initialSpawn) {
            system.runTimeout(() => {
                player.sendMessage(`§a§l━━━━━━━━━━━━━━━━━━━━━━━━━━━━━§r
§6§lWelcome to the Server!§r
§7You received a §eClock§7 - use it to:
§a■ §7Set and teleport to homes
§a■ §7Teleport to spawn
§a■ §7Send teleport requests
§a§l━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
            }, 40);
        } else {
            // Just a small notification on respawn
            player.sendMessage(`§7A §eClock§7 has been added to your inventory.`);
        }
    }
});
