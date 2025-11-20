# LLM Observability with Vercel AI SDK, SigNoz, and Datadog

A complete Next.js application demonstrating observability for AI/LLM interactions using Vercel AI SDK, OpenTelemetry, with dual export to both SigNoz and Datadog.

## Features

- 🤖 **AI Chat Interface** - Interactive chat powered by OpenAI GPT-3.5-turbo
- 📊 **Full Observability** - Automatic tracing of all AI function calls
- 🔍 **OpenTelemetry Integration** - Standardized telemetry collection
- 📈 **Dual Observability** - Send traces to both SigNoz and Datadog simultaneously
- ⚡ **Streaming Responses** - Real-time AI responses with streaming support

## Prerequisites

- Node.js 18+ and npm/yarn
- OpenAI API key ([Get one here](https://platform.openai.com/api-keys))
- Observability setup (at least one):
  - **SigNoz**: Account with ingestion key ([Sign up](https://signoz.io/cloud/)) or self-hosted instance
  - **Datadog**: Account with API key ([Get API key](https://app.datadoghq.com/organization-settings/api-keys))

## Quick Start

### 1. Clone and Install

```bash
npm install
```

### 2. Configure Environment Variables

Copy the example environment file:

```bash
cp .env.example .env
```

Edit `.env` and add your credentials:

```env
# Required: OpenAI API Key
OPENAI_API_KEY=sk-your-openai-key-here

# SigNoz Configuration (required for SigNoz)
SIGNOZ_ENDPOINT=https://ingest.us.signoz.cloud:443/v1/traces
SIGNOZ_INGESTION_KEY=your-signoz-ingestion-key

# For Self-Hosted SigNoz:
# SIGNOZ_ENDPOINT=http://localhost:4318/v1/traces
# SIGNOZ_INGESTION_KEY=

# Datadog Configuration (optional - enables dual observability)
DATADOG_API_KEY=your_datadog_api_key_here
DATADOG_SITE=datadoghq.com  # or datadoghq.eu for EU

# Optional: Customize service name
OTEL_SERVICE_NAME=llm-o11y-app
```

**Note:** You can configure both SigNoz and Datadog simultaneously. Traces will be sent to both destinations automatically.

### 3. Run the Application

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. View Traces

**In SigNoz:**
1. Start chatting with the AI assistant
2. Open your SigNoz dashboard (http://localhost:8080 for self-hosted)
3. Navigate to the **Traces** section
4. Filter by service name: `llm-o11y-app`
5. Click on any trace to see detailed span information

**In Datadog (if configured):**
1. Open [Datadog APM](https://app.datadoghq.com/apm)
2. Navigate to **Traces** or **Services**
3. Filter by service: `llm-o11y-app`
4. View detailed trace information with AI function call spans

Both dashboards will show:
- Request/response data
- Duration and latency
- Custom metadata
- AI model information

## Project Structure

```
llm-o11y/
├── app/
│   ├── api/
│   │   └── chat/
│   │       └── route.ts          # AI chat API with telemetry
│   ├── layout.tsx                 # Root layout
│   ├── page.tsx                   # Main chat UI
│   └── globals.css                # Global styles
├── instrumentation.ts             # OpenTelemetry setup
├── next.config.mjs                # Next.js config
├── package.json
└── README.md
```

## How It Works

### OpenTelemetry Instrumentation

The `instrumentation.ts` file automatically sets up OpenTelemetry when your Next.js app starts:

- Configures trace exporter(s) to send data to SigNoz and/or Datadog
- Uses environment variables for flexible configuration
- Supports dual export - sends traces to both destinations simultaneously
- Supports both SigNoz Cloud and self-hosted instances
- Supports all Datadog sites (US, EU, etc.)

### AI Telemetry

In `app/api/chat/route.ts`, telemetry is enabled on AI calls:

```typescript
experimental_telemetry: {
  isEnabled: true,
  functionId: 'chat-completion',
  metadata: {
    model: 'gpt-3.5-turbo',
    provider: 'openai',
    timestamp: new Date().toISOString(),
  },
}
```

This automatically creates spans for:
- AI function call duration
- Input prompts (if `recordInputs: true`)
- Output responses (if `recordOutputs: true`)
- Custom metadata

## Telemetry Options

You can customize telemetry behavior:

```typescript
experimental_telemetry: {
  isEnabled: true,
  recordInputs: true,      // Record input prompts (default: true)
  recordOutputs: true,      // Record output responses (default: true)
  functionId: 'my-function', // Custom function identifier
  metadata: {               // Custom metadata
    userId: 'user123',
    feature: 'chat',
  },
}
```

**Privacy Note**: Set `recordInputs: false` or `recordOutputs: false` if you need to exclude sensitive data from traces.

## Debugging

To see detailed OpenTelemetry logs, update `instrumentation.ts`:

```typescript
diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.DEBUG)
```

## Learn More

- [Vercel AI SDK Documentation](https://sdk.vercel.ai/docs)
- [SigNoz Documentation](https://signoz.io/docs/)
- [OpenTelemetry Documentation](https://opentelemetry.io/docs/)

## License

MIT

