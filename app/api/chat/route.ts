import { openai } from '@ai-sdk/openai'
import { streamText } from 'ai'
import { braintrustLogger } from '@/lib/braintrust'

// Use Node.js runtime
export const runtime = 'nodejs'

export async function POST(req: Request) {
  const { messages } = await req.json()

  console.log('[llm-o11y] Incoming /api/chat request, messages count:', messages?.length ?? 0)

  // Start Braintrust logging
  const startTime = Date.now()
  let fullResponse = ''

  if (braintrustLogger) {
    console.log('[llm-o11y] Braintrust logger initialized')
  } else {
    console.log('[llm-o11y] Braintrust not configured (check BRAINTRUST_API_KEY env var)')
  }

  try {
    // Enable Vercel AI telemetry
    // This automatically creates OpenTelemetry spans that will be sent to:
    // - Langfuse (via LangfuseSpanProcessor in instrumentation.ts)
    // - SigNoz (via BatchSpanProcessor in instrumentation.ts)
    const result = await streamText({
      model: openai('gpt-3.5-turbo'),
      messages,
      experimental_telemetry: {
        isEnabled: true,
        functionId: 'chat-completion',
        metadata: {
          model: 'gpt-3.5-turbo',
          provider: 'openai',
          timestamp: new Date().toISOString(),
        },
      },
      onFinish: async (event) => {
        // Collect the full response for Braintrust logging
        fullResponse = event.text

        // Log to Braintrust using type assertion to work around TypeScript types
        if (braintrustLogger) {
          try {
            await (braintrustLogger as any).log({
              name: 'chat-completion',
              input: { messages },
              output: fullResponse,
              metadata: {
                model: 'gpt-3.5-turbo',
                provider: 'openai',
                usage: event.usage,
                finishReason: event.finishReason,
                timestamp: new Date().toISOString(),
              },
              metrics: {
                duration: Date.now() - startTime,
              },
            })
            console.log('[llm-o11y] Braintrust trace logged successfully')
          } catch (btErr) {
            console.error('[llm-o11y] Error logging to Braintrust:', btErr)
          }
        }
      },
    })

    console.log('[llm-o11y] /api/chat completed, streaming response')
    return result.toDataStreamResponse()
  } catch (err) {
    console.error('[llm-o11y] Error in /api/chat:', err)
    
    // Log error to Braintrust
    if (braintrustLogger) {
      try {
        await (braintrustLogger as any).log({
          name: 'chat-completion',
          input: { messages },
          output: null,
          error: String(err),
          metadata: {
            model: 'gpt-3.5-turbo',
            provider: 'openai',
            timestamp: new Date().toISOString(),
          },
          metrics: {
            duration: Date.now() - startTime,
          },
        })
      } catch (btErr) {
        console.error('[llm-o11y] Error logging error to Braintrust:', btErr)
      }
    }

    throw err
  }
}

