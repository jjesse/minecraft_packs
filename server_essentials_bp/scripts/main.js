import { world, system } from "@minecraft/server";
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
    cancelOnMove: true              // Cancel teleport if player moves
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
// COMMAND HANDLERS
// ===========================

/**
 * Parse and execute commands
 */
world.beforeEvents.chatSend.subscribe((event) => {
    const { sender: player, message } = event;
    
    // Check if message is a command
    if (!message.startsWith("/")) return;
    
    const args = message.slice(1).split(" ");
    const command = args[0].toLowerCase();
    
    // Handle our custom commands
    let handled = false;
    
    // HOME COMMANDS
    if (command === "home") {
        event.cancel = true;
        handled = true;
        
        if (args.length === 1) {
            listHomes(player);
        } else if (args[1] === "set" && args.length === 3) {
            setHome(player, args[2]);
        } else if (args[1] === "delete" && args.length === 3) {
            deleteHome(player, args[2]);
        } else if (args[1] === "list") {
            listHomes(player);
        } else if (args.length === 2) {
            teleportHome(player, args[1]);
        } else {
            player.sendMessage(`§e§lHome Commands§r
§7/home §a- List your homes
§7/home set <name> §a- Set a home
§7/home <name> §a- Teleport to home
§7/home delete <name> §a- Delete a home
§7/home list §a- List your homes`);
        }
    }
    
    // SPAWN COMMANDS
    else if (command === "spawn") {
        event.cancel = true;
        handled = true;
        teleportSpawn(player);
    }
    
    else if (command === "setspawn") {
        event.cancel = true;
        handled = true;
        setSpawn(player);
    }
    
    // TPA COMMANDS
    else if (command === "tpa") {
        event.cancel = true;
        handled = true;
        
        if (args.length === 2) {
            const targetPlayer = world.getAllPlayers().find(p => p.name === args[1]);
            if (!targetPlayer) {
                player.sendMessage(`§c§lPlayer Not Found!§r\n§7Player §e${args[1]}§7 is not online.`);
            } else {
                sendTpaRequest(player, targetPlayer);
            }
        } else {
            player.sendMessage(`§e§lTPA Commands§r
§7/tpa <player> §a- Request to teleport to a player
§7/tpaccept §a- Accept a teleport request
§7/tpdeny §a- Deny a teleport request`);
        }
    }
    
    else if (command === "tpaccept") {
        event.cancel = true;
        handled = true;
        acceptTpa(player);
    }
    
    else if (command === "tpdeny") {
        event.cancel = true;
        handled = true;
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
