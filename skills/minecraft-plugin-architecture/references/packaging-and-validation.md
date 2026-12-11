# Packaging, IDE Builds & Runtime Validation

## 1. Ask Before Shading (Avoid Bloated Jars)
Do **not** blindly shade third-party libraries into the plugin jar—shading increases jar size significantly and is unnecessary on modern Paper/Velocity setups unless the user wants a single self-contained jar.

Always ask the user which dependency strategy they want when external libraries (HikariCP, SQLite/MariaDB drivers, FoliaLib, config libs, etc.) are needed:
- **Option 1 — Runtime library loading (smaller jar)**:
  - Paper `paper-plugin.yml` `loader:` (`PluginLoader` + `MavenLibraryResolver`), Spigot/Paper `plugin.yml` `libraries:` list, or server/proxy-provided jars (`compileOnly`).
- **Option 2 — Shade + relocate (larger standalone jar)**:
  - Bundle dependencies via Shadow (`Gradle`) or `maven-shade-plugin` (`Maven`) and **always relocate** them into `<plugin-package>.libs.*` so they never collide with other plugins.
- Regardless of option, always mark the server/proxy API (`paper-api`, `spigot-api`, `velocity-api`, `bungeecord-api`) and external plugin hooks (`Vault`, `PlaceholderAPI`, `LuckPerms`, `WorldGuard`) as `compileOnly`.
- Configure resource filtering (`processResources` / Maven `<filtering>true</filtering>`) so manifest `version` stays synced with the build file.

## 2. Ask Before Compiling or Installing Build Tools
Many developers compile inside **IntelliJ IDEA** (or another IDE) and do **not** want local Gradle/Maven installed or executed by the assistant.
- **Always confirm during intake** whether the user wants you to run build/test commands (`gradle build` / `mvn -q package`) or leave compilation and testing to their IDE.
- If the user compiles in their IDE: do not run `gradle`/`mvn` or attempt to install build tools—instead verify Java syntax, imports, package names, dependency coordinates (via `# Version truth rule`), and manifest/config alignment statically, and note any IDE run/build configuration steps concisely.

## 3. Single-Version vs Multi-Version Support
- **Latest single version** (e.g., Paper 26.3+): pin the verified Java toolchain (e.g., Java 25 on Paper 26.1+) and matching `api-version` (`'26.3'`). Note that Paper 26.1+ removed its internal Spigot remapper and targets Mojang mappings when using Paperweight dev-bundle.
- **Multi-version range** (e.g., 1.21.4 – 26.3): set `api-version` in `plugin.yml` to the **lowest supported baseline** in the range, guard newer-only APIs behind capability/version checks or adapter interfaces, and verify the compatible Java target.
- **Proxies (`Velocity`, `BungeeCord`/`Waterfall`)**: match the verified proxy API version and Java requirement in `velocity-plugin.json` / `bungee.yml` and build file.

## 4. Admin Config Validation & Server Test Checklist
- Include a reload/validate admin subcommand (e.g., `/<plugin> reload` or `/<plugin> check`) that validates materials, world names, numbers/ranges, and required keys with clear console/admin warnings instead of crashing on malformed config.
- Provide a concise runtime test checklist when handing off to the user (or after CLI build if requested):
  1. Clean server/proxy startup with zero `ClassNotFoundException`, `NoSuchMethodError`, or manifest/YAML errors.
  2. Permission denial and tab-completion checks across all commands/subcommands.
  3. Core gameplay/GUI/message cycle: Chest GUI anti-dupe checks (shift-click, drag, number keys, offhand `F`, double-click cursor collect, close-race), MiniMessage unparsed input safety (`<click:run_command:...>` renders literally), and join/quit/rejoin state cleanup.
  4. Reload without duplicate listeners/tasks and clean shutdown with persisted state intact.
