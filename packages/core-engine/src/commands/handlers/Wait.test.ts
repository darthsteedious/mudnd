import { describe, it, expect } from 'vitest';
import { WaitHandler } from './Wait';

describe('WaitHandler', () => {
  const handler = new WaitHandler();

  describe('execute', () => {
    it('should return success with wait message', () => {
      const result = handler.execute();

      expect(result.success).toBe(true);
      expect(result.message).toContain('wait');
      expect(result.stateChanges).toHaveLength(1);
      expect(result.stateChanges[0]).toEqual({
        type: 'player:wait',
        payload: { turns: 1 }
      });
    });

    it('should always succeed', () => {
      // Wait should always succeed regardless of state
      const result = handler.execute();

      expect(result.success).toBe(true);
    });
  });
});