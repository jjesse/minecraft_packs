# Server Essentials - Minecraft Bedrock Edition

Essential server commands and utilities for teleportation, home management, and player convenience.

## Features

### 🏠 Home System

- Set up to 3 personal home locations
- Teleport to any saved home
- List and manage your homes
- Delete homes you no longer need

### 🌍 Spawn System

- Server-wide spawn location
- Teleport to spawn with cooldown (5 minutes)
- Admin command to set spawn location

### 🚀 Teleport Requests (TPA)

- Request to teleport to other players
- Accept or deny incoming requests
- Auto-expire after 60 seconds
- Cooldown system (1 minute)

### ⏱️ Smart Teleportation

- 3-second countdown before teleport
- Cancel if player moves during countdown
- Action bar countdown display
- Safe teleport execution

## Commands

### Home Commands

```
/home                    - List all your homes
/home set <name>        - Set a home at your current location
/home <name>            - Teleport to a home
/home delete <name>     - Delete a home
/home list              - List all your homes
```

**Examples:**

```
/home set base          - Save your base location
/home base              - Teleport to your base
/home delete oldbase    - Remove an old home
```

### Spawn Commands

```
/spawn                  - Teleport to server spawn (5 min cooldown)
/setspawn              - Set spawn location (admin only)
```

### Teleport Request Commands

```
/tpa <player>          - Request to teleport to a player
/tpaccept              - Accept an incoming teleport request
/tpdeny                - Deny an incoming teleport request
```

**Example Flow:**

```
Player1: /tpa Player2
Player2 sees: "Player1 wants to teleport to you! Accept: /tpaccept | Deny: /tpdeny"
Player2: /tpaccept
Player1 teleports to Player2 after 3 second countdown
```

## Configuration

Edit `server_essentials_bp/scripts/main.js` lines 9-16:

```javascript
const CONFIG = {
    maxHomes: 3,              // Maximum homes per player
    spawnCooldown: 300,       // Spawn cooldown in seconds
    tpaCooldown: 60,          // TPA cooldown in seconds
    tpaExpireTime: 60,        // TPA request expires after X seconds
    teleportDelay: 3,         // Countdown before teleport
    cancelOnMove: true        // Cancel if player moves
};
```

## Installation

### Step 1: Deploy Behavior Pack

```bash
cp -r server_essentials_bp /path/to/minecraft/worlds/YOUR_WORLD/behavior_packs/
```

### Step 2: Enable in World

Create or edit `world_behavior_packs.json`:

```json
[
  {
    "pack_id": "d8e9f0a1-b2c3-4d5e-6f7a-8b9c0d1e2f3a",
    "version": [1, 0, 0]
  }
]
```

### Step 3: Enable Beta APIs

Ensure "Beta APIs" are enabled in world experiments.

### Step 4: Enable Cheats/Commands

**IMPORTANT:** Commands must be enabled for players to use the custom commands.

**Option A: Server Properties (Dedicated Server)**
Edit `server.properties` and set:
```
allow-cheats=true
```

**Option B: World Settings**
In the world settings, enable "Cheats" or "Commands"

**Note:** This doesn't give players traditional cheat commands - it only allows the custom `/home`, `/spawn`, and `/tpa` commands to work.

### Step 5: Restart Server

```bash
# Restart your Minecraft server
```

## Admin Setup

### Setting Spawn

1. Stand at the desired spawn location
2. Run `/setspawn`
3. Players can now use `/spawn` to teleport there

### Admin Permissions

Players with the "admin" tag or op status can:

- Set spawn location
- (Future: manage other players' homes, bypass cooldowns)

**Grant admin:**

```
/tag PlayerName add admin
```

## Usage Examples

### Player wants to save multiple locations

```
/home set farm          # At the farm
/home set mine          # At the mining area
/home set shop          # At the shopping district
/home list              # See all 3 homes
/home farm              # Teleport to farm
```

### Player wants to visit another player

```
/tpa Steve              # Request to teleport to Steve
# Steve accepts with /tpaccept
# 3 second countdown...
# Teleported!
```

### Player wants to return to spawn

```
/spawn                  # Teleport to spawn
# 3 second countdown...
# Teleported! (5 minute cooldown starts)
```

## How It Works

### Teleport Safety

1. Player initiates teleport command
2. 3-second countdown begins
3. Action bar shows countdown
4. If player moves, teleport is cancelled
5. After countdown, player teleports safely

### Cooldown System

- Prevents spam and maintains server balance
- Spawn: 5 minute cooldown
- TPA: 1 minute cooldown
- Cooldowns are per-player

### TPA Request Flow

1. Sender uses `/tpa <player>`
2. Cooldown check (1 minute)
3. Request sent to target player
4. Target has 60 seconds to accept/deny
5. If accepted, sender teleports with countdown
6. If ignored, request auto-expires

## Troubleshooting

### Commands not working

- Ensure Beta APIs are enabled
- Check behavior pack is loaded: Look for "Server Essentials" in server console
- Verify world_behavior_packs.json has correct UUID

### Homes not saving between restarts

- **Note:** Current version stores homes in memory only
- Homes reset when server restarts
- Future update will add persistent storage

### Teleport cancelled immediately

- Check `cancelOnMove` config setting
- Player must stand completely still during countdown
- Even small movements cancel the teleport

### Cooldown too long/short

- Edit CONFIG values in main.js
- Times are in seconds
- Restart server after changes

## Technical Details

### Data Storage

- Homes: In-memory Map structure (resets on restart)
- Cooldowns: In-memory with timestamp tracking
- TPA requests: Temporary with auto-cleanup

### Performance

- Teleport countdown runs every second (20 ticks)
- Minimal performance impact
- Suitable for 10-100+ players

### Future Enhancements

- [ ] Persistent storage (save homes to disk)
- [ ] /back command (return to last location)
- [ ] /tpahere (request player teleport TO you)
- [ ] Home sharing with other players
- [ ] Teleport warmup messages
- [ ] Cost system (require emeralds to teleport)

## Version Information

- **Pack Version**: 1.0.0
- **Minecraft Version**: 1.20.0+
- **@minecraft/server**: 1.8.0
- **@minecraft/server-ui**: 1.2.0

## Credits

Created for the Jesse Family Minecraft server.
Part of the minecraft_script project.
