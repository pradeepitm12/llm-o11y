import { NodeSDK } from '@opentelemetry/sdk-node'
import { OTLPHttpJsonTraceExporter, BatchSpanProcessor } from '@opentelemetry/sdk-trace-base'
import { LangfuseSpanProcessor } from '@langfuse/otel'
import { diag, DiagConsoleLogger, DiagLogLevel } from '@opentelemetry/api'

export function register() {
  // Set diag log level to ERROR (set to DEBUG when debugging)
  diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.ERROR)

  // Get configuration from environment variables
  const serviceName = process.env.OTEL_SERVICE_NAME || 'llm-o11y-app'

  // Build span processors array
  const spanProcessors = []

  // Add Langfuse span processor if credentials are configured
  if (
    process.env.LANGFUSE_SECRET_KEY &&
    process.env.LANGFUSE_PUBLIC_KEY &&
    process.env.LANGFUSE_BASE_URL
  ) {
    spanProcessors.push(new LangfuseSpanProcessor())
    console.log('[OpenTelemetry] LangfuseSpanProcessor initialized')
  }

  // Add SigNoz exporter if configured
  const signozEndpoint = process.env.SIGNOZ_ENDPOINT
  const signozIngestionKey = process.env.SIGNOZ_INGESTION_KEY

  if (signozEndpoint) {
    const signozHeaders: Record<string, string> = {}
    if (signozIngestionKey) {
      signozHeaders['signoz-ingestion-key'] = signozIngestionKey
    }

    const signozExporter = new OTLPHttpJsonTraceExporter({
      url: signozEndpoint,
      headers: signozHeaders,
    })

    // Create a batch span processor for SigNoz
    spanProcessors.push(new BatchSpanProcessor(signozExporter))
    console.log('[OpenTelemetry] SigNoz exporter initialized')
  }

  // Initialize OpenTelemetry SDK with all span processors
  if (spanProcessors.length > 0) {
    const sdk = new NodeSDK({
      serviceName: serviceName,
      spanProcessors: spanProcessors,
    })

    sdk.start()
    console.log('[OpenTelemetry] SDK started with', spanProcessors.length, 'span processor(s)')
  } else {
    console.warn('[OpenTelemetry] No span processors configured. Please set up Langfuse or SigNoz.')
  }
}

