# Compass Store Implementation - TODO List

## Phase 1: Environment Setup ✓

- [x] **Install VS Code Extensions**
  - [x] Install Blockception Minecraft Bedrock Development Extension
  - [x] Verify extension is active and working

- [x] **Create Project Structure**
  - [x] Create behavior pack root folder (e.g., `compass_store_bp/`)
  - [x] Create `scripts/` subdirectory
  - [x] Create `manifest.json` in root

- [x] **Configure Manifest**
  - [x] Set pack name, description, and UUID
  - [x] Add script module dependency (`@minecraft/server`)
  - [x] Set minimum engine version (1.20.0+ recommended)
  - [x] Add script entry point reference

## Phase 2: Core Script Development ✓

- [x] **Create Main Script File**
  - [x] Create `scripts/main.js` or `scripts/main.ts`
  - [x] Import required modules (`@minecraft/server`)

- [x] **Implement Compass Detection**
  - [x] Subscribe to `world.afterEvents.itemUse` event
  - [x] Filter for compass item (`minecraft:compass`)
  - [x] Test compass activation triggers script

- [x] **Build Store UI System**
  - [x] Create main store menu function with `ActionFormData`
  - [x] Add "Buy Items" button
  - [x] Add "Sell Items" button
  - [x] Test menu displays when compass is used

- [x] **Implement Buy Menu**
  - [x] Create buy menu function with item listings
  - [x] Define starter inventory (5-10 items with prices)
  - [x] Display items in ActionFormData format
  - [x] Handle item selection response

- [x] **Implement Sell Menu**
  - [x] Create sell menu function
  - [x] Define sellable items list with prices
  - [x] Display items in ActionFormData format
  - [x] Handle item selection response

## Phase 3: Currency & Transaction Logic ✓

- [x] **Choose Currency System**
  - [x] Decision: Emeralds, Diamonds, or Scoreboard-based?
  - [x] Document choice in code comments

- [x] **Implement Currency Validation**
  - [x] Create function to check player's currency amount
  - [x] Handle insufficient funds scenario with error message

- [x] **Implement Buy Transaction**
  - [x] Validate player has enough currency
  - [x] Check inventory has space for new item
  - [x] Deduct currency from player
  - [x] Add purchased item to inventory
  - [x] Send success/failure message to player

- [x] **Implement Sell Transaction**
  - [x] Check if player has the item to sell
  - [x] Remove item from player inventory
  - [x] Add currency to player
  - [x] Send success/failure message to player

- [x] **Create Helper Functions**
  - [x] `countItems(inventory, itemType)` - Count specific items
  - [x] `removeItems(inventory, itemType, amount)` - Remove items
  - [x] `addCurrency(player, amount)` - Add currency
  - [x] `deductCurrency(player, amount)` - Remove currency

## Phase 4: Testing & Refinement ✓

- [x] **Local Testing Setup**
  - [x] Copy behavior pack to test world's `behavior_packs/` folder
  - [x] Enable pack in world settings
  - [x] Enable "Beta APIs" experimental toggle
  - [x] Launch world and test

- [x] **Test Cases**
  - [x] Compass activates store menu
  - [x] Buy menu displays correctly
  - [x] Sell menu displays correctly
  - [x] Successful buy transaction works
  - [x] Successful sell transaction works
  - [x] Insufficient funds message appears
  - [x] Insufficient inventory space handled
  - [x] Don't have item to sell handled

- [x] **Bug Fixes & Polish**
  - [x] Fix any errors from test cases
  - [x] Add color codes to messages (§a for success, §c for error)
  - [x] Verify multiplayer compatibility

## Phase 5: Server Deployment ✓

- [x] **Prepare for Production**
  - [x] Document any special configuration needed
  - [x] Create deployment instructions

- [x] **Deploy to Server**
  - [x] Upload behavior pack to server's `behavior_packs/` directory
  - [x] Add pack to world configuration
  - [x] Enable experimental features on server
  - [x] Restart server

- [x] **Server Testing**
  - [x] Verify pack loads correctly
  - [x] Test with single player
  - [x] Test with multiple players simultaneously
  - [x] Check server logs for errors

- [x] **Player Onboarding**
  - [x] Give players compasses (automatic on spawn)
  - [x] Provide starter currency (10 emeralds on spawn)
  - [x] Explain how to use the store (welcome message)

## Phase 6: Optional Enhancements

- [ ] **Advanced Features** (Future)
  - [ ] Add item quantity selection
  - [ ] Implement store inventory limits
  - [ ] Create admin configuration commands
  - [ ] Add transaction history/logging
  - [ ] Create multiple themed stores

- [ ] **Balance & Configuration**
  - [ ] Adjust item prices based on gameplay
  - [ ] Add/remove items based on player feedback
  - [ ] Configure currency rates

## Notes

- **Priority**: Focus on Phases 1-4 first to get a working prototype
- **Testing**: Test thoroughly in local world before deploying to server
- **Backups**: Always backup world before deploying new scripts
- **Documentation**: Keep track of item prices and configuration in a separate file
