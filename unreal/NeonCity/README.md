# NEON CITY 7.0 — Unreal PC vertical slice (experimental)

Separate native Unreal Engine C++ project. Browser release 6.3 is not replaced. This source is **not compiled or play-tested yet**; the runtime environment used to write it has no Unreal Engine installation. No Windows executable is included.

## Launch on Windows

1. Install Unreal Engine 5.7 via Epic Games Launcher (or switch the project engine association to a newer compatible UE5 version).
2. Install a supported Visual Studio toolchain with Game development with C++, MSVC and Windows SDK.
3. Open NeonCity.uproject and accept the module rebuild, or run the included Build-Editor.ps1 with -UERoot pointing at your UE installation and -Launch.
4. Use Play in Editor. The game mode generates the district at runtime. If the engine's Entry map cannot be opened, create an Empty Level, save it as /Game/Maps/NeonCity, set it as both startup maps in Project Settings > Maps & Modes, and set NeonGameMode as the default GameMode.

## Prototype controls
- WASD: walking or arcade driving; mouse: look; Space: jump.
- E: enter nearby car; stop before exiting.
- F: start a 30-second range round inside the arcade hall northeast of spawn.
- 1, 2, 3: select fictional energy blaster; left mouse button: pulse at glowing orbs. Scores are limited to the range; no damage system for pedestrians.
- Scores and credits exist for the current session only.

## Current implementation
- Native C++ runtime module, game/editor targets, procedural avenue, buildings, lighting and arcade hall.
- Two placeholder cars, third-person pawn and camera switching.
- Three fictional arcade presets, six respawning targets, timer and score HUD.
- Lumen GI and reflections settings, virtual shadow maps and TSR; visual results need validation with actual assets and supported hardware.

## Release gate (not passed)
- UnrealBuildTool / UHT compile in Development Editor.
- PIE: spawn, walk, collision, car possession and exit, keyboard/mouse.
- Range: all three presets, score, timer, reward paid once, no scoring outside hall.
- Visual review at 1080p and performance measurement on PC.
- Create and cook an actual project map, then package Windows Development build and verify on a clean machine.
- Restore equivalent browser features: saved progression, races, pursuits, garage, traffic, story and city services. None are claimed ported yet.

Only engine-provided placeholder meshes are used. No paid assets or services are required. No compiled assets or third-party game content are included.
