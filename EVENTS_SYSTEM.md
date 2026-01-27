# Minecraft Server Events System

## Overview

A comprehensive event management system for creating, scheduling, and running server-wide events on the private Minecraft server. Provides admin tools for event creation and player interfaces for participation.

## Core Features

### Event Types

1. **PvP Arena Events**
   - Time-limited combat arenas
   - Configurable boundaries and rules
   - Kill tracking and winner determination

2. **Building Contests**
   - Timed building challenges
   - Theme-based competitions
   - Voting system for winners

3. **Treasure Hunt**
   - Hidden chest locations
   - Clue system
   - First-to-find rewards

4. **Boss Battle Events**
   - Spawned boss mobs
   - Group participation
   - Special loot drops

5. **Race Events**
   - Parkour courses
   - Elytra races
   - Checkpoint system

### Administration System

#### Admin Interface (Nether Star Item)

Ops or designated event managers use a nether star to open the Event Admin UI:

- **Create Event**: Configure new events
- **Manage Events**: View/edit existing events
- **Start/Stop**: Manual event control
- **Schedule**: Set future event times
- **View Stats**: Participant counts, completion rates

#### Script Event Commands

Quick admin commands for event management:

```
/scriptevent event:create <type> <name> <duration_minutes>
/scriptevent event:start <event_id>
/scriptevent event:stop <event_id>
/scriptevent event:schedule <event_id> <delay_minutes>
/scriptevent event:list
/scriptevent event:delete <event_id>
/scriptevent event:announce <event_id>
/scriptevent event:join <event_id>
/scriptevent event:leave <event_id>
/scriptevent event:winners <event_id>
```

### Player Interface

#### Event Notifications

- Announcements when events are scheduled
- Reminders 5 minutes before start
- Join instructions in chat

#### Participation

- `/scriptevent event:join <event_id>` - Join an event
- `/scriptevent event:leave <event_id>` - Leave an event
- `/scriptevent event:info <event_id>` - View event details
- Chat-based status updates during events

#### Event Book (Written Book)

Players receive a written book showing:

- Active events
- Upcoming scheduled events
- Event rules and rewards
- Their participation history

## Technical Implementation

### Data Storage

Uses Minecraft Dynamic Properties API for persistence:

```javascript
// Event Configuration
{
  eventId: "pvp_001",
  name: "Arena Battle",
  type: "pvp",
  status: "scheduled|active|completed|cancelled",
  createdBy: "AdminName",
  createdAt: timestamp,
  scheduledStart: timestamp,
  startedAt: timestamp,
  duration: 1800, // seconds
  location: {
    dimension: "overworld",
    x: 100,
    y: 64,
    z: 200,
    radius: 50 // event boundary
  },
  participants: [],
  maxParticipants: 20,
  winners: [],
  rewards: {
    first: "diamond 10",
    second: "diamond 5",
    participation: "emerald 1"
  },
  rules: {
    allowItems: false,
    keepInventory: true,
    naturalRegen: false
  },
  stats: {
    totalParticipants: 0,
    completions: 0
  }
}
```

### Event Lifecycle

1. **Creation**: Admin creates event, stored with status "scheduled"
2. **Announcement**: Server broadcasts event details to all players
3. **Registration**: Players join event via command or UI
4. **Pre-Start**: 5-minute warning, final registrations
5. **Start**: Event activates, participants teleported/notified
6. **Active**: Event logic runs (combat tracking, building time, etc.)
7. **Completion**: Winners determined, rewards distributed
8. **Cleanup**: Event marked complete, stats saved

### Event Scheduler

```javascript
// Check every 10 seconds for scheduled events
system.runInterval(() => {
  const now = Date.now();
  const events = getScheduledEvents();
  
  events.forEach(event => {
    if (event.scheduledStart <= now && event.status === 'scheduled') {
      startEvent(event.eventId);
    }
    
    // 5-minute warning
    if (event.scheduledStart - now <= 300000 && !event.warningGiven) {
      announceEventSoon(event);
    }
    
    // Auto-stop expired events
    if (event.status === 'active' && 
        now >= event.startedAt + (event.duration * 1000)) {
      stopEvent(event.eventId);
    }
  });
}, 200); // 10 seconds (20 ticks)
```

### Event-Specific Logic

#### PvP Arena

- Track player kills within event
- Prevent leaving event area (teleport back)
- Disable natural regeneration
- Last player standing or most kills wins

#### Building Contest

1242970

- Provide building materials
- Set time limit
- Screenshot/voting system
- Admin judges winners

#### Treasure Hunt

- Place chests at coordinates
- Track who finds first
- Remove chests after completion

#### Boss Battle

- Spawn custom mob with high health
- Track damage dealt by each player
- Top 3 damage dealers win
- Special loot on death

#### Race Event

- Set checkpoints
- Track completion times
- Teleport to start line
- Fastest completion wins

## Permissions System

### Admin Permissions (Ops)

- Create/edit/delete any event
- Start/stop events manually
- Override schedules
- View all event data

### Event Manager Permissions (Optional)

- Tag-based: `event_manager`
- Can create and manage events
- Cannot delete others' events
- Limited configuration access

### Player Permissions

- Join public events
- View event information
- Leave events before start

## UI/UX Design

### Admin UI (Nether Star)

```
======= Event Manager =======
[ Create New Event ]
[ Manage Active Events ]
[ View Scheduled Events ]
[ Event History ]
[ Server Stats ]
=============================
```

### Event Creation Form

```
==== Create Event ====
Event Type: [Dropdown]
Event Name: [Text Input]
Duration (minutes): [Number]
Max Participants: [Number]
Location: Current / Custom
Rewards: [Configure]
[ Create ] [ Cancel ]
======================
```

### Event Book (Auto-generated)

```
====== Server Events ======

ACTIVE EVENTS:
- PvP Arena (5/20 players)
  Join: /scriptevent event:join pvp_001

UPCOMING:
- Building Contest (in 30 min)
- Treasure Hunt (in 2 hours)

YOUR STATS:
Events Joined: 12
Events Won: 3
Total Rewards: 45 diamonds

===========================
```

## Commands Summary

### Admin Commands

| Command | Description | Example |
|---------|-------------|---------|
| `event:create` | Create new event | `/scriptevent event:create pvp "Arena Battle" 30` |
| `event:start` | Start event now | `/scriptevent event:start pvp_001` |
| `event:stop` | Stop active event | `/scriptevent event:stop pvp_001` |
| `event:schedule` | Schedule event | `/scriptevent event:schedule pvp_001 60` |
| `event:delete` | Remove event | `/scriptevent event:delete pvp_001` |
| `event:list` | List all events | `/scriptevent event:list` |
| `event:announce` | Re-announce event | `/scriptevent event:announce pvp_001` |
| `event:winners` | Manually set winners | `/scriptevent event:winners pvp_001 player1 player2` |

### Player Commands

| Command | Description | Example |
|---------|-------------|---------|
| `event:join` | Join an event | `/scriptevent event:join pvp_001` |
| `event:leave` | Leave an event | `/scriptevent event:leave pvp_001` |
| `event:info` | View event details | `/scriptevent event:info pvp_001` |
| `event:list` | View available events | `/scriptevent event:list` |
| `event:stats` | View your stats | `/scriptevent event:stats` |

## Implementation Phases

### Phase 1: Core Framework (MVP)

- [x] Create design document
- [x] Basic event storage system
- [x] Admin nether star interface
- [x] Event creation (PvP only)
- [x] Manual start/stop
- [x] Player join/leave system
- [x] Basic PvP arena logic

### Phase 2: Scheduling System

- [x] Event scheduler with auto-start
- [x] Announcement system
- [x] 5-minute warnings
- [x] Auto-stop on duration expiry
- [x] Event status tracking

### Phase 3: Additional Event Types

- [x] Building Contest implementation
- [x] Treasure Hunt implementation
- [x] Boss Battle implementation
- [x] Race Event implementation

### Phase 4: Enhanced Features

- [x] Event book generation
- [x] Participant statistics
- [x] Reward distribution system
- [x] Event templates
- [x] Recurring events
- [x] Event leaderboards

### Phase 5: Advanced Features

- [x] Player voting system
- [x] Event permissions/roles
- [x] Custom event types via config
- [x] Event logs and history
- [x] Multi-stage events
- [x] Team-based events

## Configuration

### Server Settings (Dynamic Properties)

```javascript
{
  eventsEnabled: true,
  defaultEventDuration: 1800, // 30 minutes
  maxActiveEvents: 5,
  announceInterval: 300, // 5 minutes
  allowOverlappingEvents: false,
  autoCleanupDays: 7, // Remove old events
  debugMode: false
}
```

### Default Rewards (Configurable)

```javascript
{
  pvp: { first: "diamond 10", participation: "emerald 2" },
  building: { first: "diamond 15", second: "diamond 10", third: "diamond 5" },
  treasure: { completion: "diamond 20" },
  boss: { first: "diamond 12", second: "diamond 8", third: "diamond 5" },
  race: { first: "diamond 10", second: "diamond 6", third: "diamond 3" }
}
```

## Testing Checklist

### Event Creation

- [ ] Create event via nether star UI
- [ ] Create event via script command
- [ ] Validate event parameters
- [ ] Store event data correctly
- [ ] Generate unique event IDs

### Event Lifecycle

- [ ] Start event manually
- [ ] Auto-start scheduled event
- [ ] Players can join active events
- [ ] Players teleported/notified on start
- [ ] Event runs for full duration
- [ ] Event auto-stops after duration
- [ ] Winners determined correctly
- [ ] Rewards distributed properly

### Admin Functions

- [ ] List all events
- [ ] View event details
- [ ] Edit existing event
- [ ] Delete event
- [ ] Cancel active event
- [ ] Re-announce event

### Player Experience

- [ ] Receive event announcements
- [ ] Join event via command
- [ ] Leave event before start
- [ ] Participate in event
- [ ] Receive rewards
- [ ] View event history

### Edge Cases

- [ ] Max participants reached
- [ ] Player offline during event
- [ ] Event area protection
- [ ] Multiple simultaneous events
- [ ] Server restart during event
- [ ] Invalid event IDs
- [ ] Permission checks

## Troubleshooting

### Events not starting

- Check if event status is "scheduled"
- Verify scheduledStart timestamp
- Ensure events system is enabled
- Check for script errors in console

### Players can't join

- Verify event is active or scheduled
- Check max participant limit
- Confirm player has permissions
- Ensure event ID is correct

### Rewards not given

- Check reward syntax in event config
- Verify player has inventory space
- Ensure event completed successfully
- Check for item ID errors

### Admin UI not opening

- Confirm player is op or has event_manager tag
- Check for nether star item use event
- Verify UI module loaded
- Look for script errors

## Future Enhancements

- [ ] Web dashboard for event management
- [ ] Discord integration for announcements
- [ ] Event replay/spectator mode
- [ ] Custom event scripts/plugins
- [ ] Event marketplace (player-created)
- [ ] Achievement system tied to events
- [ ] Season/tournament system
- [ ] Event-specific cosmetic rewards

## Notes

- Events persist across server restarts via Dynamic Properties
- Consider server performance with large participant counts
- Test event boundaries to prevent exploits
- Balance rewards to maintain server economy
- Get player feedback on event types and frequency
