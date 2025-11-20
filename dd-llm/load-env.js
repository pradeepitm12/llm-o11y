// This file loads environment variables before dd-trace initializes
// It's imported via NODE_OPTIONS before dd-trace/initialize.mjs
import { config } from 'dotenv';
config();

