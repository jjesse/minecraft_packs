# XP & Skills System - Minecraft Bedrock Edition

Track player skills, earn XP, level up, and compete on leaderboards!

## Features

### 📊 Skill Tracking

Track XP and levels in multiple skills:
- **Mining** - Mine ores and blocks
- **Farming** - Harvest crops
- **Woodcutting** - Chop down trees
- **Building** - Place blocks
- **Combat** - Defeat mobs
- **Fishing** - Catch fish

### 🏆 Leaderboards

- Real-time scoreboards showing top players per skill
- Overall level leaderboard
- Command to view detailed stats
- Automatic updates

### ⭐ Level System

- XP requirements increase per level
- Visual level-up notifications
- Title/rank system based on total level
- Rewards at milestones (optional)

## Commands

**Using the Clock (if using Server Essentials):**
- Add "Skills & Stats" button to existing menu

**Using Text Commands:**
```
/scriptevent xp:stats           - View your stats
/scriptevent xp:stats <player>  - View another player's stats
/scriptevent xp:leaderboard     - View top players
/scriptevent xp:skill <name>    - View specific skill leaderboard
```

## Skill Details

### Mining
- **Stone/Cobblestone**: 1 XP
- **Coal Ore**: 5 XP
- **Iron Ore**: 10 XP
- **Gold Ore**: 15 XP
- **Diamond Ore**: 50 XP
- **Ancient Debris**: 100 XP

### Farming
- **Wheat/Carrots/Potatoes**: 2 XP
- **Beetroot**: 3 XP
- **Melons/Pumpkins**: 5 XP
- **Nether Wart**: 10 XP

### Woodcutting
- **Oak/Birch/Spruce Logs**: 3 XP
- **Dark Oak/Acacia Logs**: 5 XP
- **Jungle Logs**: 7 XP
- **Crimson/Warped Stems**: 10 XP

### Building
- **Any Block Placed**: 1 XP

### Combat
- **Zombie/Skeleton**: 10 XP
- **Creeper**: 15 XP
- **Enderman**: 25 XP
- **Wither Skeleton**: 50 XP
- **Boss Mobs**: 200 XP

### Fishing
- **Fish Caught**: 5 XP
- **Treasure**: 25 XP

## Level Calculation

```javascript
XP needed for next level = (currentLevel * 100) + 50
Total XP for level N = sum of all previous levels
```

**Example:**
- Level 1 → 2: 150 XP
- Level 2 → 3: 250 XP
- Level 3 → 4: 350 XP
- Level 10 → 11: 1,050 XP

## Titles/Ranks

Based on total level across all skills:
- **Novice**: Total level 1-20
- **Apprentice**: Total level 21-50
- **Journeyman**: Total level 51-100
- **Expert**: Total level 101-200
- **Master**: Total level 201-300
- **Grandmaster**: Total level 301+

## Configuration

```javascript
const CONFIG = {
    showLevelUpTitle: true,        // Show title on level up
    announceToServer: true,         // Announce level ups in chat
    persistData: true,              // Save to disk (future)
    xpMultiplier: 1.0,             // Global XP multiplier
    enabledSkills: {               // Toggle skills on/off
        mining: true,
        farming: true,
        woodcutting: true,
        building: true,
        combat: true,
        fishing: true
    }
};
```

## Implementation Plan

### Phase 1: Core System
- [x] Create feature branch
- [ ] Set up skill data structures
- [ ] Implement XP tracking
- [ ] Create level calculation system
- [ ] Add event listeners for each skill

### Phase 2: Leaderboards
- [ ] Create scoreboard displays
- [ ] Implement leaderboard commands
- [ ] Add periodic updates
- [ ] Create stats UI forms

### Phase 3: Integration
- [ ] Integrate with Server Essentials Clock menu
- [ ] Add visual notifications
- [ ] Implement title system
- [ ] Test all skills

### Phase 4: Polish
- [ ] Add sound effects
- [ ] Optimize performance
- [ ] Add admin commands
- [ ] Documentation

## Technical Details

### Data Storage
- In-memory Map structure per skill
- Format: `{ playerName: { xp: number, level: number } }`
- Future: JSON file persistence

### Performance
- Event throttling for high-frequency actions
- Batch scoreboard updates (every 5 seconds)
- Efficient XP calculation caching

### Scoreboard Display
- Use Minecraft sidebar scoreboard
- Rotate between skill leaderboards every 30 seconds
- Show top 10 players per skill

## Version Information

- **Pack Version**: 1.0.0
- **Minecraft Version**: 1.21.132+
- **@minecraft/server**: 1.7.0
- **Dependencies**: Optional integration with Server Essentials

## Credits

Created for the Jesse Family Minecraft server.
Part of the minecraft_script project.
