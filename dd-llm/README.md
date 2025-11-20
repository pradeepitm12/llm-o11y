# LLM Chat App with Datadog Observability

A basic LLM chat application that sends observability data to Datadog using the Datadog LLM Observability SDK.

## Features

- 🤖 Simple chat interface with OpenAI
- 📊 Automatic LLM observability tracing with Datadog
- 🌐 Web-based UI for easy interaction
- 🔧 RESTful API for programmatic access

## Prerequisites

- Node.js (v18 or higher)
- Datadog API key ([Get it here](https://app.datadoghq.com/organization-settings/api-keys))
- OpenAI API key ([Get it here](https://platform.openai.com/api-keys))

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   
   Create a `.env` file in the root directory:
   ```bash
   cp .env.example .env
   ```
   
   Then edit `.env` and add your API keys:
   ```env
   DD_API_KEY=your_datadog_api_key_here
   DD_SITE=datadoghq.com
   DD_TRACE_AGENT_URL=https://trace-intake.datadoghq.com
   DD_LLMOBS_ENABLED=1
   DD_LLMOBS_ML_APP=llm-chat-app
   OPENAI_API_KEY=your_openai_api_key_here
   OPENAI_MODEL=gpt-4o-mini
   PORT=8080
   ```
   
   **Note:** `DD_TRACE_AGENT_URL` enables agentless mode, sending traces directly to Datadog cloud without requiring a local agent. For different sites, use:
   - US1: `https://trace-intake.datadoghq.com`
   - US3: `https://trace-intake.us3.datadoghq.com`
   - US5: `https://trace-intake.us5.datadoghq.com`
   - EU: `https://trace-intake.datadoghq.eu`
   - AP1: `https://trace-intake.ap1.datadoghq.com`
   - AP2: `https://trace-intake.ap2.datadoghq.com`
   
   **Note:** For `DD_SITE`, use:
   - `datadoghq.com` for US1 (default)
   - `us3.datadoghq.com` for US3
   - `us5.datadoghq.com` for US5
   - `datadoghq.eu` for EU
   - `ap1.datadoghq.com` for AP1
   - `ap2.datadoghq.com` for AP2

3. **Start the application:**
   ```bash
   npm start
   ```

   Or for development:
   ```bash
   npm run dev
   ```

   The app will start on `http://localhost:8080`

## Usage

### Web Interface

1. Open your browser and navigate to `http://localhost:8080`
2. Optionally set a system prompt to customize the assistant's behavior
3. Type your message and click "Send Message" or press Enter
4. View the response from the LLM

### API Endpoint

You can also interact with the chat API programmatically:

```bash
curl -X POST http://localhost:8080/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "What is the capital of France?",
    "systemPrompt": "You are a helpful assistant."
  }'
```

Response:
```json
{
  "response": "The capital of France is Paris.",
  "model": "gpt-4o-mini",
  "usage": {
    "prompt_tokens": 20,
    "completion_tokens": 5,
    "total_tokens": 25
  }
}
```

## Datadog Observability

This application is configured to automatically send LLM observability data to Datadog. The tracing is enabled via:

- `DD_LLMOBS_ENABLED=1` - Enables LLM Observability
- `DD_LLMOBS_ML_APP=llm-chat-app` - Sets the application name
- `DD_API_KEY` - Your Datadog API key
- `DD_SITE` - Your Datadog site (e.g., `datadoghq.com` for US1)

### Viewing Traces

1. Go to the [Datadog LLM Observability page](https://app.datadoghq.com/llm-observability)
2. Navigate to the **Traces** tab
3. You should see traces for each LLM call made through the application

The traces will include:
- Request/response data
- Token usage
- Model information
- Latency metrics
- Error tracking

## Project Structure

```
dd-llm/
├── app.js           # Main application file
├── package.json     # Dependencies and scripts
├── .env.example     # Example environment variables
└── README.md        # This file
```

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DD_API_KEY` | Your Datadog API key | Yes |
| `DD_SITE` | Your Datadog site (e.g., `datadoghq.com` for US1) | Yes |
| `DD_LLMOBS_ENABLED` | Enable LLM Observability (set to 1) | Yes |
| `DD_LLMOBS_ML_APP` | Application name for Datadog | Yes |
| `DD_TRACE_AGENT_URL` | Datadog trace intake URL (for agentless mode) | No |
| `OPENAI_API_KEY` | Your OpenAI API key | Yes |
| `OPENAI_MODEL` | OpenAI model to use (default: gpt-4o-mini) | No |
| `PORT` | Server port (default: 8080) | No |

## Troubleshooting

### Error: ECONNREFUSED 127.0.0.1:8126

**Problem:** The app is trying to connect to a local Datadog Agent, but no agent is running.

**Solution:** Add `DD_TRACE_AGENT_URL` to your `.env` file to enable agentless mode (sending traces directly to Datadog cloud):

```env
DD_TRACE_AGENT_URL=https://trace-intake.datadoghq.com
```

Replace `datadoghq.com` with your site if different (e.g., `us5.datadoghq.com`, `datadoghq.eu`).

**Alternative:** If you prefer to use a local agent, install and run the [Datadog Agent](https://docs.datadoghq.com/agent/).

### No traces appearing in Datadog

1. Verify your `DD_API_KEY` is correct
2. Verify your `DD_SITE` matches your Datadog account (check your Datadog URL)
3. Check that `DD_LLMOBS_ENABLED=1` is set
4. Ensure you're using a supported OpenAI library version
5. Check that both `DD_API_KEY` and `DD_SITE` are set in your `.env` file
6. Add `DD_TRACE_AGENT_URL` to enable agentless mode (see above)

### Application won't start

1. Ensure all dependencies are installed: `npm install`
2. Verify Node.js version is 18 or higher: `node --version`
3. Check that all required environment variables are set

## Next Steps

- Configure [evaluations](https://docs.datadoghq.com/llm_observability/evaluations/) to assess LLM effectiveness
- Add [custom instrumentation](https://docs.datadoghq.com/llm_observability/custom_instrumentation/) for additional context
- Set up alerts and monitors in Datadog

## References

- [Datadog LLM Observability Documentation](https://docs.datadoghq.com/llm_observability/)
- [Datadog LLM Observability Quickstart](https://docs.datadoghq.com/llm_observability/quickstart/?tab=nodejs)
- [OpenAI API Documentation](https://platform.openai.com/docs)

