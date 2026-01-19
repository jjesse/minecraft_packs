#!/bin/bash
# Compass Store Troubleshooting Script

echo "=== Compass Store Troubleshooting ==="
echo ""

WORLD_PATH="/home/jjesse/minecraft/worlds/test"
PACK_PATH="$WORLD_PATH/behavior_packs/compass_store_bp"

echo "1. Checking behavior pack location..."
if [ -d "$PACK_PATH" ]; then
    echo "   ✓ Behavior pack found at: $PACK_PATH"
else
    echo "   ✗ Behavior pack NOT found at: $PACK_PATH"
    exit 1
fi

echo ""
echo "2. Checking manifest.json..."
if [ -f "$PACK_PATH/manifest.json" ]; then
    echo "   ✓ manifest.json exists"
    echo "   Pack UUID: $(grep -A1 '"header"' $PACK_PATH/manifest.json | grep uuid | cut -d'"' -f4)"
else
    echo "   ✗ manifest.json NOT found"
fi

echo ""
echo "3. Checking main.js script..."
if [ -f "$PACK_PATH/scripts/main.js" ]; then
    echo "   ✓ main.js exists"
    LINES=$(wc -l < "$PACK_PATH/scripts/main.js")
    echo "   Script size: $LINES lines"
else
    echo "   ✗ main.js NOT found"
fi

echo ""
echo "4. Checking world_behavior_packs.json..."
if [ -f "$WORLD_PATH/world_behavior_packs.json" ]; then
    echo "   ✓ world_behavior_packs.json exists"
    cat "$WORLD_PATH/world_behavior_packs.json"
else
    echo "   ✗ world_behavior_packs.json NOT found"
fi

echo ""
echo "5. Checking for experimental/beta settings..."
if strings "$WORLD_PATH/level.dat" | grep -q "experiments"; then
    echo "   ✓ Experiments data found in level.dat"
    echo "   ⚠ Check if Beta APIs are enabled in-game under World Settings > Experiments"
else
    echo "   ✗ No experiments data in level.dat"
    echo "   ⚠ Beta APIs must be enabled!"
fi

echo ""
echo "6. Server process check..."
if ps aux | grep -q "[b]edrock_server"; then
    echo "   ✓ Bedrock server is running"
else
    echo "   ✗ Bedrock server NOT running"
fi

echo ""
echo "=== Quick Fix Steps ==="
echo "1. Make sure you've RESTARTED the server after adding the pack"
echo "2. In-game: Settings > World > Experiments > Enable 'Beta APIs'"
echo "3. Check server terminal output for script errors"
echo "4. Test with: /give @s compass"
echo "5. Right-click while HOLDING the compass in your hand"
echo ""
echo "=== Check Server Logs ==="
echo "Run this in the terminal where bedrock_server is running to see errors"
