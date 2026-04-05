/**
 * @mudnd/agent-client
 *
 * AI player agent for automated playtesting and game interaction.
 *
 * @example
 * ```typescript
 * import { AgentSession } from '@mudnd/agent-client';
 * import { Game, World, Player } from '@mudnd/core-engine';
 *
 * // Create game
 * const game = new Game(world, player);
 *
 * // Create agent
 * const agent = new AgentSession(game, {
 *   goals: [{ type: 'explore' }],
 *   maxTurns: 100,
 * });
 *
 * // Run agent
 * const stats = await agent.run();
 * console.log(`Explored ${stats.roomsVisited.size} rooms`);
 * ```
 */

// Main Session
export { AgentSession } from './AgentSession';
export type { AgentSessionOptions } from './AgentSession';

// Actions
export * from './action';

// Perception
export * from './perception';

// Decision
export * from './decision';