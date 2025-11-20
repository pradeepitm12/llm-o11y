import { initLogger } from 'braintrust'

// Singleton Braintrust logger used in API routes.
// Requires BRAINTRUST_API_KEY in .env
export const braintrustLogger =
  process.env.BRAINTRUST_API_KEY
    ? initLogger({
        projectName: process.env.BRAINTRUST_PROJECT_NAME || 'llm-o11y',
        apiKey: process.env.BRAINTRUST_API_KEY,
      })
    : null

