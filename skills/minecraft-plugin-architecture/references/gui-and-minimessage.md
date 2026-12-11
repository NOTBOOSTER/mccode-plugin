# Chest GUI Anti-Dupe & MiniMessage Security

## 1. Dupe-Proof Chest GUI Architecture

### Identification & Session Ownership
- Always identify plugin menus via a dedicated custom `InventoryHolder` (never compare raw inventory titles—players can rename items/containers or craft matching titles).
- Bind each open menu to a server-side `GuiSession` keyed by `UUID` (holding menu type, page, target ID, and an `inTransaction` / `closed` guard). Do not trust client `ItemStack` contents as authoritative data for prices, rewards, or permissions.

### Mandatory Click & Drag Guards
In `InventoryClickEvent` when `event.getView().getTopInventory().getHolder() instanceof PluginMenuHolder`:
1. **Ignore outside clicks safely**: if `event.getClickedInventory() == null`, cancel or ignore without mutating state.
2. **Default-deny the top GUI**: if `clickedInventory` equals the top inventory, call `event.setCancelled(true)` immediately before running any button logic.
3. **Guard bottom-inventory vectors**: when `clickedInventory` equals the player's bottom inventory, **still block**:
   - `event.isShiftClick()` (prevents pushing player items up into read-only GUI slots).
   - `event.getAction() == InventoryAction.COLLECT_TO_CURSOR` (double-clicking a matching item on the cursor pulls identical display items out of the top GUI).
4. **Explicitly trap hotbar & offhand swaps**: block `ClickType.NUMBER_KEY`, `InventoryAction.HOTBAR_SWAP`, `InventoryAction.HOTBAR_MOVE_AND_READD`, `ClickType.SWAP_OFFHAND`, and `InventoryAction.SWAP_OFFHAND` whenever a custom menu is open.
5. **Block drag painting**: in `InventoryDragEvent`, if `event.getView().getTopInventory().getHolder() instanceof PluginMenuHolder`, cancel if *any* slot in `event.getRawSlots()` is `< topInventory.getSize()`.
6. **Input-slot menus (deposits, trade, crafting)**:
   - Never rely solely on cancelling `InventoryClickEvent`—explicitly whitelist allowed actions on input slots and reject `COLLECT_TO_CURSOR` / unknown actions.
   - Track deposited items server-side; on `InventoryCloseEvent`, `PlayerQuitEvent`, or `onDisable()`, return unconsumed input items directly (dropping excess safely at the player's location on the owning thread) and mark the session closed *before* returning items so close-then-click packets cannot dupe them.
7. **Race & async safety**:
   - Guard purchase/claim buttons with a per-`UUID` atomic transaction flag and check `!session.isClosed()` and `player.isOnline()` before granting items or currency.
   - Always mutate inventories on the player's owning main/entity thread; never modify a live inventory from an async task.
   - Use `NamespacedKey` on `ItemMeta`'s `PersistentDataContainer` (or slot-to-handler maps inside the `GuiSession`) to map buttons cleanly instead of fragile lore/name parsing.

---

## 2. MiniMessage Security & Untrusted Input Defense

### The Command-Execution Injection Risk
When player-supplied text (chat messages, nicknames, item renames, sign input, guild tags, `/msg` arguments, anvil GUI inputs) is concatenated directly into a MiniMessage string, attackers can inject tags like:
- `<click:run_command:/op Attacker>Click here</click>`
- `<click:suggest_command:...>` / `<hover:show_text:...>` / `<insertion:...>`
Anyone clicking that formatted message executes the attacker's command client-side.

### Non-Negotiable Rules for MiniMessage
1. **Never concatenate untrusted strings into MiniMessage templates.**
2. **Always bind dynamic user input with `Placeholder.unparsed(key, userInput)`**:
   ```java
   Component msg = MiniMessage.miniMessage().deserialize(
       configMessage,
       Placeholder.unparsed("player", player.getName()),
       Placeholder.unparsed("input", userInput)
   );
   ```
   `Placeholder.unparsed` treats tags inside `userInput` strictly as literal text so `<click:...>` or `<red>` cannot execute or render as tags.
3. **Escape raw strings when templates aren't used**: sanitize with `MiniMessage.miniMessage().escapeTags(userInput)` before embedding or storing strings that will later be parsed.
4. **If players ARE allowed limited formatting (e.g., VIP chat colors or custom item names)**:
   - Use `MiniMessage.nonInteractable()` / `MiniMessage.formattedText()` (or build a restricted `TagResolver` whitelist allowing only safe color/decoration tags) so `click`, `hover`, and `insertion` tags are completely stripped even if bypassed elsewhere.
   - Gate formatting permissions explicitly; never grant raw tag parsing to untrusted players by default.
5. **GUI item lore & titles**: keep templates in `messages.yml`, disable unwanted default italics explicitly (`<!italic>`), and bind any player-controlled names/strings with `Placeholder.unparsed`.

