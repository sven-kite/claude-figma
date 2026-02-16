# Claude Figma Plugin

A Figma plugin that integrates Claude AI directly into your design workflow. Chat with Claude, and it can read and write to your Figma frames.

## Features

- **Chat Interface**: Full conversational UI inside Figma's plugin panel
- **Read Access**: Claude can inspect your selected nodes, page structure, node properties (fills, sizes, positions, text content, hierarchy)
- **Write Access**: Claude can create, modify, move, resize, restyle, duplicate, group, and delete Figma elements
- **Live Context**: Selection changes are streamed to the chat context in real-time
- **Tool Use**: Claude uses Anthropic's tool-use API to execute Figma commands autonomously

## Supported Figma Operations

| Operation | Description |
|-----------|-------------|
| `create-frame` | Create a new frame with position, size, and fill |
| `create-text` | Create text nodes with font size and color |
| `create-rectangle` | Create rectangles with corner radius and fill |
| `create-ellipse` | Create ellipses/circles |
| `create-auto-layout` | Create auto-layout frames with direction, padding, spacing |
| `modify-node` | Modify any node property (position, size, opacity, rotation, fill, text, etc.) |
| `move-node` | Move a node to new coordinates |
| `resize-node` | Resize a node |
| `set-fill` | Change a node's fill color |
| `rename-node` | Rename a node |
| `delete-node` | Delete a node |
| `duplicate-node` | Duplicate a node with optional offset |
| `group-nodes` | Group multiple nodes together |

## Setup

### Prerequisites

- [Figma Desktop App](https://www.figma.com/downloads/) (required for local plugin development)
- Node.js 18+
- An [Anthropic API key](https://console.anthropic.com/)

### Install & Build

```bash
npm install
npm run build
```

### Load in Figma

1. Open the Figma desktop app
2. Go to **Plugins > Development > Import plugin from manifest...**
3. Select the `manifest.json` file from this project root
4. The plugin appears under **Plugins > Development > Claude Chat**

### Development

```bash
npm run watch
```

This watches for file changes and rebuilds automatically.

## Usage

1. Open the plugin in Figma (**Plugins > Development > Claude Chat**)
2. Enter your Anthropic API key and click **Connect**
3. Select frames/elements in Figma — the context bar updates automatically
4. Chat with Claude: ask it to analyze your designs, create new elements, modify existing ones, etc.

### Example Prompts

- "What's in my current selection?"
- "Create a card component with a title, description, and button"
- "Change the background color of the selected frame to blue"
- "Create a 3x3 grid of circles with alternating red and blue fills"
- "Rename all the selected nodes to follow BEM naming"
- "Build me a navigation bar with 5 menu items"

## Architecture

```
src/
├── plugin/
│   ├── main.ts      # Figma sandbox - has API access to the Figma document
│   └── types.ts     # Shared TypeScript types for messages and commands
└── ui/
    └── ui.html      # Plugin UI - chat interface, Claude API calls, Figma bridge
```

- **Plugin sandbox** (`main.ts`): Runs in Figma's restricted environment with full access to the Figma Plugin API. Handles reading nodes, executing commands, and listening for selection changes.
- **UI** (`ui.html`): Runs in an iframe with network access. Contains the chat interface, calls the Claude Messages API, processes tool-use responses, and bridges commands back to the sandbox via `postMessage`.

## Tech Stack

- TypeScript
- esbuild (bundling)
- Figma Plugin API
- Anthropic Messages API (with tool use)
