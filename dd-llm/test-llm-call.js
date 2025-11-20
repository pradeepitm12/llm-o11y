// Test script to make an LLM call and verify Datadog tracing
import './load-env.js';
import { OpenAI } from 'openai';

console.log('=== Testing LLM Call with Datadog Tracing ===\n');

// Verify environment
console.log('Environment Check:');
console.log('  DD_API_KEY:', process.env.DD_API_KEY ? '✅ SET' : '❌ NOT SET');
console.log('  DD_SITE:', process.env.DD_SITE || '❌ NOT SET');
console.log('  DD_LLMOBS_ENABLED:', process.env.DD_LLMOBS_ENABLED || '❌ NOT SET');
console.log('  OPENAI_API_KEY:', process.env.OPENAI_API_KEY ? '✅ SET' : '❌ NOT SET');
console.log('');

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

console.log('Making OpenAI API call...');
console.log('(This should be automatically traced by Datadog)\n');

try {
  const startTime = Date.now();
  
  const completion = await openai.chat.completions.create({
    model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    messages: [
      { role: 'user', content: 'Say "Hello from Datadog test" in one sentence.' }
    ],
    temperature: 0.7,
  });

  const duration = Date.now() - startTime;

  console.log('✅ LLM Call Successful!');
  console.log('Response:', completion.choices[0]?.message?.content);
  console.log('Model:', completion.model);
  console.log('Duration:', duration + 'ms');
  console.log('Token Usage:', completion.usage);
  console.log('');
  console.log('📊 This call should appear in Datadog in 1-2 minutes.');
  console.log('   Go to: https://app.datadoghq.com/llm-observability/traces');
  console.log('   (Or your site: https://app.' + process.env.DD_SITE + '/llm-observability/traces)');
  console.log('   Look for service: llm-chat-app');
  
} catch (error) {
  console.error('❌ Error making LLM call:', error.message);
  if (error.response) {
    console.error('Response:', error.response);
  }
  process.exit(1);
}


