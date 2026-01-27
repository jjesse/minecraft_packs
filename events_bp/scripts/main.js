import { world, system } from '@minecraft/server';
import { ActionFormData, ModalFormData, MessageFormData } from '@minecraft/server-ui';

// ==================== CONSTANTS ====================
const EVENT_TYPES = {
  PVP: 'pvp',
  BUILDING: 'building',
  TREASURE: 'treasure',
  BOSS: 'boss',
  RACE: 'race'
};

const EVENT_STATUS = {
  SCHEDULED: 'scheduled',
  ACTIVE: 'active',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled'
};

const ADMIN_ITEM = 'minecraft:nether_star';
const CHECK_INTERVAL = 200; // 10 seconds

// ==================== EVENT STORAGE ====================
class EventManager {
  constructor() {
    this.events = new Map();
    this.loadEvents();
  }

  loadEvents() {
    try {
      const eventIds = world.getDynamicProperty('event_ids');
      if (eventIds) {
        const ids = JSON.parse(eventIds);
        ids.forEach(id => {
          const eventData = world.getDynamicProperty(`event_${id}`);
          if (eventData) {
            this.events.set(id, JSON.parse(eventData));
          }
        });
      }
    } catch (error) {
      console.warn('Error loading events:', error);
    }
  }

  saveEvent(event) {
    try {
      this.events.set(event.eventId, event);
      world.setDynamicProperty(`event_${event.eventId}`, JSON.stringify(event));
      
      // Update event IDs list
      const ids = Array.from(this.events.keys());
      world.setDynamicProperty('event_ids', JSON.stringify(ids));
    } catch (error) {
      console.warn('Error saving event:', error);
    }
  }

  getEvent(eventId) {
    return this.events.get(eventId);
  }

  getAllEvents() {
    return Array.from(this.events.values());
  }

  getEventsByStatus(status) {
    return this.getAllEvents().filter(e => e.status === status);
  }

  deleteEvent(eventId) {
    this.events.delete(eventId);
    world.setDynamicProperty(`event_${eventId}`, undefined);
    
    const ids = Array.from(this.events.keys());
    world.setDynamicProperty('event_ids', JSON.stringify(ids));
  }

  generateEventId(type) {
    const timestamp = Date.now();
    return `${type}_${timestamp}`;
  }
}

const eventManager = new EventManager();

// ==================== PLAYER STATISTICS ====================
class PlayerStats {
  constructor() {
    this.stats = new Map();
    this.loadStats();
  }

  loadStats() {
    try {
      const allPlayers = world.getDynamicProperty('player_stats_list');
      if (allPlayers) {
        const playerNames = JSON.parse(allPlayers);
        playerNames.forEach(name => {
          const statsData = world.getDynamicProperty(`player_stats_${name}`);
          if (statsData) {
            this.stats.set(name, JSON.parse(statsData));
          }
        });
      }
    } catch (error) {
      console.warn('Error loading player stats:', error);
    }
  }

  getPlayerStats(playerName) {
    if (!this.stats.has(playerName)) {
      this.stats.set(playerName, {
        eventsJoined: 0,
        eventsWon: 0,
        eventsCompleted: 0,
        totalRewards: 0,
        eventTypes: {
          pvp: { joined: 0, won: 0 },
          building: { joined: 0, won: 0 },
          treasure: { joined: 0, won: 0 },
          boss: { joined: 0, won: 0 },
          race: { joined: 0, won: 0 }
        }
      });
    }
    return this.stats.get(playerName);
  }

  savePlayerStats(playerName) {
    try {
      const stats = this.getPlayerStats(playerName);
      world.setDynamicProperty(`player_stats_${playerName}`, JSON.stringify(stats));
      
      // Update player list
      const playerNames = Array.from(this.stats.keys());
      world.setDynamicProperty('player_stats_list', JSON.stringify(playerNames));
    } catch (error) {
      console.warn('Error saving player stats:', error);
    }
  }

  incrementEventJoined(playerName, eventType) {
    const stats = this.getPlayerStats(playerName);
    stats.eventsJoined++;
    if (stats.eventTypes[eventType]) {
      stats.eventTypes[eventType].joined++;
    }
    this.savePlayerStats(playerName);
  }

  incrementEventWon(playerName, eventType) {
    const stats = this.getPlayerStats(playerName);
    stats.eventsWon++;
    if (stats.eventTypes[eventType]) {
      stats.eventTypes[eventType].won++;
    }
    this.savePlayerStats(playerName);
  }

  incrementEventCompleted(playerName) {
    const stats = this.getPlayerStats(playerName);
    stats.eventsCompleted++;
    this.savePlayerStats(playerName);
  }

  addReward(playerName, rewardValue) {
    const stats = this.getPlayerStats(playerName);
    stats.totalRewards += rewardValue;
    this.savePlayerStats(playerName);
  }

  getLeaderboard(type = 'wins', limit = 10) {
    const sortedPlayers = Array.from(this.stats.entries())
      .map(([name, stats]) => ({
        name,
        value: type === 'wins' ? stats.eventsWon : stats.eventsJoined
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, limit);
    
    return sortedPlayers;
  }
}

const playerStats = new PlayerStats();

// ==================== EVENT TEMPLATES ====================
class EventTemplates {
  constructor() {
    this.templates = new Map();
    this.loadTemplates();
  }

  loadTemplates() {
    try {
      const templateIds = world.getDynamicProperty('event_template_ids');
      if (templateIds) {
        const ids = JSON.parse(templateIds);
        ids.forEach(id => {
          const templateData = world.getDynamicProperty(`event_template_${id}`);
          if (templateData) {
            this.templates.set(id, JSON.parse(templateData));
          }
        });
      }
    } catch (error) {
      console.warn('Error loading templates:', error);
    }
  }

  saveTemplate(template) {
    try {
      this.templates.set(template.templateId, template);
      world.setDynamicProperty(`event_template_${template.templateId}`, JSON.stringify(template));
      
      const ids = Array.from(this.templates.keys());
      world.setDynamicProperty('event_template_ids', JSON.stringify(ids));
    } catch (error) {
      console.warn('Error saving template:', error);
    }
  }

  getTemplate(templateId) {
    return this.templates.get(templateId);
  }

  getAllTemplates() {
    return Array.from(this.templates.values());
  }

  deleteTemplate(templateId) {
    this.templates.delete(templateId);
    world.setDynamicProperty(`event_template_${templateId}`, undefined);
    
    const ids = Array.from(this.templates.keys());
    world.setDynamicProperty('event_template_ids', JSON.stringify(ids));
  }

  createTemplateFromEvent(event, templateName) {
    const templateId = `template_${Date.now()}`;
    const template = {
      templateId,
      name: templateName,
      type: event.type,
      duration: event.duration,
      maxParticipants: event.maxParticipants,
      rewards: event.rewards,
      rules: event.rules,
      location: event.location
    };
    
    this.saveTemplate(template);
    return template;
  }

  applyTemplate(templateId, eventName, creator) {
    const template = this.getTemplate(templateId);
    if (!template) return null;
    
    const eventId = eventManager.generateEventId(template.type);
    const event = {
      eventId,
      name: eventName || template.name,
      type: template.type,
      status: EVENT_STATUS.SCHEDULED,
      createdBy: creator,
      createdAt: Date.now(),
      scheduledStart: null,
      startedAt: null,
      duration: template.duration,
      location: template.location,
      participants: [],
      maxParticipants: template.maxParticipants,
      winners: [],
      rewards: template.rewards,
      rules: template.rules,
      stats: {
        totalParticipants: 0,
        completions: 0
      }
    };
    
    eventManager.saveEvent(event);
    return event;
  }
}

const eventTemplates = new EventTemplates();

// ==================== RECURRING EVENTS ====================
class RecurringEvents {
  constructor() {
    this.recurring = new Map();
    this.loadRecurring();
  }

  loadRecurring() {
    try {
      const recurringIds = world.getDynamicProperty('recurring_event_ids');
      if (recurringIds) {
        const ids = JSON.parse(recurringIds);
        ids.forEach(id => {
          const recurringData = world.getDynamicProperty(`recurring_event_${id}`);
          if (recurringData) {
            this.recurring.set(id, JSON.parse(recurringData));
          }
        });
      }
    } catch (error) {
      console.warn('Error loading recurring events:', error);
    }
  }

  saveRecurring(recurring) {
    try {
      this.recurring.set(recurring.recurringId, recurring);
      world.setDynamicProperty(`recurring_event_${recurring.recurringId}`, JSON.stringify(recurring));
      
      const ids = Array.from(this.recurring.keys());
      world.setDynamicProperty('recurring_event_ids', JSON.stringify(ids));
    } catch (error) {
      console.warn('Error saving recurring event:', error);
    }
  }

  createRecurring(templateId, intervalMinutes, maxOccurrences = 0) {
    const recurringId = `recurring_${Date.now()}`;
    const recurring = {
      recurringId,
      templateId,
      intervalMinutes,
      maxOccurrences,
      occurrences: 0,
      nextScheduled: Date.now() + (intervalMinutes * 60 * 1000),
      lastCreated: null,
      enabled: true
    };
    
    this.saveRecurring(recurring);
    return recurring;
  }

  checkRecurringEvents() {
    const now = Date.now();
    
    this.recurring.forEach(recurring => {
      if (!recurring.enabled) return;
      if (recurring.maxOccurrences > 0 && recurring.occurrences >= recurring.maxOccurrences) return;
      
      if (now >= recurring.nextScheduled) {
        // Create new event from template
        const template = eventTemplates.getTemplate(recurring.templateId);
        if (template) {
          const event = eventTemplates.applyTemplate(recurring.templateId, template.name, 'System');
          if (event) {
            // Schedule for immediate start
            event.scheduledStart = now;
            eventManager.saveEvent(event);
            
            // Update recurring
            recurring.occurrences++;
            recurring.lastCreated = now;
            recurring.nextScheduled = now + (recurring.intervalMinutes * 60 * 1000);
            this.saveRecurring(recurring);
            
            announceToAll(`§e§l[RECURRING EVENT] §a${event.name} §7has been scheduled!`);
          }
        }
      }
    });
  }

  getAllRecurring() {
    return Array.from(this.recurring.values());
  }

  deleteRecurring(recurringId) {
    this.recurring.delete(recurringId);
    world.setDynamicProperty(`recurring_event_${recurringId}`, undefined);
    
    const ids = Array.from(this.recurring.keys());
    world.setDynamicProperty('recurring_event_ids', JSON.stringify(ids));
  }
}

const recurringEvents = new RecurringEvents();

// ==================== VOTING SYSTEM ====================
class VotingSystem {
  constructor() {
    this.votes = new Map(); // eventId -> { voterId: candidateId }
  }

  castVote(eventId, voterId, candidateId) {
    if (!this.votes.has(eventId)) {
      this.votes.set(eventId, {});
    }
    const eventVotes = this.votes.get(eventId);
    eventVotes[voterId] = candidateId;
  }

  getVotes(eventId) {
    return this.votes.get(eventId) || {};
  }

  tallyVotes(eventId) {
    const eventVotes = this.getVotes(eventId);
    const tally = {};
    
    Object.values(eventVotes).forEach(candidateId => {
      tally[candidateId] = (tally[candidateId] || 0) + 1;
    });
    
    return Object.entries(tally)
      .sort(([,a], [,b]) => b - a)
      .map(([candidateId]) => candidateId);
  }

  clearVotes(eventId) {
    this.votes.delete(eventId);
  }
}

const votingSystem = new VotingSystem();

// ==================== EVENT PERMISSIONS ====================
class PermissionManager {
  hasEventPermission(player, action) {
    // Ops have all permissions
    if (player.isOp()) return true;
    
    // Check for event_manager tag
    if (player.hasTag('event_manager')) {
      const allowedActions = ['create', 'start', 'stop', 'announce', 'schedule'];
      return allowedActions.includes(action);
    }
    
    // Check for specific permission tags
    if (player.hasTag(`event_${action}`)) return true;
    
    return false;
  }

  canManageEvent(player, event) {
    if (player.isOp()) return true;
    if (event.createdBy === player.name) return true;
    if (player.hasTag('event_manager')) return true;
    return false;
  }
}

const permissionManager = new PermissionManager();

// ==================== EVENT LOGS ====================
class EventLogger {
  constructor() {
    this.logs = [];
    this.loadLogs();
  }

  loadLogs() {
    try {
      const logsData = world.getDynamicProperty('event_logs');
      if (logsData) {
        this.logs = JSON.parse(logsData);
      }
    } catch (error) {
      console.warn('Error loading event logs:', error);
    }
  }

  saveLogs() {
    try {
      // Keep only last 1000 logs
      const recentLogs = this.logs.slice(-1000);
      world.setDynamicProperty('event_logs', JSON.stringify(recentLogs));
      this.logs = recentLogs;
    } catch (error) {
      console.warn('Error saving event logs:', error);
    }
  }

  log(eventId, action, playerName, details = '') {
    const logEntry = {
      timestamp: Date.now(),
      eventId,
      action,
      playerName,
      details
    };
    
    this.logs.push(logEntry);
    this.saveLogs();
  }

  getEventHistory(eventId) {
    return this.logs.filter(log => log.eventId === eventId);
  }

  getRecentLogs(limit = 50) {
    return this.logs.slice(-limit).reverse();
  }

  searchLogs(query) {
    return this.logs.filter(log => 
      log.eventId.includes(query) ||
      log.action.includes(query) ||
      log.playerName.includes(query) ||
      log.details.includes(query)
    );
  }
}

const eventLogger = new EventLogger();

// ==================== TEAM SYSTEM ====================
class TeamManager {
  constructor() {
    this.teams = new Map(); // eventId -> { teamId: { name, members, score } }
  }

  createTeam(eventId, teamName, captain) {
    if (!this.teams.has(eventId)) {
      this.teams.set(eventId, {});
    }
    
    const eventTeams = this.teams.get(eventId);
    const teamId = `team_${Object.keys(eventTeams).length + 1}`;
    
    eventTeams[teamId] = {
      id: teamId,
      name: teamName,
      captain: captain,
      members: [captain],
      score: 0
    };
    
    return teamId;
  }

  joinTeam(eventId, teamId, playerName) {
    const eventTeams = this.teams.get(eventId);
    if (!eventTeams || !eventTeams[teamId]) return false;
    
    // Remove from other teams first
    Object.values(eventTeams).forEach(team => {
      team.members = team.members.filter(m => m !== playerName);
    });
    
    eventTeams[teamId].members.push(playerName);
    return true;
  }

  getPlayerTeam(eventId, playerName) {
    const eventTeams = this.teams.get(eventId);
    if (!eventTeams) return null;
    
    return Object.values(eventTeams).find(team => 
      team.members.includes(playerName)
    );
  }

  getTeams(eventId) {
    return this.teams.get(eventId) || {};
  }

  addTeamScore(eventId, teamId, points) {
    const eventTeams = this.teams.get(eventId);
    if (eventTeams && eventTeams[teamId]) {
      eventTeams[teamId].score += points;
    }
  }

  getWinningTeam(eventId) {
    const eventTeams = this.teams.get(eventId);
    if (!eventTeams) return null;
    
    return Object.values(eventTeams)
      .sort((a, b) => b.score - a.score)[0];
  }

  clearTeams(eventId) {
    this.teams.delete(eventId);
  }
}

const teamManager = new TeamManager();

// ==================== MULTI-STAGE EVENTS ====================
class MultiStageManager {
  createMultiStageEvent(baseEvent, stages) {
    baseEvent.isMultiStage = true;
    baseEvent.stages = stages; // [{name, duration, qualifyCount}, ...]
    baseEvent.currentStage = 0;
    baseEvent.stageHistory = [];
    return baseEvent;
  }

  advanceStage(event) {
    if (!event.isMultiStage || event.currentStage >= event.stages.length - 1) {
      return false;
    }
    
    // Record stage completion
    event.stageHistory.push({
      stageName: event.stages[event.currentStage].name,
      completedAt: Date.now(),
      qualifiers: event.winners.slice(0, event.stages[event.currentStage].qualifyCount)
    });
    
    // Move to next stage
    event.currentStage++;
    const nextStage = event.stages[event.currentStage];
    
    // Update event for next stage
    event.duration = nextStage.duration * 60;
    event.participants = event.stageHistory[event.stageHistory.length - 1].qualifiers;
    event.winners = [];
    event.status = EVENT_STATUS.SCHEDULED;
    
    return true;
  }

  getCurrentStage(event) {
    if (!event.isMultiStage) return null;
    return event.stages[event.currentStage];
  }

  isFinalStage(event) {
    if (!event.isMultiStage) return true;
    return event.currentStage >= event.stages.length - 1;
  }
}

const multiStageManager = new MultiStageManager();

// ==================== CUSTOM EVENT TYPES ====================
class CustomEventRegistry {
  constructor() {
    this.customTypes = new Map();
  }

  registerCustomType(typeId, config) {
    this.customTypes.set(typeId, {
      typeId,
      name: config.name,
      description: config.description,
      defaultDuration: config.defaultDuration || 1800,
      defaultRewards: config.defaultRewards || { participation: 'emerald 1' },
      initHandler: config.initHandler || (() => {}),
      updateHandler: config.updateHandler || (() => {}),
      completeHandler: config.completeHandler || (() => {})
    });
  }

  getCustomType(typeId) {
    return this.customTypes.get(typeId);
  }

  getAllCustomTypes() {
    return Array.from(this.customTypes.values());
  }
}

const customEventRegistry = new CustomEventRegistry();

// Register example custom event type
customEventRegistry.registerCustomType('spleef', {
  name: 'Spleef Arena',
  description: 'Break blocks beneath opponents to make them fall',
  defaultDuration: 600,
  defaultRewards: { first: 'diamond 8', participation: 'emerald 1' }
});

// ==================== EVENT CREATION ====================
function createEvent(type, name, duration, creator) {
  const eventId = eventManager.generateEventId(type);
  
  const event = {
    eventId: eventId,
    name: name,
    type: type,
    status: EVENT_STATUS.SCHEDULED,
    createdBy: creator,
    createdAt: Date.now(),
    scheduledStart: null,
    startedAt: null,
    duration: duration * 60, // Convert minutes to seconds
    location: null,
    participants: [],
    maxParticipants: 20,
    winners: [],
    rewards: getDefaultRewards(type),
    rules: getDefaultRules(type),
    stats: {
      totalParticipants: 0,
      completions: 0
    }
  };

  eventManager.saveEvent(event);
  return event;
}

function getDefaultRewards(type) {
  const rewards = {
    pvp: { first: 'diamond 10', participation: 'emerald 2' },
    building: { first: 'diamond 15', second: 'diamond 10', third: 'diamond 5' },
    treasure: { completion: 'diamond 20' },
    boss: { first: 'diamond 12', second: 'diamond 8', third: 'diamond 5' },
    race: { first: 'diamond 10', second: 'diamond 6', third: 'diamond 3' }
  };
  return rewards[type] || { participation: 'emerald 1' };
}

function getDefaultRules(type) {
  return {
    allowItems: type !== EVENT_TYPES.PVP,
    keepInventory: true,
    naturalRegen: type !== EVENT_TYPES.PVP
  };
}

// ==================== EVENT TYPE HELPERS ====================

// Building Contest Helpers
function giveBuildingMaterials(player) {
  const buildingKit = [
    'minecraft:stone 64',
    'minecraft:oak_planks 64',
    'minecraft:glass 64',
    'minecraft:brick 64',
    'minecraft:wool 64',
    'minecraft:oak_log 64',
    'minecraft:cobblestone 64',
    'minecraft:sand 64'
  ];
  
  buildingKit.forEach(item => {
    try {
      player.runCommandAsync(`give @s ${item}`);
    } catch (e) {
      console.warn('Error giving building materials:', e);
    }
  });
  
  player.sendMessage('§a[BUILDING] §7You received building materials!');
}

// Treasure Hunt Helpers
function generateTreasureLocations(event) {
  // Generate random locations around event center or use configured locations
  const locations = [];
  const baseX = event.location?.x || 0;
  const baseY = event.location?.y || 64;
  const baseZ = event.location?.z || 0;
  const radius = event.location?.radius || 100;
  
  // Generate 3-5 treasure locations
  const count = Math.floor(Math.random() * 3) + 3;
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count;
    const distance = radius * 0.7;
    locations.push({
      x: Math.floor(baseX + Math.cos(angle) * distance),
      y: baseY,
      z: Math.floor(baseZ + Math.sin(angle) * distance),
      dimension: event.location?.dimension || 'overworld'
    });
  }
  
  return locations;
}

function placeTreasureChests(event) {
  if (!event.treasureLocations) return;
  
  event.treasureLocations.forEach((loc, index) => {
    const dim = world.getDimension(loc.dimension);
    try {
      // Place chest
      dim.runCommandAsync(`setblock ${loc.x} ${loc.y} ${loc.z} minecraft:chest`);
      // Fill with loot
      dim.runCommandAsync(`loot insert ${loc.x} ${loc.y} ${loc.z} loot chests/simple_dungeon`);
    } catch (e) {
      console.warn('Error placing treasure chest:', e);
    }
  });
}

function removeTreasureChests(event) {
  if (!event.treasureLocations) return;
  
  event.treasureLocations.forEach(loc => {
    const dim = world.getDimension(loc.dimension);
    try {
      dim.runCommandAsync(`setblock ${loc.x} ${loc.y} ${loc.z} minecraft:air`);
    } catch (e) {
      console.warn('Error removing treasure chest:', e);
    }
  });
}

function checkTreasureFound(player, event) {
  if (!event.treasureLocations || event.status !== EVENT_STATUS.ACTIVE) return;
  
  const playerLoc = player.location;
  const playerDim = player.dimension.id;
  
  event.treasureLocations.forEach((loc, index) => {
    if (playerDim !== loc.dimension) return;
    
    const distance = Math.sqrt(
      Math.pow(playerLoc.x - loc.x, 2) +
      Math.pow(playerLoc.y - loc.y, 2) +
      Math.pow(playerLoc.z - loc.z, 2)
    );
    
    // If player is within 2 blocks of treasure and hasn't been found yet
    if (distance < 2 && !event.treasureFound[`treasure_${index}`]) {
      event.treasureFound[`treasure_${index}`] = player.name;
      eventManager.saveEvent(event);
      
      announceToAll(`§e§l[TREASURE HUNT] §a${player.name} §7found a treasure!`);
      player.sendMessage('§a§l[TREASURE] §7You found it! Check the chest for your reward!');
      
      // Check if all treasures found
      if (Object.keys(event.treasureFound).length >= event.treasureLocations.length) {
        stopEvent(event.eventId);
      }
    }
  });
}

// Boss Battle Helpers
function spawnBossMob(event) {
  if (!event.location) return;
  
  const dim = world.getDimension(event.location.dimension || 'overworld');
  const bossType = 'minecraft:wither'; // or ravager, warden, etc.
  
  try {
    // Spawn boss at event location
    const spawnCommand = `summon ${bossType} ${event.location.x} ${event.location.y + 2} ${event.location.z}`;
    dim.runCommandAsync(spawnCommand);
    
    // Store boss info
    event.bossSpawned = true;
    event.bossLocation = event.location;
    eventManager.saveEvent(event);
  } catch (e) {
    console.warn('Error spawning boss:', e);
  }
}

function trackBossDamage(player, event, damage) {
  if (event.status !== EVENT_STATUS.ACTIVE || !event.participants.includes(player.name)) return;
  
  if (!event.damageDealt[player.name]) {
    event.damageDealt[player.name] = 0;
  }
  
  event.damageDealt[player.name] += damage;
  eventManager.saveEvent(event);
}

// Race Event Helpers
function checkRaceCheckpoint(player, event) {
  if (event.status !== EVENT_STATUS.ACTIVE || !event.checkpoints || event.checkpoints.length === 0) return;
  
  const playerLoc = player.location;
  const playerProgress = event.checkpointProgress[player.name] || 0;
  
  // Check if player reached next checkpoint
  if (playerProgress < event.checkpoints.length) {
    const checkpoint = event.checkpoints[playerProgress];
    const distance = Math.sqrt(
      Math.pow(playerLoc.x - checkpoint.x, 2) +
      Math.pow(playerLoc.y - checkpoint.y, 2) +
      Math.pow(playerLoc.z - checkpoint.z, 2)
    );
    
    if (distance < 3) {
      event.checkpointProgress[player.name] = playerProgress + 1;
      player.sendMessage(`§a[RACE] §7Checkpoint ${playerProgress + 1}/${event.checkpoints.length}!`);
      
      // Check if finished
      if (event.checkpointProgress[player.name] >= event.checkpoints.length) {
        const finishTime = Date.now() - event.startedAt;
        event.completionTimes[player.name] = finishTime;
        const seconds = (finishTime / 1000).toFixed(2);
        
        announceToAll(`§a§l[RACE] §e${player.name} §7finished in §a${seconds}s§7!`);
        player.sendMessage(`§a§l[RACE] §7You finished! Time: §a${seconds}s`);
      }
      
      eventManager.saveEvent(event);
    }
  }
}

// ==================== EVENT LIFECYCLE ====================
function startEvent(eventId) {
  const event = eventManager.getEvent(eventId);
  if (!event || event.status === EVENT_STATUS.ACTIVE) {
    return false;
  }

  event.status = EVENT_STATUS.ACTIVE;
  event.startedAt = Date.now();
  eventManager.saveEvent(event);
  
  // Log event start
  eventLogger.log(eventId, 'started', 'System', `${event.name} has started`);

  announceToAll(`§a§l[EVENT] §r§e${event.name} has started!`);
  announceToAll(`§7Type: ${event.type} | Duration: ${Math.floor(event.duration / 60)} minutes`);
  
  // Notify participants
  event.participants.forEach(playerName => {
    const player = getPlayerByName(playerName);
    if (player) {
      player.sendMessage(`§a§l[EVENT] §r§aYou are participating in: ${event.name}`);
    }
  });

  // Initialize event-specific logic
  initializeEventLogic(event);
  
  return true;
}

function stopEvent(eventId, cancelled = false) {
  const event = eventManager.getEvent(eventId);
  if (!event) return false;

  event.status = cancelled ? EVENT_STATUS.CANCELLED : EVENT_STATUS.COMPLETED;
  eventManager.saveEvent(event);
  
  // Log event completion
  eventLogger.log(eventId, cancelled ? 'cancelled' : 'completed', 'System', 
    `${event.name} ${cancelled ? 'was cancelled' : 'has ended'}`);

  if (cancelled) {
    announceToAll(`§c§l[EVENT] §r§c${event.name} has been cancelled.`);
  } else {
    announceToAll(`§a§l[EVENT] §r§e${event.name} has ended!`);
    
    // Handle multi-stage events
    if (event.isMultiStage && !multiStageManager.isFinalStage(event)) {
      determineWinners(event);
      if (multiStageManager.advanceStage(event)) {
        const nextStage = multiStageManager.getCurrentStage(event);
        announceToAll(`§e§l[MULTI-STAGE] §7Advancing to: §e${nextStage.name}§7!`);
        announceToAll(`§7Qualifiers: ${event.participants.join(', ')}`);
        eventManager.saveEvent(event);
        return true;
      }
    }
    
    determineWinners(event);
    distributeRewards(event);
  }

  cleanupEvent(event);
  return true;
}

function initializeEventLogic(event) {
  // Event-specific initialization
  switch(event.type) {
    case EVENT_TYPES.PVP:
      // Set up PvP arena tracking
      event.killCounts = {};
      event.participants.forEach(p => event.killCounts[p] = 0);
      break;
      
    case EVENT_TYPES.BUILDING:
      // Give building materials to all participants
      event.buildTimes = {};
      event.participants.forEach(playerName => {
        const player = getPlayerByName(playerName);
        if (player) {
          giveBuildingMaterials(player);
          event.buildTimes[playerName] = Date.now();
        }
      });
      announceToAll(`§e[BUILDING CONTEST] §7You have ${Math.floor(event.duration / 60)} minutes to build!`);
      break;
      
    case EVENT_TYPES.TREASURE:
      // Place treasure chests at configured or random locations
      if (!event.treasureLocations) {
        event.treasureLocations = generateTreasureLocations(event);
      }
      event.treasureFound = {};
      placeTreasureChests(event);
      announceToAll(`§e[TREASURE HUNT] §7${event.treasureLocations.length} treasure(s) hidden! Find them first!`);
      break;
      
    case EVENT_TYPES.BOSS:
      // Spawn boss mob and track damage
      event.damageDealt = {};
      event.participants.forEach(p => event.damageDealt[p] = 0);
      spawnBossMob(event);
      announceToAll(`§c[BOSS BATTLE] §7A powerful boss has appeared! Defeat it together!`);
      break;
      
    case EVENT_TYPES.RACE:
      // Set up checkpoints and teleport to start
      if (!event.checkpoints) {
        event.checkpoints = [];
      }
      event.completionTimes = {};
      event.checkpointProgress = {};
      event.participants.forEach(p => event.checkpointProgress[p] = 0);
      
      // Teleport participants to start line if location set
      if (event.location) {
        event.participants.forEach(playerName => {
          const player = getPlayerByName(playerName);
          if (player) {
            player.teleport(event.location, {
              dimension: world.getDimension(event.location.dimension || 'overworld')
            });
          }
        });
      }
      announceToAll(`§a[RACE] §7Go! Complete the course as fast as possible!`);
      break;
  }
  eventManager.saveEvent(event);
}

function determineWinners(event) {
  switch(event.type) {
    case EVENT_TYPES.PVP:
      // Sort by kill count
      const sorted = Object.entries(event.killCounts || {})
        .sort(([,a], [,b]) => b - a);
      event.winners = sorted.slice(0, 3).map(([name]) => name);
      break;
      
    case EVENT_TYPES.BUILDING:
      // Winners determined by admin via voting or manual selection
      // No automatic winner determination
      announceToAll(`§e[BUILDING CONTEST] §7Builds complete! Admin will judge winners.`);
      break;
      
    case EVENT_TYPES.TREASURE:
      // Winners are those who found treasures (already tracked)
      event.winners = Object.keys(event.treasureFound || {});
      break;
      
    case EVENT_TYPES.BOSS:
      // Sort by damage dealt
      const damageSorted = Object.entries(event.damageDealt || {})
        .filter(([,dmg]) => dmg > 0)
        .sort(([,a], [,b]) => b - a);
      event.winners = damageSorted.slice(0, 3).map(([name]) => name);
      break;
      
    case EVENT_TYPES.RACE:
      // Sort by completion time (fastest first)
      const timeSorted = Object.entries(event.completionTimes || {})
        .filter(([,time]) => time > 0)
        .sort(([,a], [,b]) => a - b);
      event.winners = timeSorted.slice(0, 3).map(([name]) => name);
      break;
      
    default:
      // Manual winner selection required
      break;
  }
  eventManager.saveEvent(event);
}

function distributeRewards(event) {
  // Give rewards to winners
  const placements = ['first', 'second', 'third'];
  
  event.winners.forEach((playerName, index) => {
    if (index < placements.length) {
      const placement = placements[index];
      const reward = event.rewards[placement];
      
      if (reward) {
        const player = getPlayerByName(playerName);
        if (player) {
          const rewardValue = giveReward(player, reward);
          player.sendMessage(`§a§l[EVENT] §r§aYou won ${placement} place! Reward: ${reward}`);
          
          // Track statistics
          if (index === 0) {
            playerStats.incrementEventWon(playerName, event.type);
          }
          playerStats.addReward(playerName, rewardValue);
        }
      }
    }
  });

  // Give participation rewards
  if (event.rewards.participation) {
    event.participants.forEach(playerName => {
      if (!event.winners.includes(playerName)) {
        const player = getPlayerByName(playerName);
        if (player) {
          const rewardValue = giveReward(player, event.rewards.participation);
          player.sendMessage(`§e§l[EVENT] §r§eParticipation reward: ${event.rewards.participation}`);
          playerStats.addReward(playerName, rewardValue);
        }
      }
      // Mark event as completed for all participants
      playerStats.incrementEventCompleted(playerName);
    });
  }
}

function giveReward(player, rewardString) {
  try {
    const [itemType, amount] = rewardString.split(' ');
    const itemId = itemType.includes(':') ? itemType : `minecraft:${itemType}`;
    const rewardAmount = parseInt(amount) || 1;
    player.runCommandAsync(`give @s ${itemId} ${rewardAmount}`);
    
    // Return numerical value for tracking (diamonds = 10, emeralds = 5, etc.)
    const valueMap = { diamond: 10, emerald: 5, gold_ingot: 2, iron_ingot: 1 };
    const baseItem = itemType.replace('minecraft:', '');
    const unitValue = valueMap[baseItem] || 1;
    return unitValue * rewardAmount;
  } catch (error) {
    console.warn('Error giving reward:', error);
    return 0;
  }
}

function cleanupEvent(event) {
  // Event-specific cleanup
  switch(event.type) {
    case EVENT_TYPES.TREASURE:
      // Remove treasure chests
      removeTreasureChests(event);
      break;
      
    case EVENT_TYPES.BOSS:
      // Remove boss mob if still alive
      if (event.bossEntity) {
        try {
          event.bossEntity.kill();
        } catch (e) {
          // Boss already dead or invalid
        }
      }
      break;
      
    case EVENT_TYPES.BUILDING:
      // No cleanup needed for building contests
      break;
      
    case EVENT_TYPES.RACE:
      // No cleanup needed for races
      break;
  }
}

// ==================== PLAYER MANAGEMENT ====================
function joinEvent(player, eventId) {
  const event = eventManager.getEvent(eventId);
  
  if (!event) {
    player.sendMessage('§c[EVENT] Event not found.');
    return false;
  }

  if (event.status === EVENT_STATUS.COMPLETED || event.status === EVENT_STATUS.CANCELLED) {
    player.sendMessage('§c[EVENT] This event has ended.');
    return false;
  }

  if (event.participants.includes(player.name)) {
    player.sendMessage('§e[EVENT] You are already in this event.');
    return false;
  }

  if (event.participants.length >= event.maxParticipants) {
    player.sendMessage('§c[EVENT] This event is full.');
    return false;
  }

  event.participants.push(player.name);
  event.stats.totalParticipants++;
  eventManager.saveEvent(event);
  
  // Track player statistics
  playerStats.incrementEventJoined(player.name, event.type);
  
  // Log join
  eventLogger.log(event.eventId, 'player_joined', player.name, `Joined ${event.name}`);

  player.sendMessage(`§a[EVENT] You joined: ${event.name}`);
  announceToAll(`§e${player.name} joined ${event.name} (${event.participants.length}/${event.maxParticipants})`);
  
  return true;
}

function leaveEvent(player, eventId) {
  const event = eventManager.getEvent(eventId);
  
  if (!event) {
    player.sendMessage('§c[EVENT] Event not found.');
    return false;
  }

  if (event.status === EVENT_STATUS.ACTIVE) {
    player.sendMessage('§c[EVENT] Cannot leave active event.');
    return false;
  }

  const index = event.participants.indexOf(player.name);
  if (index === -1) {
    player.sendMessage('§e[EVENT] You are not in this event.');
    return false;
  }

  event.participants.splice(index, 1);
  eventManager.saveEvent(event);

  player.sendMessage(`§e[EVENT] You left: ${event.name}`);
  return true;
}

// ==================== ADMIN UI ====================
function showAdminUI(player) {
  const form = new ActionFormData()
    .title('§l§6Event Manager')
    .body('§7Manage server events')
    .button('§2Create New Event\n§7Start planning an event')
    .button('§eActive Events\n§7Manage running events')
    .button('§bScheduled Events\n§7View upcoming events')
    .button('§aEvent List\n§7View all events')
    .button('§cDelete Event\n§7Remove an event');

  form.show(player).then(response => {
    if (response.canceled) return;

    switch(response.selection) {
      case 0: showCreateEventUI(player); break;
      case 1: showActiveEventsUI(player); break;
      case 2: showScheduledEventsUI(player); break;
      case 3: showEventListUI(player); break;
      case 4: showDeleteEventUI(player); break;
    }
  });
}

function showCreateEventUI(player) {
  const form = new ModalFormData()
    .title('§l§2Create Event')
    .dropdown('Event Type', [
      'PvP Arena',
      'Building Contest',
      'Treasure Hunt',
      'Boss Battle',
      'Race Event'
    ], 0)
    .textField('Event Name', 'Epic Battle')
    .slider('Duration (minutes)', 5, 120, 1, 30)
    .slider('Max Participants', 5, 50, 1, 20);

  form.show(player).then(response => {
    if (response.canceled) return;

    const types = ['pvp', 'building', 'treasure', 'boss', 'race'];
    const type = types[response.formValues[0]];
    const name = response.formValues[1] || 'Unnamed Event';
    const duration = response.formValues[2];
    const maxParticipants = response.formValues[3];

    const event = createEvent(type, name, duration, player.name);
    event.maxParticipants = maxParticipants;
    eventManager.saveEvent(event);

    player.sendMessage(`§a[EVENT] Created: ${name} (ID: ${event.eventId})`);
    player.sendMessage(`§7Type: ${type} | Duration: ${duration} min | Max: ${maxParticipants} players`);
    
    // Ask if they want to schedule it
    showSchedulePromptUI(player, event.eventId);
  });
}

function showSchedulePromptUI(player, eventId) {
  const form = new ActionFormData()
    .title('§l§bSchedule Event')
    .body('When should this event start?')
    .button('§aStart Now')
    .button('§eSchedule for Later')
    .button('§7Leave Unscheduled');

  form.show(player).then(response => {
    if (response.canceled) return;

    if (response.selection === 0) {
      startEvent(eventId);
      player.sendMessage('§a[EVENT] Event started!');
    } else if (response.selection === 1) {
      showScheduleTimeUI(player, eventId);
    }
  });
}

function showScheduleTimeUI(player, eventId) {
  const form = new ModalFormData()
    .title('§l§eSchedule Event')
    .slider('Start in (minutes)', 1, 240, 1, 30);

  form.show(player).then(response => {
    if (response.canceled) return;

    const delayMinutes = response.formValues[0];
    const event = eventManager.getEvent(eventId);
    event.scheduledStart = Date.now() + (delayMinutes * 60 * 1000);
    event.warningGiven = false;
    eventManager.saveEvent(event);

    player.sendMessage(`§a[EVENT] Scheduled for ${delayMinutes} minutes from now`);
    announceToAll(`§e§l[EVENT] §r§e${event.name} scheduled for ${delayMinutes} minutes!`);
    announceToAll(`§7Join with: /scriptevent event:join ${event.eventId}`);
  });
}

function showActiveEventsUI(player) {
  const activeEvents = eventManager.getEventsByStatus(EVENT_STATUS.ACTIVE);
  
  if (activeEvents.length === 0) {
    player.sendMessage('§e[EVENT] No active events.');
    return;
  }

  const form = new ActionFormData()
    .title('§l§eActive Events')
    .body('§7Select an event to manage');

  activeEvents.forEach(event => {
    const timeLeft = Math.floor((event.duration - (Date.now() - event.startedAt) / 1000) / 60);
    form.button(`§e${event.name}\n§7${event.participants.length} players | ${timeLeft} min left`);
  });

  form.button('§cBack');

  form.show(player).then(response => {
    if (response.canceled) return;
    if (response.selection === activeEvents.length) {
      showAdminUI(player);
      return;
    }

    const event = activeEvents[response.selection];
    showEventManageUI(player, event.eventId);
  });
}

function showScheduledEventsUI(player) {
  const scheduledEvents = eventManager.getEventsByStatus(EVENT_STATUS.SCHEDULED)
    .filter(e => e.scheduledStart !== null);
  
  if (scheduledEvents.length === 0) {
    player.sendMessage('§e[EVENT] No scheduled events.');
    return;
  }

  let message = '§e§l[Scheduled Events]\n';
  scheduledEvents.forEach(event => {
    const minutesUntil = Math.floor((event.scheduledStart - Date.now()) / 60000);
    message += `§7- §e${event.name} §7(in ${minutesUntil} min)\n`;
  });
  
  player.sendMessage(message);
}

function showEventListUI(player) {
  const events = eventManager.getAllEvents();
  
  if (events.length === 0) {
    player.sendMessage('§e[EVENT] No events found.');
    return;
  }

  let message = '§e§l[All Events]\n';
  events.forEach(event => {
    const statusColor = event.status === 'active' ? '§a' : 
                        event.status === 'scheduled' ? '§e' : '§7';
    message += `${statusColor}[${event.status.toUpperCase()}] §e${event.name} §7(${event.eventId})\n`;
  });
  
  player.sendMessage(message);
}

function showDeleteEventUI(player) {
  const events = eventManager.getAllEvents();
  
  if (events.length === 0) {
    player.sendMessage('§e[EVENT] No events to delete.');
    return;
  }

  const form = new ActionFormData()
    .title('§l§cDelete Event')
    .body('§7Select an event to delete');

  events.forEach(event => {
    form.button(`§c${event.name}\n§7${event.status} | ${event.eventId}`);
  });

  form.button('§7Cancel');

  form.show(player).then(response => {
    if (response.canceled || response.selection === events.length) return;

    const event = events[response.selection];
    
    // Confirm deletion
    const confirmForm = new MessageFormData()
      .title('§l§cConfirm Delete')
      .body(`§7Delete §c${event.name}§7?\n\nThis cannot be undone.`)
      .button1('§aCancel')
      .button2('§cDelete');

    confirmForm.show(player).then(confirmResponse => {
      if (confirmResponse.canceled || confirmResponse.selection === 0) return;

      eventManager.deleteEvent(event.eventId);
      player.sendMessage(`§c[EVENT] Deleted: ${event.name}`);
    });
  });
}

function showEventManageUI(player, eventId) {
  const event = eventManager.getEvent(eventId);
  
  const form = new ActionFormData()
    .title(`§l§e${event.name}`)
    .body(`§7Status: ${event.status}\n§7Participants: ${event.participants.length}/${event.maxParticipants}`)
    .button('§cStop Event')
    .button('§bView Participants')
    .button('§aSet Winners')
    .button('§eAnnounce')
    .button('§7Back');

  form.show(player).then(response => {
    if (response.canceled) return;

    switch(response.selection) {
      case 0:
        stopEvent(eventId);
        player.sendMessage('§c[EVENT] Event stopped.');
        break;
      case 1:
        showParticipantsUI(player, eventId);
        break;
      case 2:
        player.sendMessage('§e[EVENT] Use /scriptevent event:winners to set winners');
        break;
      case 3:
        announceEvent(event);
        player.sendMessage('§a[EVENT] Event announced!');
        break;
      case 4:
        showAdminUI(player);
        break;
    }
  });
}

function showParticipantsUI(player, eventId) {
  const event = eventManager.getEvent(eventId);
  
  let message = `§e§l[${event.name} Participants]\n`;
  if (event.participants.length === 0) {
    message += '§7No participants yet.';
  } else {
    event.participants.forEach((name, index) => {
      message += `§7${index + 1}. §e${name}\n`;
    });
  }
  
  player.sendMessage(message);
}

// ==================== ANNOUNCEMENTS ====================
function announceEvent(event) {
  announceToAll(`§e§l[EVENT ANNOUNCEMENT]`);
  announceToAll(`§a${event.name} §7(${event.type})`);
  announceToAll(`§7Duration: ${Math.floor(event.duration / 60)} minutes`);
  announceToAll(`§7Participants: ${event.participants.length}/${event.maxParticipants}`);
  announceToAll(`§7Join with: §e/scriptevent event:join ${event.eventId}`);
}

function announceEventSoon(event) {
  announceToAll(`§e§l[EVENT REMINDER]`);
  announceToAll(`§a${event.name} §7starts in §e5 minutes§7!`);
  announceToAll(`§7Join now: §e/scriptevent event:join ${event.eventId}`);
  event.warningGiven = true;
  eventManager.saveEvent(event);
}

function announceToAll(message) {
  world.getAllPlayers().forEach(player => {
    player.sendMessage(message);
  });
}

// ==================== EVENT BOOK ====================
function generateEventBook(player) {
  const activeEvents = eventManager.getEventsByStatus(EVENT_STATUS.ACTIVE);
  const scheduledEvents = eventManager.getEventsByStatus(EVENT_STATUS.SCHEDULED)
    .filter(e => e.scheduledStart !== null)
    .sort((a, b) => a.scheduledStart - b.scheduledStart);
  
  const stats = playerStats.getPlayerStats(player.name);
  
  let bookPages = [];
  
  // Page 1: Title and Active Events
  let page1 = '§l§6Server Events§r\n\n';
  page1 += '§l§eACTIVE EVENTS:§r\n';
  if (activeEvents.length === 0) {
    page1 += '§7None active\n';
  } else {
    activeEvents.forEach(event => {
      page1 += `§a• ${event.name}§r\n`;
      page1 += `  §7${event.participants.length}/${event.maxParticipants} players\n`;
      page1 += `  §7ID: ${event.eventId}\n`;
    });
  }
  bookPages.push(page1);
  
  // Page 2: Upcoming Events
  let page2 = '§l§eUPCOMING EVENTS:§r\n\n';
  if (scheduledEvents.length === 0) {
    page2 += '§7None scheduled\n';
  } else {
    scheduledEvents.slice(0, 5).forEach(event => {
      const minutesUntil = Math.floor((event.scheduledStart - Date.now()) / 60000);
      page2 += `§e• ${event.name}§r\n`;
      page2 += `  §7in ${minutesUntil} min\n`;
      page2 += `  §7Type: ${event.type}\n`;
    });
  }
  bookPages.push(page2);
  
  // Page 3: Player Stats
  let page3 = `§l§6YOUR STATS§r\n\n`;
  page3 += `§7Events Joined: §e${stats.eventsJoined}§r\n`;
  page3 += `§7Events Won: §a${stats.eventsWon}§r\n`;
  page3 += `§7Events Completed: §b${stats.eventsCompleted}§r\n`;
  page3 += `§7Total Rewards: §6${stats.totalRewards}§r\n\n`;
  page3 += '§l§7By Type:§r\n';
  Object.entries(stats.eventTypes).forEach(([type, typeStats]) => {
    if (typeStats.joined > 0) {
      page3 += `§7${type}: ${typeStats.won}/${typeStats.joined}\n`;
    }
  });
  bookPages.push(page3);
  
  // Page 4: Commands
  let page4 = '§l§6COMMANDS§r\n\n';
  page4 += '§e/scriptevent event:join <id>§r\n';
  page4 += '§7Join an event\n\n';
  page4 += '§e/scriptevent event:leave <id>§r\n';
  page4 += '§7Leave an event\n\n';
  page4 += '§e/scriptevent event:info <id>§r\n';
  page4 += '§7View event details\n\n';
  page4 += '§e/scriptevent event:list§r\n';
  page4 += '§7List all events\n';
  bookPages.push(page4);
  
  // Send book info as messages (Bedrock book commands are complex)
  player.sendMessage('§6§l===== SERVER EVENTS =====§r');
  bookPages.forEach((page, index) => {
    player.sendMessage(`§7--- Page ${index + 1} ---§r`);
    player.sendMessage(page);
  });
  player.sendMessage('§6§l========================§r');
}

// ==================== LEADERBOARDS ====================
function showLeaderboard(player, type = 'wins') {
  const leaderboard = playerStats.getLeaderboard(type, 10);
  
  player.sendMessage(`§6§l===== ${type.toUpperCase()} LEADERBOARD =====§r`);
  leaderboard.forEach((entry, index) => {
    const medal = index === 0 ? '§6🥇' : index === 1 ? '§7🥈' : index === 2 ? '§c🥉' : '  ';
    player.sendMessage(`${medal} §e${index + 1}. §f${entry.name} §7- §a${entry.value}§r`);
  });
  player.sendMessage('§6§l=============================§r');
}

// ==================== SCHEDULER ====================
function checkScheduledEvents() {
  const now = Date.now();
  const events = eventManager.getEventsByStatus(EVENT_STATUS.SCHEDULED);
  
  events.forEach(event => {
    if (!event.scheduledStart) return;
    
    // Start event if time reached
    if (event.scheduledStart <= now) {
      startEvent(event.eventId);
    }
    
    // 5-minute warning
    const timeUntil = event.scheduledStart - now;
    if (timeUntil <= 300000 && timeUntil > 290000 && !event.warningGiven) {
      announceEventSoon(event);
    }
  });
  
  // Auto-stop expired active events
  const activeEvents = eventManager.getEventsByStatus(EVENT_STATUS.ACTIVE);
  activeEvents.forEach(event => {
    if (event.startedAt) {
      const elapsed = (now - event.startedAt) / 1000;
      if (elapsed >= event.duration) {
        stopEvent(event.eventId);
      }
    }
  });
  
  // Check recurring events
  recurringEvents.checkRecurringEvents();
}

function monitorActiveEvents() {
  const activeEvents = eventManager.getEventsByStatus(EVENT_STATUS.ACTIVE);
  
  activeEvents.forEach(event => {
    // Monitor treasure hunts
    if (event.type === EVENT_TYPES.TREASURE) {
      event.participants.forEach(playerName => {
        const player = getPlayerByName(playerName);
        if (player) {
          checkTreasureFound(player, event);
        }
      });
    }
    
    // Monitor race checkpoints
    if (event.type === EVENT_TYPES.RACE) {
      event.participants.forEach(playerName => {
        const player = getPlayerByName(playerName);
        if (player) {
          checkRaceCheckpoint(player, event);
        }
      });
    }
  });
}

// ==================== SCRIPT EVENTS ====================
function handleScriptEvent(event) {
  const { id, message } = event;
  const player = event.sourceEntity;
  
  if (!id.startsWith('event:')) return;
  
  const command = id.substring(6); // Remove 'event:' prefix
  const args = message ? message.split(' ') : [];
  
  // Check permissions for admin commands
  const adminCommands = ['create', 'start', 'stop', 'schedule', 'delete', 'announce', 'winners'];
  if (adminCommands.includes(command)) {
    if (!permissionManager.hasEventPermission(player, command)) {
      player.sendMessage('§c[EVENT] You do not have permission for this command.');
      return;
    }
  }
  
  switch(command) {
    case 'create':
      if (args.length < 3) {
        player.sendMessage('§c[EVENT] Usage: /scriptevent event:create <type> <name> <duration_min>');
        return;
      }
      const type = args[0];
      const name = args.slice(1, -1).join(' ');
      const duration = parseInt(args[args.length - 1]);
      const newEvent = createEvent(type, name, duration, player.name);
      player.sendMessage(`§a[EVENT] Created: ${name} (${newEvent.eventId})`);
      break;
      
    case 'start':
      if (args.length < 1) {
        player.sendMessage('§c[EVENT] Usage: /scriptevent event:start <event_id>');
        return;
      }
      if (startEvent(args[0])) {
        player.sendMessage('§a[EVENT] Event started!');
      } else {
        player.sendMessage('§c[EVENT] Failed to start event.');
      }
      break;
      
    case 'stop':
      if (args.length < 1) {
        player.sendMessage('§c[EVENT] Usage: /scriptevent event:stop <event_id>');
        return;
      }
      if (stopEvent(args[0])) {
        player.sendMessage('§a[EVENT] Event stopped.');
      } else {
        player.sendMessage('§c[EVENT] Failed to stop event.');
      }
      break;
      
    case 'schedule':
      if (args.length < 2) {
        player.sendMessage('§c[EVENT] Usage: /scriptevent event:schedule <event_id> <delay_minutes>');
        return;
      }
      const scheduleEvent = eventManager.getEvent(args[0]);
      if (scheduleEvent) {
        const delay = parseInt(args[1]);
        scheduleEvent.scheduledStart = Date.now() + (delay * 60 * 1000);
        scheduleEvent.warningGiven = false;
        eventManager.saveEvent(scheduleEvent);
        player.sendMessage(`§a[EVENT] Scheduled for ${delay} minutes from now.`);
        announceEvent(scheduleEvent);
      } else {
        player.sendMessage('§c[EVENT] Event not found.');
      }
      break;
      
    case 'delete':
      if (args.length < 1) {
        player.sendMessage('§c[EVENT] Usage: /scriptevent event:delete <event_id>');
        return;
      }
      eventManager.deleteEvent(args[0]);
      player.sendMessage('§a[EVENT] Event deleted.');
      break;
      
    case 'list':
      showEventListUI(player);
      break;
      
    case 'announce':
      if (args.length < 1) {
        player.sendMessage('§c[EVENT] Usage: /scriptevent event:announce <event_id>');
        return;
      }
      const announceEv = eventManager.getEvent(args[0]);
      if (announceEv) {
        announceEvent(announceEv);
        player.sendMessage('§a[EVENT] Event announced!');
      } else {
        player.sendMessage('§c[EVENT] Event not found.');
      }
      break;
      
    case 'join':
      if (args.length < 1) {
        player.sendMessage('§c[EVENT] Usage: /scriptevent event:join <event_id>');
        return;
      }
      joinEvent(player, args[0]);
      break;
      
    case 'leave':
      if (args.length < 1) {
        player.sendMessage('§c[EVENT] Usage: /scriptevent event:leave <event_id>');
        return;
      }
      leaveEvent(player, args[0]);
      break;
      
    case 'info':
      if (args.length < 1) {
        player.sendMessage('§c[EVENT] Usage: /scriptevent event:info <event_id>');
        return;
      }
      const infoEvent = eventManager.getEvent(args[0]);
      if (infoEvent) {
        player.sendMessage(`§e§l[Event Info]`);
        player.sendMessage(`§7Name: §e${infoEvent.name}`);
        player.sendMessage(`§7Type: §e${infoEvent.type}`);
        player.sendMessage(`§7Status: §e${infoEvent.status}`);
        player.sendMessage(`§7Participants: §e${infoEvent.participants.length}/${infoEvent.maxParticipants}`);
        player.sendMessage(`§7Duration: §e${Math.floor(infoEvent.duration / 60)} minutes`);
      } else {
        player.sendMessage('§c[EVENT] Event not found.');
      }
      break;
      
    case 'stats':
      const targetPlayer = args.length > 0 ? args[0] : player.name;
      const allEvents = eventManager.getAllEvents();
      const participated = allEvents.filter(e => e.participants.includes(targetPlayer)).length;
      const won = allEvents.filter(e => e.winners && e.winners.includes(targetPlayer)).length;
      
      player.sendMessage(`§e§l[Event Stats: ${targetPlayer}]`);
      player.sendMessage(`§7Events Joined: §e${participated}`);
      player.sendMessage(`§7Events Won: §e${won}`);
      break;
      
    case 'book':
      generateEventBook(player);
      break;
      
    case 'leaderboard':
      const lbType = args.length > 0 ? args[0] : 'wins';
      showLeaderboard(player, lbType);
      break;
      
    case 'template:save':
      if (args.length < 2 || !player.isOp()) {
        player.sendMessage('§c[EVENT] Usage: /scriptevent event:template:save <event_id> <template_name>');
        return;
      }
      const templateEvent = eventManager.getEvent(args[0]);
      if (templateEvent) {
        const templateName = args.slice(1).join(' ');
        const template = eventTemplates.createTemplateFromEvent(templateEvent, templateName);
        player.sendMessage(`§a[EVENT] Template '${templateName}' saved!`);
      } else {
        player.sendMessage('§c[EVENT] Event not found.');
      }
      break;
      
    case 'template:apply':
      if (args.length < 2 || !player.isOp()) {
        player.sendMessage('§c[EVENT] Usage: /scriptevent event:template:apply <template_id> <event_name>');
        return;
      }
      const eventName = args.slice(1).join(' ');
      const newEvent = eventTemplates.applyTemplate(args[0], eventName, player.name);
      if (newEvent) {
        player.sendMessage(`§a[EVENT] Created '${newEvent.name}' from template (${newEvent.eventId})`);
      } else {
        player.sendMessage('§c[EVENT] Template not found.');
      }
      break;
      
    case 'template:list':
      const templates = eventTemplates.getAllTemplates();
      if (templates.length === 0) {
        player.sendMessage('§e[EVENT] No templates saved.');
      } else {
        player.sendMessage('§e§l[Event Templates]');
        templates.forEach(t => {
          player.sendMessage(`§7- §e${t.name} §7(${t.templateId}) - ${t.type}`);
        });
      }
      break;
      
    case 'recurring:create':
      if (args.length < 2 || !player.isOp()) {
        player.sendMessage('§c[EVENT] Usage: /scriptevent event:recurring:create <template_id> <interval_minutes> [max_occurrences]');
        return;
      }
      const intervalMinutes = parseInt(args[1]);
      const maxOccurrences = args.length > 2 ? parseInt(args[2]) : 0;
      const recurring = recurringEvents.createRecurring(args[0], intervalMinutes, maxOccurrences);
      player.sendMessage(`§a[EVENT] Recurring event created! ID: ${recurring.recurringId}`);
      player.sendMessage(`§7Will repeat every ${intervalMinutes} minutes`);
      break;
      
    case 'recurring:list':
      const recurringList = recurringEvents.getAllRecurring();
      if (recurringList.length === 0) {
        player.sendMessage('§e[EVENT] No recurring events.');
      } else {
        player.sendMessage('§e§l[Recurring Events]');
        recurringList.forEach(r => {
          const template = eventTemplates.getTemplate(r.templateId);
          const nextIn = Math.floor((r.nextScheduled - Date.now()) / 60000);
          player.sendMessage(`§7- §e${template?.name || r.recurringId} §7(every ${r.intervalMinutes}m, next in ${nextIn}m)`);
        });
      }
      break;
      
    case 'recurring:delete':
      if (args.length < 1 || !player.isOp()) {
        player.sendMessage('§c[EVENT] Usage: /scriptevent event:recurring:delete <recurring_id>');
        return;
      }
      recurringEvents.deleteRecurring(args[0]);
      player.sendMessage('§a[EVENT] Recurring event deleted.');
      break;
      
    case 'vote':
      if (args.length < 2) {
        player.sendMessage('§c[EVENT] Usage: /scriptevent event:vote <event_id> <candidate_name>');
        return;
      }
      const voteEvent = eventManager.getEvent(args[0]);
      if (voteEvent && voteEvent.status === EVENT_STATUS.ACTIVE) {
        votingSystem.castVote(args[0], player.name, args[1]);
        player.sendMessage(`§a[EVENT] Your vote for §e${args[1]}§a has been recorded!`);
      } else {
        player.sendMessage('§c[EVENT] Event not found or not active.');
      }
      break;
      
    case 'vote:tally':
      if (args.length < 1 || !permissionManager.hasEventPermission(player, 'announce')) {
        player.sendMessage('§c[EVENT] Usage: /scriptevent event:vote:tally <event_id>');
        return;
      }
      const tallyEvent = eventManager.getEvent(args[0]);
      if (tallyEvent) {
        const results = votingSystem.tallyVotes(args[0]);
        tallyEvent.winners = results.slice(0, 3);
        eventManager.saveEvent(tallyEvent);
        
        player.sendMessage('§e§l[VOTING RESULTS]');
        results.slice(0, 3).forEach((name, i) => {
          player.sendMessage(`§7${i + 1}. §e${name}`);
        });
        votingSystem.clearVotes(args[0]);
      }
      break;
      
    case 'team:create':
      if (args.length < 2) {
        player.sendMessage('§c[EVENT] Usage: /scriptevent event:team:create <event_id> <team_name>');
        return;
      }
      const teamEvent = eventManager.getEvent(args[0]);
      if (teamEvent) {
        const teamName = args.slice(1).join(' ');
        const teamId = teamManager.createTeam(args[0], teamName, player.name);
        player.sendMessage(`§a[EVENT] Team '${teamName}' created! ID: ${teamId}`);
        eventLogger.log(args[0], 'team_created', player.name, `Created team: ${teamName}`);
      }
      break;
      
    case 'team:join':
      if (args.length < 2) {
        player.sendMessage('§c[EVENT] Usage: /scriptevent event:team:join <event_id> <team_id>');
        return;
      }
      if (teamManager.joinTeam(args[0], args[1], player.name)) {
        const team = teamManager.getPlayerTeam(args[0], player.name);
        player.sendMessage(`§a[EVENT] You joined team: ${team.name}`);
        eventLogger.log(args[0], 'team_joined', player.name, `Joined ${team.name}`);
      } else {
        player.sendMessage('§c[EVENT] Failed to join team.');
      }
      break;
      
    case 'team:list':
      if (args.length < 1) {
        player.sendMessage('§c[EVENT] Usage: /scriptevent event:team:list <event_id>');
        return;
      }
      const teams = teamManager.getTeams(args[0]);
      if (Object.keys(teams).length === 0) {
        player.sendMessage('§e[EVENT] No teams for this event.');
      } else {
        player.sendMessage('§e§l[Event Teams]');
        Object.values(teams).forEach(team => {
          player.sendMessage(`§7${team.name} (${team.members.length} members) - Score: ${team.score}`);
        });
      }
      break;
      
    case 'history':
      if (args.length < 1) {
        player.sendMessage('§c[EVENT] Usage: /scriptevent event:history <event_id>');
        return;
      }
      const history = eventLogger.getEventHistory(args[0]);
      player.sendMessage(`§e§l[Event History: ${args[0]}]`);
      history.slice(-10).forEach(log => {
        const date = new Date(log.timestamp);
        player.sendMessage(`§7[${date.toLocaleTimeString()}] §e${log.action} §7by §e${log.playerName}`);
      });
      break;
      
    case 'logs':
      if (!player.isOp()) {
        player.sendMessage('§c[EVENT] You need operator permissions.');
        return;
      }
      const recentLogs = eventLogger.getRecentLogs(20);
      player.sendMessage('§e§l[Recent Event Logs]');
      recentLogs.forEach(log => {
        const date = new Date(log.timestamp);
        player.sendMessage(`§7[${date.toLocaleTimeString()}] §e${log.eventId} §7- ${log.action}`);
      });
      break;
      
    case 'multistage:create':
      if (args.length < 2 || !permissionManager.hasEventPermission(player, 'create')) {
        player.sendMessage('§c[EVENT] Usage: /scriptevent event:multistage:create <type> <name>');
        return;
      }
      const msType = args[0];
      const msName = args.slice(1).join(' ');
      const baseEvent = createEvent(msType, msName, 30, player.name);
      
      // Create 3-stage event: Qualifier -> Semifinals -> Finals
      const stages = [
        { name: 'Qualifier', duration: 15, qualifyCount: 8 },
        { name: 'Semifinals', duration: 10, qualifyCount: 4 },
        { name: 'Finals', duration: 10, qualifyCount: 3 }
      ];
      
      multiStageManager.createMultiStageEvent(baseEvent, stages);
      eventManager.saveEvent(baseEvent);
      player.sendMessage(`§a[EVENT] Multi-stage event created: ${msName}`);
      player.sendMessage('§7Stages: Qualifier → Semifinals → Finals');
      break;
      
    case 'winners':
      if (args.length < 2 || !player.isOp()) {
        player.sendMessage('§c[EVENT] Usage: /scriptevent event:winners <event_id> <player1> [player2] [player3]');
        return;
      }
      const winnerEvent = eventManager.getEvent(args[0]);
      if (winnerEvent) {
        winnerEvent.winners = args.slice(1);
        eventManager.saveEvent(winnerEvent);
        player.sendMessage(`§a[EVENT] Winners set for ${winnerEvent.name}`);
        distributeRewards(winnerEvent);
      } else {
        player.sendMessage('§c[EVENT] Event not found.');
      }
      break;
      
    default:
      player.sendMessage('§c[EVENT] Unknown command. Try: create, start, stop, join, leave, list, info');
  }
}

// ==================== UTILITY ====================
function getPlayerByName(name) {
  const players = world.getAllPlayers();
  return players.find(p => p.name === name);
}

// ==================== INITIALIZATION ====================
function initialize() {
  console.warn('[Events BP] Initializing...');

  // Admin UI activation (Nether Star)
  world.afterEvents.itemUse.subscribe(event => {
    if (event.itemStack.typeId === ADMIN_ITEM && event.source.isOp()) {
      showAdminUI(event.source);
    }
  });

  // Script events
  system.afterEvents.scriptEventReceive.subscribe(handleScriptEvent);
  
  // PvP kill tracking
  world.afterEvents.entityDie.subscribe(event => {
    if (event.deadEntity.typeId === 'minecraft:player') {
      const victim = event.deadEntity;
      const killer = event.damageSource?.damagingEntity;
      
      if (killer && killer.typeId === 'minecraft:player') {
        // Check if they're in a PvP event
        const activeEvents = eventManager.getEventsByStatus(EVENT_STATUS.ACTIVE);
        activeEvents.forEach(evt => {
          if (evt.type === EVENT_TYPES.PVP && 
              evt.participants.includes(victim.name) && 
              evt.participants.includes(killer.name)) {
            if (!evt.killCounts) evt.killCounts = {};
            evt.killCounts[killer.name] = (evt.killCounts[killer.name] || 0) + 1;
            eventManager.saveEvent(evt);
            
            announceToAll(`§c[PVP] §e${killer.name} §7eliminated §e${victim.name} §7(${evt.killCounts[killer.name]} kills)`);
          }
        });
      }
    }
    
    // Boss death tracking
    const activeEvents = eventManager.getEventsByStatus(EVENT_STATUS.ACTIVE);
    activeEvents.forEach(evt => {
      if (evt.type === EVENT_TYPES.BOSS && evt.bossSpawned) {
        // Check if the dead entity is near boss location
        const bossLoc = evt.bossLocation;
        if (bossLoc) {
          const deadLoc = event.deadEntity.location;
          const distance = Math.sqrt(
            Math.pow(deadLoc.x - bossLoc.x, 2) +
            Math.pow(deadLoc.y - bossLoc.y, 2) +
            Math.pow(deadLoc.z - bossLoc.z, 2)
          );
          
          if (distance < 10) {
            announceToAll(`§c§l[BOSS BATTLE] §7The boss has been defeated!`);
            stopEvent(evt.eventId);
          }
        }
      }
    });
  });
  
  // Boss damage tracking
  world.afterEvents.entityHurt.subscribe(event => {
    const attacker = event.damageSource?.damagingEntity;
    if (!attacker || attacker.typeId !== 'minecraft:player') return;
    
    const activeEvents = eventManager.getEventsByStatus(EVENT_STATUS.ACTIVE);
    activeEvents.forEach(evt => {
      if (evt.type === EVENT_TYPES.BOSS && 
          evt.participants.includes(attacker.name) &&
          evt.bossSpawned) {
        trackBossDamage(attacker, evt, event.damage);
      }
    });
  });

  // Event scheduler
  system.runInterval(() => {
    checkScheduledEvents();
  }, CHECK_INTERVAL);
  
  // Active event monitor (runs more frequently)
  system.runInterval(() => {
    monitorActiveEvents();
  }, 20); // 1 second

  console.warn('[Events BP] Initialized successfully!');
}

// Start the system
initialize();
