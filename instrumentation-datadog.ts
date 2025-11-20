// Datadog instrumentation for Next.js
// This file initializes dd-trace before other modules load

export async function register() {
  // Load environment variables
  if (typeof process !== 'undefined' && process.env) {
    // Map DATADOG_* env vars to DD_* format if needed
    if (process.env.DATADOG_API_KEY && !process.env.DD_API_KEY) {
      process.env.DD_API_KEY = process.env.DATADOG_API_KEY;
    }
    if (process.env.DATADOG_SITE && !process.env.DD_SITE) {
      process.env.DD_SITE = process.env.DATADOG_SITE;
    }
    
    // Set LLM Observability config
    if (!process.env.DD_LLMOBS_ENABLED) {
      process.env.DD_LLMOBS_ENABLED = '1';
    }
    if (!process.env.DD_LLMOBS_ML_APP) {
      process.env.DD_LLMOBS_ML_APP = 'llm-o11y-nextjs';
    }
  }

  // Initialize dd-trace
  try {
    // Import and initialize dd-trace
    const tracer = await import('dd-trace');
    
    if (tracer.default) {
      tracer.default.init({
        service: process.env.DD_LLMOBS_ML_APP || 'llm-o11y-nextjs',
        env: process.env.NODE_ENV || 'development',
        version: '1.0.0',
        logInjection: true,
      });
      
      console.log('[Datadog] dd-trace initialized for Next.js');
      console.log('[Datadog] Service:', process.env.DD_LLMOBS_ML_APP || 'llm-o11y-nextjs');
      console.log('[Datadog] Site:', process.env.DD_SITE || 'datadoghq.com');
    }
  } catch (error) {
    console.error('[Datadog] Failed to initialize dd-trace:', error);
  }
}


