// Test script with detailed debugging
import './load-env.js';
import { OpenAI } from 'openai';

console.log('=== Detailed Datadog Debug Test ===\n');

// Check environment
console.log('Environment Variables:');
console.log('  DD_API_KEY:', process.env.DD_API_KEY ? `SET (${process.env.DD_API_KEY.substring(0, 15)}...)` : '❌ NOT SET');
console.log('  DD_SITE:', process.env.DD_SITE || '❌ NOT SET');
console.log('  DD_LLMOBS_ENABLED:', process.env.DD_LLMOBS_ENABLED || '❌ NOT SET');
console.log('  DD_LLMOBS_ML_APP:', process.env.DD_LLMOBS_ML_APP || '❌ NOT SET');
console.log('  OPENAI_API_KEY:', process.env.OPENAI_API_KEY ? '✅ SET' : '❌ NOT SET');
console.log('');

// Check dd-trace
console.log('Checking dd-trace...');
try {
  const tracer = await import('dd-trace');
  console.log('  ✅ dd-trace imported');
  console.log('  Tracer available:', !!tracer.default);
  
  // Check if tracer is initialized
  if (tracer.default) {
    console.log('  Tracer initialized:', tracer.default._tracer ? 'Yes' : 'No');
    console.log('  Service:', tracer.default._tracer?._service || 'Not set');
  }
} catch (error) {
  console.log('  ❌ Error:', error.message);
}

console.log('\n=== Making Test LLM Call ===\n');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

try {
  console.log('Calling OpenAI API...');
  const startTime = Date.now();
  
  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'user', content: 'Say "Datadog test successful" in exactly those words.' }
    ],
  });

  const duration = Date.now() - startTime;
  
  console.log('✅ Call completed successfully!');
  console.log('  Response:', completion.choices[0]?.message?.content);
  console.log('  Model:', completion.model);
  console.log('  Duration:', duration + 'ms');
  console.log('  Tokens:', completion.usage);
  console.log('');
  console.log('📊 Next steps:');
  console.log('  1. Wait 2-3 minutes');
  console.log('  2. Go to: https://app.' + (process.env.DD_SITE || 'datadoghq.com') + '/llm-observability/traces');
  console.log('  3. Set time range to "Last 15 minutes"');
  console.log('  4. Look for service: ' + (process.env.DD_LLMOBS_ML_APP || 'llm-chat-app'));
  console.log('');
  console.log('If you still don\'t see traces, check:');
  console.log('  - DD_SITE matches your Datadog account URL');
  console.log('  - API key has APM/Tracing permissions');
  console.log('  - No firewall blocking Datadog endpoints');
  
} catch (error) {
  console.error('❌ Error:', error.message);
  if (error.response) {
    console.error('Response status:', error.response.status);
    console.error('Response data:', error.response.data);
  }
  process.exit(1);
}


