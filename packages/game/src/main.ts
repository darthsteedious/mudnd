#!/usr/bin/env node

/**
 * MUDND - Main Entry Point
 *
 * AI-Powered D&D MUD Game
 * A text-based multiplayer dungeon game with AI-driven narration.
 */

import { GameOrchestrator } from './GameOrchestrator';
import { AIService } from '@mudnd/ai-service';

async function main(): Promise<void> {
  // Parse command line arguments
  const args = process.argv.slice(2);
  const headless = args.includes('--headless');
  const noAI = args.includes('--no-ai');
  const ollamaHost = process.env.OLLAMA_HOST ?? 'http://localhost:11434';

  // Create AI service if available
  let aiService: AIService | undefined;

  if (!noAI) {
    try {
      aiService = new AIService({ ollamaHost });
      const available = await aiService.isAvailable();
      if (available) {
        console.log('AI Service connected at', ollamaHost);
      } else {
        console.log('AI Service unavailable - running in static mode');
        aiService = undefined;
      }
    } catch (error) {
      console.log('AI Service unavailable - running in static mode');
      aiService = undefined;
    }
  }

  // Create and start game
  const game = new GameOrchestrator({
    aiService,
    headless
  });

  // Handle graceful shutdown
  process.on('SIGINT', async () => {
    console.log('\n\nShutting down...');
    const session = game.getSession();
    if (session) {
      console.log('Game progress has been auto-saved.');
    }
    process.exit(0);
  });

  // Start the game
  try {
    await game.start();
  } catch (error) {
    console.error('Game error:', error);
    process.exit(1);
  }
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});