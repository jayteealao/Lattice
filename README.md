# Ideation Canvas

A production-ready web app for ideation built on the tldraw SDK. Chat and speak with an LLM agent that can read the canvas, manipulate it, draw ideas, organize them, and pull in web/video sources as linked evidence cards.

## Features

### Core Capabilities
- **Chat with AI Agent**: Natural language interface to work with your canvas
- **Voice Input/Output**: Speak your ideas and hear agent responses (Web Speech API)
- **Canvas Manipulation**: Agent can create, update, delete, and arrange shapes
- **Research Tools**: Web search, URL unfurling, and readable content extraction
- **Source Cards**: Automatically add sources with titles, descriptions, and URLs
- **Concept Mapping**: Build structured idea graphs with nodes, connections, and clusters

### AI Agent Capabilities

The agent can see:
- Selected shapes
- Current viewport
- Screenshot of the canvas
- Shape clusters outside viewport
- Recent user actions
- Chat history

The agent can do:
- Create and manipulate shapes (rectangles, circles, text, arrows, notes, etc.)
- Draw freehand with pen strokes
- Search the web for information
- Extract content from URLs
- Add source cards with metadata
- Create idea nodes and concept maps
- Connect shapes with labeled relationship arrows
- Group ideas into clusters/frames
- Organize and align shapes
- Navigate the canvas

### Ideation-Specific Actions

- `buildConceptMap` - Create a structured concept map from a topic
- `createIdeaNode` - Add standardized idea nodes with titles and details
- `connectShapes` - Create labeled arrows showing relationships (causes, supports, contrasts, etc.)
- `createClusterFrame` - Group related ideas into frames
- `addSourceCards` - Add evidence cards with URLs, titles, and snippets
- `searchWeb` - Search for information online
- `unfurlUrl` - Extract metadata from URLs
- `fetchReadable` - Get main content from webpages

## Setup

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone https://github.com/jayteealao/Lattice.git
cd Lattice
```

2. Install dependencies:
```bash
npm install --legacy-peer-deps
```

3. Create environment variables:
```bash
cp .dev.vars.example .dev.vars
```

4. Add your API keys to `.dev.vars`:
```
# OpenRouter (recommended for multi-model access)
OPENROUTER_API_KEY=your_openrouter_api_key_here

# Optional: Direct provider access
ANTHROPIC_API_KEY=your_anthropic_api_key_here
GOOGLE_API_KEY=your_google_api_key_here
OPENAI_API_KEY=your_openai_api_key_here

# App configuration
APP_PUBLIC_URL=http://localhost:5173
```

### Running Locally

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## Usage Examples

### Example 1: Ideation with Sources
```
User: "Help me think through launching a sustainable coffee brand. Include sources."

Agent:
- Creates a central "Sustainable Coffee Brand" node
- Generates 6-8 subtopics (supply chain, branding, market positioning, etc.)
- Searches for relevant articles and studies
- Adds source cards with URLs and snippets
- Connects sources to relevant ideas with "evidence" arrows
- Groups concepts into thematic clusters
```

### Example 2: Iterative Refinement
```
User: [Draws a few shapes and arrows manually]
User: "Use what I drew—make it cleaner and fill in gaps."

Agent:
- Recognizes user's manual additions
- Reorganizes layout for clarity
- Adds missing connections
- Fills in related concepts
- Maintains user's original intent
```

### Example 3: Research Mode
```
User: "Find 5 good sources on regenerative agriculture. Add counterarguments."

Agent:
- Searches for sources
- Adds source cards to canvas
- Creates a "Counterarguments" cluster
- Links arguments to sources
- Connects related claims with arrows
```

## Model Providers

### OpenRouter (Recommended)

OpenRouter provides access to multiple models through a single API:

- `openrouter-claude-4.5-sonnet` - Best for complex reasoning
- `openrouter-claude-4-sonnet` - Balanced performance
- `openrouter-claude-3.5-sonnet` - Fast and capable
- `openrouter-gpt-4o` - OpenAI's flagship
- `openrouter-gemini-2.5-flash` - Fast Google model

### Direct Providers

You can also use direct provider keys:
- Anthropic Claude (recommended for best results)
- Google Gemini
- OpenAI GPT

## Architecture

### Project Structure

```
Lattice/
├── client/           # React frontend
│   ├── agent/       # TldrawAgent implementation
│   ├── components/  # UI components
│   └── tools/       # Voice input/output hooks
├── shared/          # Shared code (client + worker)
│   ├── actions/     # Agent action utils
│   ├── parts/       # Prompt part utils
│   ├── format/      # Shape conversion
│   └── types/       # Type definitions
├── worker/          # Cloudflare Worker backend
│   ├── do/          # Durable Objects (agent service)
│   ├── routes/      # API routes
│   └── prompt/      # Prompt building
└── public/          # Static assets
```

### Agent Architecture

The agent follows the tldraw Agent Starter Kit architecture:

**Sight (PromptPartUtils)**: What the agent can see
- SystemPrompt
- Messages & Data
- Screenshot & Viewport
- Shapes (blurry, peripheral, selected)
- Chat History
- User Actions
- Todo List

**Hands (AgentActionUtils)**: What the agent can do
- Communication (message, think)
- Planning (review, todo list, set view)
- Shapes (create, update, delete, move, label)
- Operations (align, distribute, rotate, resize)
- Drawing (pen strokes)
- Research (search, unfurl, fetch readable)
- Ideation (concept maps, idea nodes, connections, clusters, source cards)

## Customization

### Adding New Actions

1. Create a new action util in `shared/actions/`:
```typescript
import z from 'zod'
import { AgentActionUtil } from './AgentActionUtil'

const MyAction = z.object({
  _type: z.literal('myAction'),
  // ... your fields
}).meta({
  title: 'My Action',
  description: 'What this action does'
})

export class MyActionUtil extends AgentActionUtil<MyAction> {
  static override type = 'myAction' as const

  override getSchema() {
    return MyAction
  }

  override applyAction(action, helpers) {
    // Implementation
  }
}
```

2. Register it in `shared/AgentUtils.ts`:
```typescript
import { MyActionUtil } from './actions/MyActionUtil'

export const AGENT_ACTION_UTILS = [
  // ... existing actions
  MyActionUtil,
]
```

### Adding New Prompt Parts

1. Create a new prompt part util in `shared/parts/`:
```typescript
export class MyPromptPartUtil extends PromptPartUtil<MyPromptPart> {
  static override type = 'myPart' as const

  override getPart() {
    return { type: 'myPart', data: /* gather data */ }
  }

  override buildContent(part) {
    return ["Information to send to model"]
  }
}
```

2. Register it in `shared/AgentUtils.ts`

### Adding New Models

Add to `worker/models.ts`:
```typescript
export const AGENT_MODEL_DEFINITIONS = {
  // ...
  'my-model': {
    name: 'my-model',
    id: 'provider/model-id',
    provider: 'openrouter',
  },
}
```

## API Routes

The worker exposes these routes:

- `POST /stream` - Agent streaming endpoint
- `POST /unfurl` - URL metadata extraction
- `POST /search` - Web search
- `POST /readable` - Extract readable content

## Security

- All API keys are server-side only (never exposed to client)
- SSRF protection on URL fetching (blocks private IPs)
- Input validation on all endpoints
- Rate limiting (implement based on your needs)

## Performance

- Streaming responses for real-time feedback
- Caching for unfurled URLs and readable content
- Lightweight shape formats sent to model
- Efficient diff-based canvas updates

## Future Enhancements

The architecture supports future capabilities:

- Executable workflows on canvas
- Multi-agent modes (Optimist, Skeptic, Editor)
- Board versioning and time travel
- Evidence grading with confidence badges
- Export to Markdown/slides
- Real-time collaboration

## Contributing

Found a bug? Please [submit an issue](https://github.com/jayteealao/Lattice/issues).

## License

MIT License - see LICENSE.md

## Credits

Built on the [tldraw Agent Starter Kit](https://github.com/tldraw/tldraw/tree/main/templates/agent).

## Support

For questions or help:
- Check the [tldraw docs](https://tldraw.dev)
- Review existing issues
- Create a new issue with details

---

**Made with tldraw**
