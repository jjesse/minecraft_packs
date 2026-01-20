import { world, system } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";

// ===========================
// CONFIGURATION
// ===========================

const CONFIG = {
    showLevelUpTitle: true,        // Show title on level up
    announceToServer: false,        // Announce level ups in chat (can be spammy)
    xpMultiplier: 1.0,             // Global XP multiplier
    scoreboardUpdateInterval: 100,  // Update scoreboard every 5 seconds (100 ticks)
    leaderboardRotateInterval: 600, // Rotate leaderboard every 30 seconds (600 ticks)
    enabledSkills: {
        mining: true,
        farming: true,
        woodcutting: true,
        building: true,
        combat: true,
        fishing: true
    }
};

// ===========================
// SKILL DEFINITIONS
// ===========================

const SKILLS = {
    mining: {
        name: "Mining",
        icon: "⛏️",
        color: "§7",
        xpTable: {
            "minecraft:stone": 1,
            "minecraft:cobblestone": 1,
            "minecraft:deepslate": 1,
            "minecraft:coal_ore": 5,
            "minecraft:deepslate_coal_ore": 5,
            "minecraft:iron_ore": 10,
            "minecraft:deepslate_iron_ore": 10,
            "minecraft:copper_ore": 8,
            "minecraft:deepslate_copper_ore": 8,
            "minecraft:gold_ore": 15,
            "minecraft:deepslate_gold_ore": 15,
            "minecraft:redstone_ore": 12,
            "minecraft:deepslate_redstone_ore": 12,
            "minecraft:lapis_ore": 15,
            "minecraft:deepslate_lapis_ore": 15,
            "minecraft:diamond_ore": 50,
            "minecraft:deepslate_diamond_ore": 50,
            "minecraft:emerald_ore": 75,
            "minecraft:deepslate_emerald_ore": 75,
            "minecraft:ancient_debris": 100,
            "minecraft:nether_quartz_ore": 5,
            "minecraft:nether_gold_ore": 10
        }
    },
    farming: {
        name: "Farming",
        icon: "🌾",
        color: "§a",
        xpTable: {
            "minecraft:wheat": 2,
            "minecraft:carrots": 2,
            "minecraft:potatoes": 2,
            "minecraft:beetroot": 3,
            "minecraft:melon_block": 5,
            "minecraft:pumpkin": 5,
            "minecraft:sweet_berries": 3,
            "minecraft:nether_wart": 10
        }
    },
    woodcutting: {
        name: "Woodcutting",
        icon: "🪓",
        color: "§6",
        xpTable: {
            "minecraft:oak_log": 3,
            "minecraft:birch_log": 3,
            "minecraft:spruce_log": 3,
            "minecraft:dark_oak_log": 5,
            "minecraft:acacia_log": 5,
            "minecraft:jungle_log": 7,
            "minecraft:crimson_stem": 10,
            "minecraft:warped_stem": 10,
            "minecraft:mangrove_log": 5,
            "minecraft:cherry_log": 5
        }
    },
    building: {
        name: "Building",
        icon: "🏗️",
        color: "§e",
        baseXp: 1  // XP per block placed
    },
    combat: {
        name: "Combat",
        icon: "⚔️",
        color: "§c",
        xpTable: {
            "minecraft:zombie": 10,
            "minecraft:skeleton": 10,
            "minecraft:spider": 8,
            "minecraft:creeper": 15,
            "minecraft:enderman": 25,
            "minecraft:blaze": 30,
            "minecraft:witch": 25,
            "minecraft:wither_skeleton": 50,
            "minecraft:ghast": 40,
            "minecraft:piglin": 15,
            "minecraft:hoglin": 20,
            "minecraft:ender_dragon": 1000,
            "minecraft:wither": 500
        }
    },
    fishing: {
        name: "Fishing",
        icon: "🎣",
        color: "§b",
        baseXp: 5,  // Base XP for fish
        treasureXp: 25  // Bonus XP for treasure
    }
};

// ===========================
// DATA STORAGE
// ===========================

/**
 * Player skill data
 * Structure: { playerName: { skillName: { xp: number, level: number } } }
 */
const playerSkills = new Map();

/**
 * Current displayed leaderboard skill
 */
let currentLeaderboardSkill = "mining";

// ===========================
// UTILITY FUNCTIONS
// ===========================

/**
 * Calculate XP needed for next level
 */
function getXPForLevel(level) {
    return (level * 100) + 50;
}

/**
 * Calculate level from XP
 */
function calculateLevel(xp) {
    let level = 1;
    let totalXP = 0;
    
    while (totalXP + getXPForLevel(level) <= xp) {
        totalXP += getXPForLevel(level);
        level++;
    }
    
    return { level, currentLevelXP: xp - totalXP, nextLevelXP: getXPForLevel(level) };
}

/**
 * Get or initialize player skills
 */
function getPlayerSkills(playerName) {
    if (!playerSkills.has(playerName)) {
        const skills = {};
        for (const skillName in SKILLS) {
            if (CONFIG.enabledSkills[skillName]) {
                skills[skillName] = { xp: 0, level: 1 };
            }
        }
        playerSkills.set(playerName, skills);
    }
    return playerSkills.get(playerName);
}

/**
 * Get total level across all skills
 */
function getTotalLevel(playerName) {
    const skills = getPlayerSkills(playerName);
    let total = 0;
    for (const skillName in skills) {
        total += skills[skillName].level;
    }
    return total;
}

/**
 * Get player title based on total level
 */
function getPlayerTitle(totalLevel) {
    if (totalLevel >= 301) return "§6§lGrandmaster§r";
    if (totalLevel >= 201) return "§5§lMaster§r";
    if (totalLevel >= 101) return "§d§lExpert§r";
    if (totalLevel >= 51) return "§b§lJourneyman§r";
    if (totalLevel >= 21) return "§a§lApprentice§r";
    return "§7§lNovice§r";
}

// ===========================
// XP SYSTEM
// ===========================

/**
 * Add XP to a player's skill
 */
function addXP(player, skillName, amount) {
    if (!CONFIG.enabledSkills[skillName]) return;
    
    const skills = getPlayerSkills(player.name);
    const skill = skills[skillName];
    
    // Apply multiplier
    amount = Math.floor(amount * CONFIG.xpMultiplier);
    
    // Add XP
    const oldLevel = skill.level;
    skill.xp += amount;
    
    // Calculate new level
    const levelData = calculateLevel(skill.xp);
    skill.level = levelData.level;
    
    // Check for level up
    if (skill.level > oldLevel) {
        onLevelUp(player, skillName, skill.level);
    }
    
    // Show XP gain
    const skillInfo = SKILLS[skillName];
    player.onScreenDisplay.setActionBar(`${skillInfo.icon} ${skillInfo.color}${skillInfo.name} §r+${amount} XP §7(Lvl ${skill.level})`);
}

/**
 * Handle level up
 */
function onLevelUp(player, skillName, newLevel) {
    const skillInfo = SKILLS[skillName];
    const totalLevel = getTotalLevel(player.name);
    const title = getPlayerTitle(totalLevel);
    
    // Show title
    if (CONFIG.showLevelUpTitle) {
        player.onScreenDisplay.setTitle(`${skillInfo.icon} ${skillInfo.color}Level Up!`);
        player.onScreenDisplay.setSubtitle(`${skillInfo.name} §7is now level §f${newLevel}`);
    }
    
    // Send message
    player.sendMessage(`§a§l━━━━━━━━━━━━━━━━━━━━━━━━━━━━━§r
${skillInfo.icon} §l${skillInfo.color}${skillInfo.name.toUpperCase()} LEVEL UP!§r
§7Level: §f${newLevel} §7| §7Total Level: §f${totalLevel}
§7Title: ${title}
§a§l━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    
    // Announce to server (optional)
    if (CONFIG.announceToServer) {
        world.sendMessage(`${player.name} reached ${skillInfo.name} level ${newLevel}!`);
    }
}

// ===========================
// EVENT HANDLERS
// ===========================

/**
 * Mining - Track block break events
 */
world.afterEvents.playerBreakBlock.subscribe((event) => {
    const { player, brokenBlockPermutation } = event;
    const blockType = brokenBlockPermutation.type.id;
    
    const xp = SKILLS.mining.xpTable[blockType];
    if (xp) {
        addXP(player, "mining", xp);
    }
});

/**
 * Woodcutting - Track log breaking
 */
world.afterEvents.playerBreakBlock.subscribe((event) => {
    const { player, brokenBlockPermutation } = event;
    const blockType = brokenBlockPermutation.type.id;
    
    const xp = SKILLS.woodcutting.xpTable[blockType];
    if (xp) {
        addXP(player, "woodcutting", xp);
    }
});

/**
 * Farming - Track crop harvest
 */
world.afterEvents.playerBreakBlock.subscribe((event) => {
    const { player, brokenBlockPermutation } = event;
    const blockType = brokenBlockPermutation.type.id;
    
    const xp = SKILLS.farming.xpTable[blockType];
    if (xp) {
        addXP(player, "farming", xp);
    }
});

/**
 * Building - Track block placement
 */
world.afterEvents.playerPlaceBlock.subscribe((event) => {
    const { player } = event;
    
    if (CONFIG.enabledSkills.building) {
        addXP(player, "building", SKILLS.building.baseXp);
    }
});

/**
 * Combat - Track entity kills
 */
world.afterEvents.entityDie.subscribe((event) => {
    const { damageSource, deadEntity } = event;
    
    if (damageSource.damagingEntity && damageSource.damagingEntity.typeId === "minecraft:player") {
        const player = damageSource.damagingEntity;
        const mobType = deadEntity.typeId;
        
        const xp = SKILLS.combat.xpTable[mobType];
        if (xp) {
            addXP(player, "combat", xp);
        }
    }
});

// Note: Fishing events require item acquisition tracking which is limited in Bedrock API
// This would need to use itemCompleteUse event or similar when available

// ===========================
// LEADERBOARD SYSTEM
// ===========================

/**
 * Get top players for a skill
 */
function getTopPlayers(skillName, limit = 10) {
    const players = [];
    
    for (const [playerName, skills] of playerSkills.entries()) {
        if (skills[skillName]) {
            players.push({
                name: playerName,
                level: skills[skillName].level,
                xp: skills[skillName].xp
            });
        }
    }
    
    // Sort by level, then by XP
    players.sort((a, b) => {
        if (b.level !== a.level) return b.level - a.level;
        return b.xp - a.xp;
    });
    
    return players.slice(0, limit);
}

/**
 * Update scoreboard display
 */
function updateScoreboard() {
    const objective = world.scoreboard.getObjective("skills") || world.scoreboard.addObjective("skills", "§6§lSkills Leaderboard");
    
    // Set display slot
    world.scoreboard.setObjectiveAtDisplaySlot("Sidebar", {
        objective: objective,
        sortOrder: 0
    });
    
    // Clear all scores
    for (const participant of objective.getParticipants()) {
        objective.removeParticipant(participant);
    }
    
    // Get current skill info
    const skillInfo = SKILLS[currentLeaderboardSkill];
    const topPlayers = getTopPlayers(currentLeaderboardSkill, 10);
    
    // Add header
    objective.setScore(`§r§r§r`, 100);
    objective.setScore(`${skillInfo.icon} ${skillInfo.color}${skillInfo.name}§r`, 99);
    objective.setScore(`§r§r`, 98);
    
    // Add top players
    let score = 97;
    for (let i = 0; i < topPlayers.length && i < 10; i++) {
        const player = topPlayers[i];
        const rank = i + 1;
        const displayName = player.name.length > 12 ? player.name.substring(0, 12) : player.name;
        objective.setScore(`§7${rank}. §f${displayName}§r`, score--);
        objective.setScore(`   §7Lvl ${player.level}§r`, score--);
    }
}

/**
 * Rotate leaderboard to next skill
 */
function rotateLeaderboard() {
    const skillNames = Object.keys(SKILLS).filter(s => CONFIG.enabledSkills[s]);
    const currentIndex = skillNames.indexOf(currentLeaderboardSkill);
    const nextIndex = (currentIndex + 1) % skillNames.length;
    currentLeaderboardSkill = skillNames[nextIndex];
}

// ===========================
// STARTUP & PERIODIC UPDATES
// ===========================

console.warn("§a[XP & Skills] Loading system...");

// Update scoreboard periodically
system.runInterval(() => {
    updateScoreboard();
}, CONFIG.scoreboardUpdateInterval);

// Rotate leaderboard periodically
system.runInterval(() => {
    rotateLeaderboard();
}, CONFIG.leaderboardRotateInterval);

console.warn("§a[XP & Skills] Loaded successfully!");
console.warn(`§a[XP & Skills] Enabled skills: ${Object.keys(CONFIG.enabledSkills).filter(s => CONFIG.enabledSkills[s]).join(", ")}`);
