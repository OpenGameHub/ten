---
name: playtest
description: Plays Ten! in a real browser or on Android to check a visible change. Use after changing screens, input, animation, sound or the Android app.
---

# Playtest

Use whichever browser automation you have. If you have none, list the checks below for the user and say they were not run.

1. Open `index.html` at 412x915, the size of a common phone.
2. Play through real clicks and drags. These help you aim:
   - `TenRules.follow(Game.state, LEVELS[n - 1].line)` returns the next box of the stored solution, or null. `Game.L` holds the board position `x`, `y` and cell size `T` in CSS pixels, relative to `#board`.
   - `Kit.canPlay()` is false while the board is moving. Wait for true before each input.
3. Check the part you changed, then win one level and start one rush.
4. Reload and confirm that the stars are still there.

Done when all of that works, screenshots look right and the console has no errors.

For a change under `android/`, build with `./android/build.sh` and install it with `adb install -r android/ten.apk`. Also check that Back goes from the game to the levels, to the menu, then out of the app. An emulator with software rendering is far slower than a phone, so wait several seconds before calling a blank board a bug.
