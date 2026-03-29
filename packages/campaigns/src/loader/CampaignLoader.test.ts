/**
 * CampaignLoader tests
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { CampaignLoader, type CampaignLoaderOptions, type LoadedCampaign, type CampaignMetadata } from './CampaignLoader';
import { TheForgottenRealm } from '../built-in/TheForgottenRealm';
import type { Campaign } from '../built-in/Campaign';
import { CampaignStateManager } from './CampaignState';

// Create a shared state manager for tests
const stateManager = new CampaignStateManager();

// Mock fs module
vi.mock('fs', async () => {
  const actual = await vi.importActual<typeof fs>('fs');
  return {
    ...actual,
    existsSync: vi.fn(),
    mkdirSync: vi.fn(),
    readdir: vi.fn(),
    readFile: vi.fn(),
    writeFile: vi.fn(),
    unlink: vi.fn(),
    rm: vi.fn(),
    promises: {
      readFile: vi.fn(),
      writeFile: vi.fn(),
      readdir: vi.fn(),
      unlink: vi.fn(),
      rm: vi.fn(),
    },
  };
});

describe('CampaignLoader', () => {
  let loader: CampaignLoader;
  let tempDir: string;

  beforeEach(() => {
    // Create temp directory for tests
    tempDir = path.join(os.tmpdir(), `mudnd-test-${Date.now()}`);

    // Reset mocks
    vi.clearAllMocks();

    // Create loader with temp storage
    loader = new CampaignLoader({
      storagePath: tempDir,
      autoSave: false,
      saveInterval: 60000,
    });
  });

  afterEach(async () => {
    // Dispose loader
    await loader.dispose();
  });

  describe('constructor', () => {
    it('should create loader with default options', () => {
      const defaultLoader = new CampaignLoader();
      expect(defaultLoader).toBeDefined();
    });

    it('should create loader with custom options', () => {
      const customLoader = new CampaignLoader({
        storagePath: '/custom/path',
        autoSave: true,
        saveInterval: 30000,
      });
      expect(customLoader).toBeDefined();
    });
  });

  describe('loadCampaign', () => {
    it('should load a built-in campaign', async () => {
      const campaign = await loader.loadCampaign('the_forgotten_realm');
      expect(campaign).toBeDefined();
      expect(campaign.id).toBe('the_forgotten_realm');
      expect(campaign.name).toBe('The Forgotten Realm');
    });

    it('should return same campaign if already loaded', async () => {
      const campaign1 = await loader.loadCampaign('the_forgotten_realm');
      const campaign2 = await loader.loadCampaign('the_forgotten_realm');
      expect(campaign1).toBe(campaign2);
    });

    it('should throw error for non-existent campaign', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);
      vi.mocked(fs.promises.readFile).mockRejectedValue(new Error('File not found'));

      await expect(loader.loadCampaign('non_existent')).rejects.toThrow();
    });
  });

  describe('loadFromFile', () => {
    it('should load campaign from file', async () => {
      const mockCampaign = {
        ...TheForgottenRealm,
        id: 'test_campaign',
      };

      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.promises.readFile).mockResolvedValue(JSON.stringify(mockCampaign));

      const campaign = await loader.loadFromFile('/path/to/campaign.json');
      expect(campaign).toBeDefined();
      expect(campaign.id).toBe('test_campaign');
    });

    it('should throw error if file not found', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);

      await expect(loader.loadFromFile('/non/existent/path.json')).rejects.toThrow('Campaign file not found');
    });
  });

  describe('loadFromJson', () => {
    it('should load campaign from JSON string', async () => {
      const json = JSON.stringify(TheForgottenRealm);
      const campaign = await loader.loadFromJson(json);
      expect(campaign).toBeDefined();
      expect(campaign.id).toBe('the_forgotten_realm');
    });

    it('should convert date strings to Date objects', async () => {
      const campaignData = {
        ...TheForgottenRealm,
        metadata: {
          ...TheForgottenRealm.metadata,
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-02T00:00:00.000Z',
        },
      };

      const json = JSON.stringify(campaignData);
      const campaign = await loader.loadFromJson(json);

      expect(campaign.metadata.createdAt).toBeInstanceOf(Date);
      expect(campaign.metadata.updatedAt).toBeInstanceOf(Date);
    });

    it('should throw error for invalid JSON', async () => {
      await expect(loader.loadFromJson('invalid json')).rejects.toThrow();
    });

    it('should throw error for invalid campaign', async () => {
      const invalidCampaign = { id: 'test' }; // Missing required fields
      await expect(loader.loadFromJson(JSON.stringify(invalidCampaign))).rejects.toThrow();
    });
  });

  describe('listBuiltInCampaigns', () => {
    it('should return list of built-in campaigns', () => {
      const campaigns = loader.listBuiltInCampaigns();
      expect(campaigns).toContain('the_forgotten_realm');
    });
  });

  describe('getBuiltInCampaign', () => {
    it('should return built-in campaign by ID', () => {
      const campaign = loader.getBuiltInCampaign('the_forgotten_realm');
      expect(campaign).toBeDefined();
      expect(campaign?.id).toBe('the_forgotten_realm');
    });

    it('should return undefined for non-existent campaign', () => {
      const campaign = loader.getBuiltInCampaign('non_existent');
      expect(campaign).toBeUndefined();
    });
  });

  describe('listCustomCampaigns', () => {
    it('should return empty array when no custom campaigns exist', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);
      vi.mocked(fs.promises.readdir).mockResolvedValue([]);

      const campaigns = await loader.listCustomCampaigns();
      expect(campaigns).toEqual([]);
    });

    it('should return list of custom campaigns', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.promises.readdir).mockResolvedValue([
        { name: 'custom1', isDirectory: () => true } as fs.Dirent,
        { name: 'custom2', isDirectory: () => true } as fs.Dirent,
      ]);

      const campaigns = await loader.listCustomCampaigns();
      expect(campaigns).toEqual(['custom1', 'custom2']);
    });
  });

  describe('saveCustomCampaign', () => {
    it('should save custom campaign', async () => {
      const mockCampaign = {
        ...TheForgottenRealm,
        id: 'custom_campaign',
      };

      vi.mocked(fs.existsSync).mockReturnValue(false);
      vi.mocked(fs.mkdirSync).mockReturnValue(undefined);
      vi.mocked(fs.promises.writeFile).mockResolvedValue(undefined);

      await loader.saveCustomCampaign(mockCampaign);

      expect(fs.promises.writeFile).toHaveBeenCalled();
    });
  });

  describe('deleteCustomCampaign', () => {
    it('should delete custom campaign', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.promises.rm).mockResolvedValue(undefined);

      await loader.deleteCustomCampaign('custom_campaign');

      expect(fs.promises.rm).toHaveBeenCalled();
    });

    it('should throw error when deleting built-in campaign', async () => {
      await expect(loader.deleteCustomCampaign('the_forgotten_realm')).rejects.toThrow('Cannot delete built-in campaign');
    });

    it('should handle non-existent campaign gracefully', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);

      // Should not throw
      await loader.deleteCustomCampaign('non_existent');
    });
  });

  describe('switchCampaign', () => {
    it('should switch between campaigns', async () => {
      // First, load a campaign
      await loader.loadCampaign('the_forgotten_realm');

      // Create a mock for switching
      const mockCampaign = {
        ...TheForgottenRealm,
        id: 'test_switch_campaign',
      };

      vi.mocked(fs.existsSync).mockReturnValue(false);

      // Set up the loader to have both campaigns
      const state1 = stateManager.createInitialState('the_forgotten_realm');
      const state2 = stateManager.createInitialState('test_switch_campaign');

      // Use reflection to set internal state for testing
      (loader as unknown as { loadedCampaigns: Map<string, LoadedCampaign> }).loadedCampaigns.set('the_forgotten_realm', {
        campaign: TheForgottenRealm,
        state: state1,
        loadedAt: new Date(),
        lastSaved: new Date(),
      });

      (loader as unknown as { loadedCampaigns: Map<string, LoadedCampaign> }).loadedCampaigns.set('test_switch_campaign', {
        campaign: mockCampaign,
        state: state2,
        loadedAt: new Date(),
        lastSaved: new Date(),
      });

      vi.mocked(fs.existsSync).mockReturnValue(false);
      vi.mocked(fs.promises.writeFile).mockResolvedValue(undefined);

      const result = await loader.switchCampaign('the_forgotten_realm', 'test_switch_campaign');

      expect(result.from).toBeDefined();
      expect(result.to).toBeDefined();
    });
  });

  describe('saveState', () => {
    it('should save campaign state', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.promises.writeFile).mockResolvedValue(undefined);

      const state = stateManager.createInitialState('test_campaign');

      await loader.saveState('test_campaign', state);

      expect(fs.promises.writeFile).toHaveBeenCalled();
    });
  });

  describe('loadState', () => {
    it('should load campaign state', async () => {
      const state = stateManager.createInitialState('test_campaign');
      // Use stateManager to properly serialize the state
      const json = stateManager.serialize(state);

      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.promises.readFile).mockResolvedValue(json);

      const loadedState = await loader.loadState('test_campaign');

      expect(loadedState).toBeDefined();
      expect(loadedState?.campaignId).toBe('test_campaign');
    });

    it('should return undefined when state does not exist', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);

      const state = await loader.loadState('non_existent');
      expect(state).toBeUndefined();
    });
  });

  describe('clearState', () => {
    it('should clear campaign state', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.promises.unlink).mockResolvedValue(undefined);

      await loader.clearState('test_campaign');

      expect(fs.promises.unlink).toHaveBeenCalled();
    });

    it('should handle non-existent state gracefully', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);

      // Should not throw
      await loader.clearState('non_existent');
    });
  });

  describe('validateCampaign', () => {
    it('should validate a valid campaign', () => {
      const result = loader.validateCampaign(TheForgottenRealm);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should detect missing required fields', () => {
      const invalidCampaign = {
        ...TheForgottenRealm,
        id: '',
        name: '',
        description: '',
      } as unknown as Campaign;

      const result = loader.validateCampaign(invalidCampaign);
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should detect invalid tone', () => {
      const invalidCampaign = {
        ...TheForgottenRealm,
        tone: 'invalid_tone' as never,
      };

      const result = loader.validateCampaign(invalidCampaign);
      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('Invalid tone'))).toBe(true);
    });

    it('should detect invalid theme', () => {
      const invalidCampaign = {
        ...TheForgottenRealm,
        theme: 'invalid_theme' as never,
      };

      const result = loader.validateCampaign(invalidCampaign);
      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('Invalid theme'))).toBe(true);
    });

    it('should detect invalid level range', () => {
      const invalidCampaign = {
        ...TheForgottenRealm,
        minLevel: 25, // Invalid: > 20
        maxLevel: 0,  // Invalid: < 1
      };

      const result = loader.validateCampaign(invalidCampaign);
      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('minLevel'))).toBe(true);
      expect(result.errors.some(e => e.includes('maxLevel'))).toBe(true);
    });

    it('should detect minLevel > maxLevel', () => {
      const invalidCampaign = {
        ...TheForgottenRealm,
        minLevel: 15,
        maxLevel: 5,
      };

      const result = loader.validateCampaign(invalidCampaign);
      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('minLevel cannot be greater'))).toBe(true);
    });

    it('should validate quest objectives', () => {
      const invalidCampaign = {
        ...TheForgottenRealm,
        mainQuest: {
          ...TheForgottenRealm.mainQuest,
          objectives: [], // Empty objectives
        },
      };

      const result = loader.validateCampaign(invalidCampaign);
      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('at least one objective'))).toBe(true);
    });
  });

  describe('getCampaignMetadata', () => {
    it('should return metadata for built-in campaign', () => {
      // Load the campaign first
      (loader as unknown as { loadedCampaigns: Map<string, LoadedCampaign> }).loadedCampaigns.set('the_forgotten_realm', {
        campaign: TheForgottenRealm,
        state: stateManager.createInitialState('the_forgotten_realm'),
        loadedAt: new Date(),
        lastSaved: new Date(),
      });

      const metadata = loader.getCampaignMetadata('the_forgotten_realm');

      expect(metadata).toBeDefined();
      expect(metadata.id).toBe('the_forgotten_realm');
      expect(metadata.name).toBe('The Forgotten Realm');
      expect(metadata.author).toBe('MUDnD Team');
    });

    it('should throw error for non-existent campaign', () => {
      expect(() => loader.getCampaignMetadata('non_existent')).toThrow('Campaign not found');
    });

    it('should calculate completion percentage', () => {
      const state = stateManager.createInitialState('the_forgotten_realm');

      // Mark some quests as completed
      state.completedQuests.push('quest_shadowfen_trouble');

      (loader as unknown as { loadedCampaigns: Map<string, LoadedCampaign> }).loadedCampaigns.set('the_forgotten_realm', {
        campaign: TheForgottenRealm,
        state,
        loadedAt: new Date(),
        lastSaved: new Date(),
      });

      const metadata = loader.getCampaignMetadata('the_forgotten_realm');
      expect(metadata.completionPercentage).toBeGreaterThanOrEqual(0);
    });
  });

  describe('getLoadedCampaign', () => {
    it('should return loaded campaign', async () => {
      await loader.loadCampaign('the_forgotten_realm');

      const loaded = loader.getLoadedCampaign('the_forgotten_realm');
      expect(loaded).toBeDefined();
      expect(loaded?.campaign.id).toBe('the_forgotten_realm');
    });

    it('should return undefined for not loaded campaign', () => {
      const loaded = loader.getLoadedCampaign('non_existent');
      expect(loaded).toBeUndefined();
    });
  });

  describe('unloadCampaign', () => {
    it('should unload campaign', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);

      await loader.loadCampaign('the_forgotten_realm');

      // Add to loaded campaigns
      (loader as unknown as { loadedCampaigns: Map<string, LoadedCampaign> }).loadedCampaigns.set('the_forgotten_realm', {
        campaign: TheForgottenRealm,
        state: stateManager.createInitialState('the_forgotten_realm'),
        loadedAt: new Date(),
        lastSaved: new Date(),
      });

      await loader.unloadCampaign('the_forgotten_realm');

      const loaded = loader.getLoadedCampaign('the_forgotten_realm');
      expect(loaded).toBeUndefined();
    });
  });

  describe('createSave', () => {
    it('should create a save file', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);
      vi.mocked(fs.mkdirSync).mockReturnValue(undefined);
      vi.mocked(fs.promises.writeFile).mockResolvedValue(undefined);

      // Set up loaded campaign
      (loader as unknown as { loadedCampaigns: Map<string, LoadedCampaign> }).loadedCampaigns.set('test_campaign', {
        campaign: TheForgottenRealm,
        state: stateManager.createInitialState('test_campaign'),
        loadedAt: new Date(),
        lastSaved: new Date(),
      });

      const savePath = await loader.createSave('test_campaign', 'test_save');

      expect(savePath).toContain('test_save.json');
      expect(fs.promises.writeFile).toHaveBeenCalled();
    });

    it('should throw error for not loaded campaign', async () => {
      await expect(loader.createSave('not_loaded')).rejects.toThrow('Campaign not loaded');
    });
  });

  describe('loadSave', () => {
    it('should load a save file', async () => {
      const state = stateManager.createInitialState('test_campaign');
      const saveData = {
        campaignId: 'test_campaign',
        savedAt: new Date(),
        state,
        campaign: TheForgottenRealm,
      };

      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.promises.readFile).mockResolvedValue(JSON.stringify(saveData));

      const loadedState = await loader.loadSave('test_campaign', '/path/to/save.json');

      expect(loadedState).toBeDefined();
      expect(loadedState.campaignId).toBe('test_campaign');
    });

    it('should throw error for wrong campaign ID', async () => {
      const state = stateManager.createInitialState('other_campaign');
      const saveData = {
        campaignId: 'other_campaign',
        savedAt: new Date(),
        state,
        campaign: TheForgottenRealm,
      };

      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.promises.readFile).mockResolvedValue(JSON.stringify(saveData));

      await expect(loader.loadSave('test_campaign', '/path/to/save.json')).rejects.toThrow('Save file is for campaign');
    });

    it('should throw error if save file not found', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);

      await expect(loader.loadSave('test_campaign', '/non/existent/save.json')).rejects.toThrow('Save file not found');
    });
  });

  describe('listSaves', () => {
    it('should list saves for campaign', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.promises.readdir).mockResolvedValue(['save1.json', 'save2.json', 'other.txt']);

      const saves = await loader.listSaves('test_campaign');

      expect(saves).toHaveLength(2);
      expect(saves.every(s => s.endsWith('.json'))).toBe(true);
    });

    it('should return empty array if no saves', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);

      const saves = await loader.listSaves('test_campaign');

      expect(saves).toEqual([]);
    });
  });

  describe('dispose', () => {
    it('should dispose loader and save campaigns', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);
      vi.mocked(fs.promises.writeFile).mockResolvedValue(undefined);

      // Add loaded campaigns
      (loader as unknown as { loadedCampaigns: Map<string, LoadedCampaign> }).loadedCampaigns.set('test1', {
        campaign: TheForgottenRealm,
        state: stateManager.createInitialState('test1'),
        loadedAt: new Date(),
        lastSaved: new Date(),
      });

      await loader.dispose();

      // After dispose, loadedCampaigns should be empty
      expect(loader.getLoadedCampaign('test1')).toBeUndefined();
    });
  });

  describe('error handling', () => {
    it('should handle file read errors', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.promises.readFile).mockRejectedValue(new Error('Read error'));

      await expect(loader.loadFromFile('/error/path.json')).rejects.toThrow();
    });

    it('should handle file write errors', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);
      vi.mocked(fs.mkdirSync).mockReturnValue(undefined);
      vi.mocked(fs.promises.writeFile).mockRejectedValue(new Error('Write error'));

      const campaign = { ...TheForgottenRealm, id: 'error_campaign' };

      await expect(loader.saveCustomCampaign(campaign)).rejects.toThrow('Write error');
    });

    it('should handle invalid JSON in loadFromJson', async () => {
      await expect(loader.loadFromJson('not valid json')).rejects.toThrow();
    });
  });
});