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

**Two Ways to Use Commands:**

1. **Item-Based (Easiest):** Use the §6Clock§r item to open a menu - no typing required!
2. **Text Commands (Advanced):** Type `/scriptevent e:command` for quick access

**Note:** Regular players should use the Clock menu. Text commands require operator permissions.

### Home Commands

**Using the Clock (Recommended):**
1. Right-click the Clock in your inventory
2. Select "Homes"
3. Choose: Set Home, Teleport to Home, or Delete Home

**Using Text Commands (Ops only):**
```
/scriptevent e:home                 - List all your homes
/scriptevent e:home set <name>      - Set a home at your current location
/scriptevent e:home <name>          - Teleport to a home
/scriptevent e:home delete <name>   - Delete a home
```

**Examples:**
```
/scriptevent e:home set base        - Save your base location
/scriptevent e:home base            - Teleport to your base
/scriptevent e:home delete oldbase  - Remove an old home
```

### Spawn Commands

**Using the Clock:**
1. Right-click the Clock
2. Select "Spawn"

**Using Text Commands (Ops only):**
```
/scriptevent e:spawn       - Teleport to server spawn (5 min cooldown)
/scriptevent e:setspawn    - Set spawn location (admin only)
```

### Teleport Request Commands

**Using the Clock:**
1. Right-click the Clock
2. Select "Teleport Requests"
3. Choose: Send TPA Request, Accept Request, or Deny Request

**Using Text Commands (Ops only):**
```
/scriptevent e:tpa <player>   - Request to teleport to a player
/scriptevent e:tpaccept       - Accept an incoming teleport request
/scriptevent e:tpdeny         - Deny an incoming teleport request
```

**Example Flow:**
```
Player1: Opens Clock → Teleport Requests → Send TPA → Selects Player2
Player2 sees: "Player1 wants to teleport to you!"
Player2: Opens Clock → Teleport Requests → Accept Request
Player1 teleports to Player2 after 3 second countdown
```

## Configuration

Edit `server_essentials_bp/scripts/main.js` lines 9-17:

```javascript
const CONFIG = {
    maxHomes: 3,                      // Maximum homes per player
    spawnCooldown: 300,               // Spawn cooldown in seconds
    tpaCooldown: 60,                  // TPA cooldown in seconds
    tpaExpireTime: 60,                // TPA request expires after X seconds
    teleportDelay: 3,                 // Countdown before teleport
    cancelOnMove: true,               // Cancel if player moves
    activationItem: "minecraft:clock" // Item to open essentials menu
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

### Admin Setup

### Setting Spawn

1. Stand at the desired spawn location
2. Run `/scriptevent e:setspawn` (requires op)
3. Players can now use the Clock → Spawn to teleport there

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

**Easy Way (Clock):**
1. At the farm: Clock → Homes → Set Home → Enter "farm"
2. At the mine: Clock → Homes → Set Home → Enter "mine"
3. At the shop: Clock → Homes → Set Home → Enter "shop"
4. View all: Clock → Homes (shows list)
5. Teleport: Clock → Homes → Teleport to Home → Select "farm"

### Player wants to visit another player

**Easy Way (Clock):**
1. Player1: Clock → Teleport Requests → Send TPA Request → Select "Steve"
2. Steve gets message notification
3. Steve: Clock → Teleport Requests → Accept Request
4. 3 second countdown...
5. Player1 teleported!

### Player wants to return to spawn

**Easy Way (Clock):**
1. Clock → Spawn
2. 3 second countdown...
3. Teleported! (5 minute cooldown starts)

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

### Clock not opening menu

- Ensure Beta APIs are enabled in world experiments
- Check behavior pack is loaded: Look for "Server Essentials" in server console
- Verify world_behavior_packs.json has correct UUID
- Try restarting the server

### Text commands say "Incorrect permission level"

- Text commands require operator permissions
- Use the Clock menu instead (works for all players)
- Or grant op with: `/op PlayerName`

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
- **Minecraft Version**: 1.21.132+
- **@minecraft/server**: 1.7.0
- **@minecraft/server-ui**: 1.2.0
- **Command System**: scriptevent (required for Bedrock Edition)

## Credits

Created for the Jesse Family Minecraft server.
Part of the minecraft_script project.
