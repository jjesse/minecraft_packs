# Minecraft Behavior Packs Collection

A collection of behavior packs for Minecraft Bedrock Edition servers, featuring stores, server utilities, and skill tracking systems.

## 📦 Behavior Packs

### 1. Compass Store

**Status**: ✅ Production Ready  
**Activation**: Right-click compass

A compass-activated store system where players can buy and sell items using emeralds as currency.

**Key Features:**

- Buy/sell interface with 10+ items
- Quantity selection (1-10 items at once)
- Store inventory limits with auto-restock (every 30 minutes)
- Admin panel for price adjustments and restocking
- Transaction logging
- Auto-onboarding: New players get compass + 10 emeralds

📖 **[Full Documentation](./ENHANCEMENTS.md)**

---

### 2. Server Essentials

**Status**: ✅ Production Ready  
**Activation**: Right-click clock OR use commands

Essential server utilities for teleportation, home management, and player convenience.

**Key Features:**

- **Home System**: Set up to 3 homes, teleport to saved locations
- **Spawn System**: Server-wide spawn with cooldown (5 minutes)
- **TPA Requests**: Request to teleport to other players
- **Smart Teleportation**: 3-second countdown, cancels if player moves
- **Item-Based UI**: Clock menu (no permissions needed)
- **Text Commands**: Short commands for ops (`/scriptevent e:home`, etc.)
- **Auto-give Clock**: Players automatically receive clock on spawn/respawn

📖 **[Full Documentation](./SERVER_ESSENTIALS.md)**

---

### 3. XP & Skills System

**Status**: 🚧 In Development (feature/xp branch)  
**Display**: Rotating sidebar leaderboard

Track player skills, earn XP, level up, and compete on leaderboards!

**Key Features:**

- **6 Skills**: Mining, Farming, Woodcutting, Building, Combat, Fishing
- **XP System**: Earn XP from actions, level up skills
- **Leaderboards**: Real-time sidebar scoreboard showing top 10 players
- **Rank System**: Novice → Apprentice → Journeyman → Expert → Master → Grandmaster
- **Visual Feedback**: Action bar XP notifications, level-up titles
- **Auto-Rotation**: Leaderboard rotates between skills every 30 seconds

📖 **[Full Documentation](./XP_SYSTEM.md)**

---

## 🚀 Quick Start

### Prerequisites

- **Minecraft Bedrock Edition Server** (Version 1.21.132+ recommended)
- **Beta APIs** enabled in world experiments
- Server access to copy behavior packs

### Installation Steps

1. **Copy behavior pack(s)** to your world:

   ```bash
   cp -r <pack_name>_bp /path/to/minecraft/worlds/YOUR_WORLD/behavior_packs/
   ```

2. **Edit `world_behavior_packs.json`** in your world folder:

   ```json
   [
     {
       "pack_id": "a7f5c3d8-e2b4-4f6a-9c1d-8e7f6a5b4c3d",
       "version": [1, 0, 0]
     }
   ]
   ```

   *Add multiple pack entries for multiple packs*

3. **Enable Beta APIs** in world experiments (required for scripting)

4. **Enable Cheats** in server.properties:

   ```
   allow-cheats=true
   ```

   *(Note: This enables custom commands, not traditional cheats)*

5. **Restart server** and verify packs load in console output

### Pack UUIDs

| Pack | UUID |
|------|------|
| Compass Store | `a7f5c3d8-e2b4-4f6a-9c1d-8e7f6a5b4c3d` |
| Server Essentials | `d8e9f0a1-b2c3-4d5e-6f7a-8b9c0d1e2f3a` |
| XP & Skills | `b1c2d3e4-f5a6-4b7c-8d9e-0f1a2b3c4d5e` |

---

## 🎮 Usage

### Compass Store

1. Players automatically receive a compass on first spawn
2. Right-click the compass to open the store
3. Choose Buy or Sell, select items and quantities
4. Admins can use the Admin Panel button

### Server Essentials

1. Players automatically receive a clock on spawn
2. Right-click the clock to open the menu
3. Navigate through: Homes, Spawn, Teleport Requests
4. Ops can use text commands: `/scriptevent e:home`, `/scriptevent e:spawn`, etc.

### XP & Skills

1. Perform actions to gain XP (mine blocks, kill mobs, etc.)
2. Watch the sidebar leaderboard to see top players
3. Level up to earn titles and bragging rights
4. Use commands to view detailed stats (coming soon)

---

## 🛠️ Configuration

Each behavior pack has configurable settings in their `scripts/main.js` file:

### Compass Store Config

```javascript
const CONFIG = {
    autostockInterval: 1800,    // Auto-restock every 30 minutes
    maxQuantity: 10,            // Max items per transaction
    allowSelling: true          // Enable sell functionality
};
```

### Server Essentials Config

```javascript
const CONFIG = {
    maxHomes: 3,                      // Maximum homes per player
    spawnCooldown: 300,               // Spawn cooldown (seconds)
    tpaCooldown: 60,                  // TPA cooldown (seconds)
    teleportDelay: 3,                 // Countdown before teleport
    activationItem: "minecraft:clock" // Item to open menu
};
```

### XP & Skills Config

```javascript
const CONFIG = {
    showLevelUpTitle: true,           // Show title on level up
    xpMultiplier: 1.0,                // Global XP multiplier
    scoreboardUpdateInterval: 100,    // Update frequency (ticks)
    leaderboardRotateInterval: 600    // Rotation speed (ticks)
};
```

---

## 📋 Compatibility

| Minecraft Version | Compass Store | Server Essentials | XP & Skills |
|-------------------|---------------|-------------------|-------------|
| 1.21.132.3        | ✅ Tested     | ✅ Tested         | 🚧 Testing  |
| 1.21.x           | ✅ Compatible | ✅ Compatible     | ✅ Compatible |
| 1.20.x           | ⚠️ May work   | ⚠️ May work       | ⚠️ May work |

**API Versions:**

- `@minecraft/server`: 1.7.0
- `@minecraft/server-ui`: 1.2.0

---

## 🤝 Contributing

This project is developed for the Jesse Family Minecraft server but is open source.

### Development Workflow

1. **Create feature branch**: `git checkout -b feature/your-feature`
2. **Make changes and test** on your Minecraft server
3. **Commit with clear messages**: `git commit -m "feat: add new feature"`
4. **Push to repository**: `git push origin feature/your-feature`
5. **Create merge request** for review

### Branch Structure

- `master` - Stable, production-ready code
- `feature/*` - New features in development
- `bugfix/*` - Bug fixes

---

## 📝 License

This project is open source and available for use on Minecraft Bedrock Edition servers.

---

## 🙏 Credits

Created for the Jesse Family Minecraft server.

**Project Repository:**

- GitLab (Private): `gitlab.jessefamily.local/jesse-family/minecraft_store.git`
- GitHub (Public): `github.com:jjesse/minecraft_packs.git`
