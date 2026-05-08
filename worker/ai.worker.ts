import { WebWorkerMLCEngineHandler } from "@mlc-ai/web-llm";

/**
 * Oneall AI Worker
 * This script runs in a separate thread.
 * It handles model loading, inference, and GPU communication.
 */

let handler: WebWorkerMLCEngineHandler;

// This listener catches messages from our main React app
self.onmessage = (msg: MessageEvent) => {
  if (!handler) {
    // Initialize the handler on the first message
    handler = new WebWorkerMLCEngineHandler();
  }
  // Pass the message to the WebLLM engine handler
  handler.onmessage(msg);
};