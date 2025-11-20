import 'dotenv/config';
import express from 'express';
import { OpenAI } from 'openai';

// Initialize Datadog tracing (must be imported before other modules)
// This is handled by NODE_OPTIONS="--import dd-trace/initialize.mjs" in the start script

const app = express();
const port = process.env.PORT || 8080;

// Middleware
app.use(express.json());

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Chat endpoint
app.post('/chat', async (req, res) => {
  try {
    const { message, systemPrompt } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const messages = [];
    
    // Add system prompt if provided
    if (systemPrompt) {
      messages.push({
        role: 'system',
        content: systemPrompt,
      });
    }

    // Add user message
    messages.push({
      role: 'user',
      content: message,
    });

    // Make LLM call - this will be automatically traced by Datadog
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages: messages,
      temperature: 0.7,
    });

    const response = completion.choices[0]?.message?.content || 'No response';

    res.json({
      response: response,
      model: completion.model,
      usage: completion.usage,
    });
  } catch (error) {
    console.error('Error calling OpenAI:', error);
    res.status(500).json({ 
      error: 'Failed to get response from LLM',
      message: error.message 
    });
  }
});

// Simple chat interface endpoint (HTML)
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>LLM Chat App</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          max-width: 800px;
          margin: 50px auto;
          padding: 20px;
          background-color: #f5f5f5;
        }
        .container {
          background: white;
          padding: 30px;
          border-radius: 10px;
          box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        h1 {
          color: #333;
        }
        .chat-box {
          border: 1px solid #ddd;
          border-radius: 5px;
          padding: 15px;
          margin: 20px 0;
          min-height: 200px;
          background-color: #fafafa;
        }
        .input-group {
          margin: 20px 0;
        }
        label {
          display: block;
          margin-bottom: 5px;
          font-weight: bold;
        }
        input, textarea {
          width: 100%;
          padding: 10px;
          border: 1px solid #ddd;
          border-radius: 5px;
          font-size: 14px;
          box-sizing: border-box;
        }
        textarea {
          min-height: 100px;
          resize: vertical;
        }
        button {
          background-color: #632CA6;
          color: white;
          padding: 12px 24px;
          border: none;
          border-radius: 5px;
          cursor: pointer;
          font-size: 16px;
          margin-top: 10px;
        }
        button:hover {
          background-color: #4a1f7a;
        }
        button:disabled {
          background-color: #ccc;
          cursor: not-allowed;
        }
        .response {
          margin-top: 20px;
          padding: 15px;
          background-color: #e8f4f8;
          border-left: 4px solid #632CA6;
          border-radius: 5px;
        }
        .error {
          background-color: #fee;
          border-left-color: #c33;
          color: #c33;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>🤖 LLM Chat App with Datadog Observability</h1>
        <div class="input-group">
          <label for="systemPrompt">System Prompt (optional):</label>
          <textarea id="systemPrompt" placeholder="You are a helpful assistant..."></textarea>
        </div>
        <div class="input-group">
          <label for="message">Your Message:</label>
          <input type="text" id="message" placeholder="Type your message here..." />
        </div>
        <button onclick="sendMessage()" id="sendBtn">Send Message</button>
        <div id="response" class="response" style="display: none;"></div>
      </div>
      <script>
        async function sendMessage() {
          const message = document.getElementById('message').value;
          const systemPrompt = document.getElementById('systemPrompt').value;
          const responseDiv = document.getElementById('response');
          const sendBtn = document.getElementById('sendBtn');
          
          if (!message.trim()) {
            alert('Please enter a message');
            return;
          }
          
          sendBtn.disabled = true;
          sendBtn.textContent = 'Sending...';
          responseDiv.style.display = 'none';
          
          try {
            const response = await fetch('/chat', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ 
                message: message,
                systemPrompt: systemPrompt || undefined
              }),
            });
            
            const data = await response.json();
            
            responseDiv.style.display = 'block';
            if (response.ok) {
              responseDiv.className = 'response';
              responseDiv.innerHTML = \`
                <strong>Response:</strong><br>
                <p>\${data.response}</p>
                <small>Model: \${data.model} | Tokens: \${data.usage?.total_tokens || 'N/A'}</small>
              \`;
            } else {
              responseDiv.className = 'response error';
              responseDiv.innerHTML = \`<strong>Error:</strong> \${data.error || 'Unknown error'}\`;
            }
          } catch (error) {
            responseDiv.style.display = 'block';
            responseDiv.className = 'response error';
            responseDiv.innerHTML = \`<strong>Error:</strong> \${error.message}\`;
          } finally {
            sendBtn.disabled = false;
            sendBtn.textContent = 'Send Message';
          }
        }
        
        // Allow Enter key to send message
        document.getElementById('message').addEventListener('keypress', function(e) {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
          }
        });
      </script>
    </body>
    </html>
  `);
});

// Start server
app.listen(port, () => {
  console.log(`🚀 LLM Chat App running on http://localhost:${port}`);
  console.log(`📊 Datadog LLM Observability enabled`);
  console.log(`🔑 Make sure DD_API_KEY, DD_SITE, and OPENAI_API_KEY are set in your environment`);
  
  // Validate required environment variables
  if (!process.env.DD_API_KEY) {
    console.warn('⚠️  Warning: DD_API_KEY is not set. Datadog tracing may not work.');
  }
  if (!process.env.DD_SITE) {
    console.warn('⚠️  Warning: DD_SITE is not set. Using default: datadoghq.com');
  }
  if (!process.env.OPENAI_API_KEY) {
    console.warn('⚠️  Warning: OPENAI_API_KEY is not set. Chat functionality will not work.');
  }
});

