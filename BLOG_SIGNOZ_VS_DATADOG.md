# Why SigNoz Saved Us a Day: A Real-World Comparison with Datadog for LLM Observability

*How we spent a full day fighting Datadog, then got SigNoz working in minutes*

---

## The Setup: Building LLM Observability for Our Next.js App

We were building a Next.js application with LLM chat functionality using the Vercel AI SDK. Like any good engineering team, we wanted observability - to see what our LLM calls were doing, how long they took, what tokens were being used, and where errors occurred.

We had two options on the table:
1. **Datadog** - The industry giant, everyone's heard of it
2. **SigNoz** - Open-source, OpenTelemetry-native, less known

We decided to try both. What happened next was... educational.

---

## The Datadog Experience: A Day of Frustration

### The Initial Optimism

We started with Datadog. After all, it's the market leader. Their documentation looked comprehensive. They had a dedicated "LLM Observability" product. How hard could it be?

**Hour 1-2: Following the Docs**

We followed Datadog's documentation to the letter:
- Installed `dd-trace`
- Set up environment variables
- Configured the initialization

Everything seemed straightforward. We expected to see traces in Datadog within minutes.

**Hour 3-4: The First Red Flags**

No traces appeared. We checked:
- ✅ Environment variables were set correctly
- ✅ API keys were valid
- ✅ The app was running
- ❌ But no traces in Datadog

We assumed it was a configuration issue. We tried different initialization patterns, different import orders, different configuration options. Still nothing.

**Hour 5-6: The Debugging Spiral**

We added console logs everywhere. We checked initialization order. We verified the `dd-trace` package was actually loading. We read GitHub issues. We tried alternative approaches.

The problem? **Silent failures**. `dd-trace` doesn't throw errors when it can't instrument something. It just... doesn't work. And you only find out by checking the Datadog dashboard and seeing nothing.

**Hour 7-8: The Realization**

We created a simple Express.js test app with the direct OpenAI SDK. It worked immediately. Traces appeared in Datadog within seconds.

That's when we understood the problem: **Datadog's auto-instrumentation only works with the direct `openai` package, not with the Vercel AI SDK**.

### The Core Issues We Discovered

**1. SDK Incompatibility**

Datadog's `dd-trace` has built-in auto-instrumentation for the `openai` package. But we were using the Vercel AI SDK (`@ai-sdk/openai` and `ai` package), which is a wrapper around OpenAI.

```typescript
// What we were using (doesn't work with dd-trace)
import { openai } from '@ai-sdk/openai';
import { streamText } from 'ai';

await streamText({
  model: openai('gpt-3.5-turbo'),
  messages,
});

// What dd-trace expects (works, but we'd lose streaming features)
import { OpenAI } from 'openai';
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
await openai.chat.completions.create({ ... });
```

**2. Framework Initialization Complexity**

Next.js has a complex initialization process. The `instrumentation.ts` hook runs, but the timing relative to module imports is uncertain. `dd-trace` needs to patch modules **before** they're imported, but Next.js may have already loaded modules during build/compilation.

**3. OpenTelemetry Conflicts**

We already had OpenTelemetry set up for other observability tools. `dd-trace` and OpenTelemetry don't play well together - they both try to patch the same Node.js modules, causing conflicts.

**4. Documentation Mismatch**

Datadog's documentation assumes simple use cases:
- Express.js apps
- Direct OpenAI SDK
- No existing observability setup

Our reality was:
- Next.js App Router
- Vercel AI SDK
- Existing OpenTelemetry infrastructure

The docs didn't cover our scenario.

### The Final Verdict on Datadog

After a full day of troubleshooting, we had two options:
1. **Rewrite our code** to use the direct OpenAI SDK (losing Vercel AI SDK's streaming features)
2. **Manual instrumentation** (adding `dd-trace` spans manually around every LLM call)

Neither was appealing. We wanted something that "just worked" with our existing setup.

---

## The SigNoz Experience: It Just Worked

### The Setup (5 Minutes)

Frustrated with Datadog, we decided to try SigNoz. Here's what we did:

**1. Added SigNoz to our existing OpenTelemetry setup:**

```typescript
// instrumentation.ts
import { OTLPHttpJsonTraceExporter, BatchSpanProcessor } from '@opentelemetry/sdk-trace-base';

// Add SigNoz exporter if configured
const signozEndpoint = process.env.SIGNOZ_ENDPOINT;
if (signozEndpoint) {
  const signozExporter = new OTLPHttpJsonTraceExporter({
    url: signozEndpoint,
    headers: signozIngestionKey ? {
      'signoz-ingestion-key': signozIngestionKey
    } : {},
  });
  
  spanProcessors.push(new BatchSpanProcessor(signozExporter));
  console.log('[OpenTelemetry] SigNoz exporter initialized');
}
```

**2. Set environment variables:**

```env
SIGNOZ_ENDPOINT=https://ingest.us.signoz.cloud:443/v1/traces
SIGNOZ_INGESTION_KEY=your-key-here
```

**3. That's it.**

We restarted the app. Made a chat request. Opened SigNoz dashboard. **Traces were there immediately.**

### Why SigNoz Worked So Easily

**1. OpenTelemetry Native**

SigNoz is built on OpenTelemetry from the ground up. It speaks the standard OTLP protocol. No proprietary SDKs, no special initialization, no module patching.

The Vercel AI SDK has built-in OpenTelemetry support via `experimental_telemetry`:

```typescript
await streamText({
  model: openai('gpt-3.5-turbo'),
  messages,
  experimental_telemetry: {
    isEnabled: true,
    functionId: 'chat-completion',
  },
});
```

This creates OpenTelemetry spans automatically. SigNoz just receives them via OTLP. **No compatibility issues.**

**2. Works with Existing Setup**

We already had OpenTelemetry configured. SigNoz just needed an additional exporter. We didn't have to:
- Remove existing observability tools
- Change our code architecture
- Deal with conflicting instrumentation systems

**3. Framework Agnostic**

OpenTelemetry works the same way in Next.js, Express, or any Node.js framework. The initialization in `instrumentation.ts` is standard Next.js pattern. No special timing requirements, no module patching conflicts.

**4. Clear Integration Path**

The integration was straightforward:
- Vercel AI SDK → OpenTelemetry spans (automatic)
- OpenTelemetry → OTLP exporter → SigNoz (standard protocol)

No abstraction layers to break, no SDK mismatches, no silent failures.

---

## Side-by-Side Comparison

| Aspect | Datadog | SigNoz |
|--------|---------|--------|
| **Setup Time** | 8+ hours (still didn't work) | 5 minutes |
| **SDK Compatibility** | Only direct `openai` package | Works with Vercel AI SDK |
| **Framework Support** | Complex Next.js setup | Standard OpenTelemetry |
| **Existing OTel Setup** | Conflicts with OpenTelemetry | Works seamlessly |
| **Code Changes Required** | Major rewrite or manual spans | Zero (uses existing telemetry) |
| **Documentation Match** | Assumes simple use cases | Standard OpenTelemetry docs |
| **Error Visibility** | Silent failures | Clear initialization logs |
| **Protocol** | Proprietary (`dd-trace`) | Standard (OTLP) |

---

## The Technical Deep Dive: Why This Happened

### Datadog's Approach: Proprietary SDK

Datadog uses `dd-trace`, a proprietary SDK that:
- Patches Node.js modules at runtime
- Has built-in instrumentation for specific packages
- Requires exact package names (`openai`, not `@ai-sdk/openai`)
- Conflicts with other instrumentation systems

**The problem:** This approach is fragile. It breaks when:
- You use wrapper libraries (like Vercel AI SDK)
- You have existing OpenTelemetry setup
- Your framework has complex initialization (like Next.js)
- Module loading order is unpredictable

### SigNoz's Approach: Open Standards

SigNoz uses OpenTelemetry, an industry standard that:
- Works with any OpenTelemetry-compatible SDK
- Uses standard protocols (OTLP)
- Doesn't require module patching
- Plays well with other observability tools

**The advantage:** This approach is robust. It works because:
- Vercel AI SDK emits OpenTelemetry spans natively
- Standard protocol means no vendor lock-in
- Can send to multiple backends simultaneously
- Framework-agnostic

---

## What We Learned

### 1. Standards Matter

OpenTelemetry is an industry standard for a reason. When tools use standards, they work together. When tools use proprietary approaches, you get locked in and compatibility issues.

### 2. "It Should Work" Doesn't Mean "It Will Work"

Datadog's documentation made it seem like it should work with any OpenAI usage. But the reality was more nuanced - it only works with specific patterns.

### 3. Silent Failures Are the Worst

`dd-trace` failing silently made debugging incredibly difficult. We spent hours not knowing if the problem was configuration, timing, or fundamental incompatibility.

### 4. Open Source Can Be Better

SigNoz being open-source and OpenTelemetry-native meant:
- No vendor lock-in
- Standard protocols
- Works with our existing setup
- Clear integration path

### 5. Time to Value Matters

We spent a day on Datadog and got nowhere. We spent 5 minutes on SigNoz and had full observability. That's a 96x difference in time to value.

---

## The Verdict

**For our use case (Next.js + Vercel AI SDK + existing OpenTelemetry):**

✅ **SigNoz:** Works out of the box, 5-minute setup, no code changes  
❌ **Datadog:** Requires major architectural changes or manual instrumentation

**For simple Express.js apps with direct OpenAI SDK:**

✅ **Both work**, but SigNoz is still easier (standard OpenTelemetry vs proprietary SDK)

**For teams already using OpenTelemetry:**

✅ **SigNoz:** Seamless integration  
❌ **Datadog:** Conflicts and complexity

---

## Our Recommendation

If you're building modern applications with:
- Next.js or other modern frameworks
- Vercel AI SDK or other abstraction layers
- Existing observability infrastructure
- Need for multiple observability backends

**Choose SigNoz.** It's built on standards, works with your existing setup, and gets you observability in minutes, not days.

If you have a simple Express.js app with direct SDK usage and no existing observability, both can work, but SigNoz's OpenTelemetry approach is more future-proof and flexible.

---

## The Code That Made It Work

For reference, here's the complete setup that worked:

**`instrumentation.ts`:**
```typescript
import { NodeSDK } from '@opentelemetry/sdk-node';
import { OTLPHttpJsonTraceExporter, BatchSpanProcessor } from '@opentelemetry/sdk-trace-base';

export function register() {
  const spanProcessors = [];
  
  // SigNoz exporter
  const signozEndpoint = process.env.SIGNOZ_ENDPOINT;
  if (signozEndpoint) {
    const signozExporter = new OTLPHttpJsonTraceExporter({
      url: signozEndpoint,
      headers: process.env.SIGNOZ_INGESTION_KEY ? {
        'signoz-ingestion-key': process.env.SIGNOZ_INGESTION_KEY
      } : {},
    });
    spanProcessors.push(new BatchSpanProcessor(signozExporter));
  }
  
  const sdk = new NodeSDK({
    serviceName: process.env.OTEL_SERVICE_NAME || 'llm-o11y-app',
    spanProcessors,
  });
  
  sdk.start();
}
```

**`app/api/chat/route.ts`:**
```typescript
import { streamText } from 'ai';
import { openai } from '@ai-sdk/openai';

export async function POST(req: Request) {
  const { messages } = await req.json();
  
  const result = await streamText({
    model: openai('gpt-3.5-turbo'),
    messages,
    experimental_telemetry: {
      isEnabled: true,
      functionId: 'chat-completion',
    },
  });
  
  return result.toDataStreamResponse();
}
```

**Environment variables:**
```env
SIGNOZ_ENDPOINT=https://ingest.us.signoz.cloud:443/v1/traces
SIGNOZ_INGESTION_KEY=your-key-here
OTEL_SERVICE_NAME=llm-o11y-app
```

That's it. Three files, a few environment variables, and you have full LLM observability.

---

## Conclusion

We went from a full day of frustration with Datadog to 5 minutes of success with SigNoz. The difference wasn't just in the tools - it was in the approach.

**Datadog's proprietary approach** created compatibility issues, conflicts, and complexity.  
**SigNoz's standards-based approach** worked seamlessly with our existing setup.

Sometimes, the "industry standard" isn't the best choice. Sometimes, the open-source tool built on open standards is the better fit.

For LLM observability in modern Next.js applications, **SigNoz is the clear winner**.

---

*Have you had similar experiences with observability tools? Share your story in the comments below!*

---

## About the Author

[Your name/bio here]

This blog post is based on real-world experience integrating observability tools into a production Next.js application. All code examples and comparisons are from actual implementation attempts.

---

**Tags:** #Observability #SigNoz #Datadog #OpenTelemetry #LLM #Next.js #VercelAISDK #DevOps


