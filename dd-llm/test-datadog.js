// Quick test to verify Datadog configuration
import './load-env.js';

console.log('=== Datadog Configuration Check ===\n');
console.log('DD_API_KEY:', process.env.DD_API_KEY ? `SET (${process.env.DD_API_KEY.substring(0, 10)}...)` : '❌ NOT SET');
console.log('DD_SITE:', process.env.DD_SITE || '❌ NOT SET');
console.log('DD_LLMOBS_ENABLED:', process.env.DD_LLMOBS_ENABLED || '❌ NOT SET');
console.log('DD_LLMOBS_ML_APP:', process.env.DD_LLMOBS_ML_APP || '❌ NOT SET');
console.log('OPENAI_API_KEY:', process.env.OPENAI_API_KEY ? 'SET' : '❌ NOT SET');
console.log('\n=== Checking dd-trace ===');

try {
  // Check if dd-trace is loaded
  const tracer = await import('dd-trace');
  console.log('✅ dd-trace is loaded');
  console.log('Tracer initialized:', tracer.default ? 'Yes' : 'No');
} catch (error) {
  console.log('❌ Error loading dd-trace:', error.message);
}

console.log('\n=== Test Complete ===');


