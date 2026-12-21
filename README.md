<div align="center">
  <img src="./docs/assets/banner.png" alt="D2" />
  <h2>
    D2 Obsidian Plugin
  </h2>

D2 is a modern diagram scripting language that turns text into diagrams. The source code for D2, as well as install instructions and all other information, can be found at
[https://github.com/d2lang/d2](https://github.com/d2lang/d2).

[![ci](https://github.com/d2lang/d2-obsidian/actions/workflows/ci.yml/badge.svg)](https://github.com/d2lang/d2-obsidian/actions/workflows/ci.yml)
[![ci](https://github.com/d2lang/d2-obsidian/actions/workflows/daily.yml/badge.svg)](https://github.com/d2lang/d2-obsidian/actions/workflows/daily.yml)
[![license](https://img.shields.io/github/license/d2lang/d2-obsidian?color=9cf)](./LICENSE.txt)
[![discord](https://img.shields.io/discord/1039184639652265985?label=discord)](https://discord.gg/NF6X8K4eDq)

https://user-images.githubusercontent.com/6413609/205414613-5b2559f1-0645-4432-bb7b-d980de527201.mp4

</div>

## Installation

In Obsidian, open **Settings → Community plugins → Browse**, search for **D2**, then select **Install** and **Enable**.

Write a fenced `d2` block in a note to see it rendered in Live Preview or Reading view. The plugin bundles D2.js, with TALA and ELK available as layout overrides. Rendering and formatting work offline on desktop, iPhone, iPad, and Android with just the plugin installed.

To format the D2 source, place the cursor in the block while editing the note and run **D2: Format D2 Block** from the command palette. The command also works offline on mobile.

Select **Expand** below a diagram. Scroll or pinch to zoom, and drag to pan. **Fit** shows the whole diagram again. You can also use **+**, **−**, the arrow keys, and **0** to fit.

Select **Save SVG** below a diagram to save a copy in the vault’s configured attachment folder. Each save gets its own filename. On Obsidian versions before 1.5.7, the copy is saved beside the note.

Diagrams can import other `.d2` files in the vault. For example, `...@shared` loads `shared.d2` beside the note. Nested imports resolve relative to the importing file. Select **Recompile** after editing an imported file.

If Obsidian Sync reports that the plugin exceeds your plan’s [per-file limit](https://obsidian.md/help/sync/plans), install or update D2 from Community plugins on each device.

## Configurations

- `Layout engine`: D2 supports multiple layout engines, which can significantly affect the look of your diagram.
- `Theme ID`: For a list of available themes, visit the [D2 repository](https://github.com/d2lang/d2/tree/master/d2themes).
- `Pad`: Number of pixels padded around the rendered diagram.
- `Sketch mode`: Render the diagram to look like it was sketched by hand.
- `Container height`: Maximum diagram height in pixels.
- `Debounce`: Number of milliseconds to wait after a change has made to refresh the diagram (min 100).

## Usage

Create a fenced codeblock with `d2` as the language tag:

```d2
Hello -> World
```

To style one diagram, use D2’s native configuration inside its block:

```d2
vars: {
  d2-config: {
    layout-engine: elk
    theme-id: 4
    pad: 24
    sketch: true
  }
}
Hello -> World
```

New vaults follow each diagram’s layout, theme, padding, and sketch settings. A vault that previously selected Dagre now follows the diagram’s layout and the bundled compiler default. Select TALA or ELK to override it.
Existing vaults keep their saved overrides. To follow the diagram for an option,
choose **Use diagram setting** for layout or sketch, or clear the theme ID or padding.

Set `vars.d2-config.animate-interval: 1s` in a diagram with multiple boards
to animate them in the note. **Save SVG** preserves the animation in the attachment.

## How to run this plugin locally

- Clone this repo.
- Run `yarn` to install dependencies.
- Run `yarn run dev` to start compilation in watch mode.
- Copy over `main.js`, `styles.css`, `manifest.json` to your vault `[VaultFolder]/.obsidian/plugins/d2-obsidian/`.

Run the offline rendering tests with `yarn build`, `yarn playwright-core install chromium webkit`, `yarn test:desktop`, and `yarn test:mobile`. The build bundles the browser entry of the official [D2.js package](https://www.npmjs.com/package/@d2lang/d2), including its worker and compiler. Its version and integrity are pinned in the Yarn lockfile.

## FAQ

- I have a question or need help.
  - The best way to get help is to ask on [D2 Discord](https://discord.gg/NF6X8K4eDq).
- I'd like to contribute.
  - We welcome contributions! Please pick one from an existing Issue, or open one if none exists.
- I have a feature request, proposal, or bug report.
  - Please open up a Github Issue. If it's D2-specific, please open it in the [D2 repository](https://github.com/d2lang/d2). If it's specific to this plugin, please [open it here](https://github.com/d2lang/d2-obsidian/issues).
- I have a private inquiry.
  - Please reach out at [hi@d2lang.com](hi@d2lang.com).
