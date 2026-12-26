<p align="center">
  <a href="https://opengamehub.github.io/ten/"><img src="docs/banner.png" alt="Ten! Drag a box around numbers that add up to 10." width="100%"></a>
</p>

<p align="center">
  <a href="https://github.com/opengamehub/ten/releases/latest"><img src="https://img.shields.io/github/v/release/opengamehub/ten?label=release&color=ff4fa3" alt="Latest release"></a>
  <a href="https://github.com/opengamehub/ten/actions/workflows/web.yml"><img src="https://github.com/opengamehub/ten/actions/workflows/web.yml/badge.svg?branch=main" alt="Web build status"></a>
  <a href="https://github.com/opengamehub/ten/actions/workflows/android.yml"><img src="https://github.com/opengamehub/ten/actions/workflows/android.yml/badge.svg?branch=main" alt="Android build status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/opengamehub/ten?color=5aa9ff" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://opengamehub.github.io/ten/"><img src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fopengamehub.goatcounter.com%2Fcounter%2F%252Ften.json&query=%24.count&suffix=%20plays&style=for-the-badge&label=%F0%9F%9A%80%20Play%20now&labelColor=2b1a5e&color=8b5cf6" alt="Play Ten! in your browser" height="36"></a>
  &nbsp;
  <a href="https://github.com/opengamehub/ten/releases/latest/download/ten.apk"><img src="https://img.shields.io/github/downloads/opengamehub/ten/total?style=for-the-badge&label=%F0%9F%A4%96%20Android%20downloads&labelColor=12402a&color=2ea44f" alt="Download Ten! for Android" height="36"></a>
</p>

# Ten!

A number puzzle for the browser and Android. Drag a box around numbers that add up to 10, and leave nothing behind.

<img src="docs/play.gif" alt="A level being solved: boxes are dragged around numbers that add up to 10" width="280" align="right">

- **30 hard levels** where every single number must go
- **2-minute rush** for quick rounds and high scores
- **Always beatable**: a test replays a solution for every level
- **Hints and undo** for when you are stuck, and 3 stars if you need neither
- **Works offline**, with no ads or accounts. The browser version counts plays with [GoatCounter](https://www.goatcounter.com), which uses no cookies and also notes country and browser type; the app sends nothing
- **Touch, mouse or keyboard**

### How to play

- **Drag** a box around any numbers that add up to exactly 10.
- **Empty spaces** count as zero, so bigger boxes open up as you clear.
- **Plan ahead**: a 9 can only ever leave with a 1.

The Android app needs Android 8.0 or later. Android asks you to allow installs from your browser the first time.

<br clear="right">

## Screenshots

| Menu | Making 10 | Rush | Level complete |
|:---:|:---:|:---:|:---:|
| <img src="docs/menu.png" alt="Main menu" width="200"> | <img src="docs/level.png" alt="A box around numbers that make 10" width="200"> | <img src="docs/extra.png" alt="The 2-minute rush" width="200"> | <img src="docs/win.png" alt="Three stars after a perfect level" width="200"> |

## Run it locally

Open `index.html` in a browser. There is nothing to install or build.

Run the tests with Node.js:

```sh
node --test test/*.test.js
```

## Build the APK

You need JDK 21 and the Android SDK. On macOS:

```sh
brew install openjdk@21
brew install --cask android-commandlinetools
sdkmanager "platforms;android-36" "build-tools;36.0.0"
./android/build.sh
```

On other systems, set `JAVA_HOME` and `ANDROID_HOME` before you run the script.

The first build creates your own signing key. Android refuses to install your build over the released app because the keys differ, so uninstall one before you install the other.

## How the code is organized

| Path | What it does |
|---|---|
| `src/rules.js` | Game rules, with no drawing or input |
| `src/levels.js` | The levels, each with one solution |
| `src/game.js` | Draws the board and handles input |
| `src/kit.js` | Menu, level list, saved progress, hints and undo |
| `src/audio.js` | Sound effects, made with Web Audio |
| `src/plays.js` | Adds one to the public play count on the live site |
| `tools/make-levels.js` | Makes new levels and measures how hard they are |
| `android/` | A small Android app that shows the same web game |
| `docs/` | Images for this page |

## Contribute

Read the [contributing guide](https://github.com/opengamehub/.github/blob/main/CONTRIBUTING.md). If you use an AI coding agent, it will find its instructions in `AGENTS.md`.

## Support

The game is free, with no ads. If you enjoy it, [buy me a chiya on Patreon](https://www.patreon.com/cw/AayushKalikote) 🍵 (that's Nepali milk tea).

## Release a new version

This part is for maintainers.

1. Raise `versionCode` and `versionName` in `android/AndroidManifest.xml`, and merge that to `main`.
2. Tag the commit with the same version: `git tag v1.1 && git push origin v1.1`.

GitHub Actions then builds the signed APK and adds it to a new release. The web version updates on every push to `main`.

## License

[MIT](LICENSE)
