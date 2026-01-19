# Minecraft Store Scripting Project

## Project Overview
This project creates a compass-activated store system for a private Minecraft server using VS Code and the Blockception Minecraft extension. The system allows players to buy and sell items through an interactive in-game shop interface.

## Development Environment

### Required Tools
- **VS Code** with the Blockception Minecraft extension
- **Minecraft Bedrock Edition** (for testing on the private server)
- Connection to the target Minecraft server for deployment and testing

### Project Structure
- `minecraft_store.md` - Project requirements and design documentation
- Minecraft behavior packs typically use: `behavior_packs/`, `scripts/`, `functions/`
- Script files should be TypeScript/JavaScript targeting Minecraft Bedrock's scripting API

## Key Technical Considerations

### Minecraft Scripting API
- Use **@minecraft/server** module for server-side scripting (Bedrock Edition)
- Item interactions use `world.afterEvents.itemUse` or similar event handlers
- Inventory management through player entity methods
- UI/forms use the ScriptAPI's ActionFormData or ModalFormData

### Core Functionality Pattern
1. **Compass Detection**: Listen for compass item use events
2. **Store UI**: Display ActionFormData with buy/sell options and item listings
3. **Transaction Logic**: Handle inventory transfers and currency (emeralds, diamonds, or custom scoring)
4. **Persistence**: Store prices and inventory state (scoreboard or properties)

## Minecraft-Specific Conventions

### Item Identification
Use Minecraft item identifiers (e.g., `minecraft:compass`, `minecraft:diamond`) - verify current item IDs for the Bedrock version in use.

### Event Handling
```typescript
// Example pattern for item use events
world.afterEvents.itemUse.subscribe((event) => {
  if (event.itemStack.typeId === 'minecraft:compass') {
    // Open store UI
  }
});
```

### Currency System
Decide on currency early (emeralds, diamonds, or custom scoreboard). Document this choice in requirements.

## Testing Workflow
1. Build/package the behavior pack in VS Code
2. Deploy to the Minecraft server's behavior_packs directory
3. Reload world or restart server
4. Test in-game with the compass item
5. Check server logs for script errors

## Implementation Notes
- Server must have experimental features enabled for scripting API
- All players need the behavior pack synced
- Consider admin-only configuration for prices/items
- Plan for multiplayer concurrency (multiple simultaneous shops)

## References
- [Minecraft Bedrock Scripting Documentation](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/)
- [Blockception Extension](https://github.com/Blockception/VSCode-Bedrock-Development-Extension)
