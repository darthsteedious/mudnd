/**
 * CampaignLoader - Load and switch campaigns with state persistence
 *
 * Handles loading built-in and custom campaigns, switching between
 * campaigns, and persisting campaign state to storage.
 */

import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import type { Campaign, QuestLine } from '../built-in/Campaign';
import { TheForgottenRealm } from '../built-in/TheForgottenRealm';
import {
  type CampaignState,
  CampaignStateManager,
} from './CampaignState';

// Create a shared state manager instance
const stateManager = new CampaignStateManager();

/**
 * Options for the CampaignLoader
 */
export interface CampaignLoaderOptions {
  /** Path to storage directory (defaults to ~/.mudnd/campaigns) */
  storagePath?: string;
  /** Whether to auto-save campaign state */
  autoSave: boolean;
  /** Interval between auto-saves in milliseconds */
  saveInterval: number;
}

/**
 * Represents a loaded campaign with its state
 */
export interface LoadedCampaign {
  /** The campaign data */
  campaign: Campaign;
  /** The campaign state */
  state: CampaignState;
  /** When the campaign was loaded */
  loadedAt: Date;
  /** When the campaign was last saved */
  lastSaved: Date;
}

/**
 * Metadata about a campaign
 */
export interface CampaignMetadata {
  /** Campaign ID */
  id: string;
  /** Campaign name */
  name: string;
  /** Campaign author */
  author: string;
  /** Campaign version */
  version: string;
  /** Last modified date */
  lastModified: Date;
  /** Total play time in minutes */
  playTime: number;
  /** Completion percentage (0-100) */
  completionPercentage: number;
}

/**
 * Validation result for campaign data
 */
export interface ValidationResult {
  /** Whether the campaign is valid */
  valid: boolean;
  /** List of validation errors */
  errors: string[];
}

/**
 * Default options for CampaignLoader
 */
const DEFAULT_OPTIONS: CampaignLoaderOptions = {
  storagePath: undefined,
  autoSave: true,
  saveInterval: 60000, // 1 minute
};

/**
 * CampaignLoader manages loading, switching, and persisting campaigns
 */
export class CampaignLoader {
  private options: CampaignLoaderOptions;
  private loadedCampaigns: Map<string, LoadedCampaign> = new Map();
  private builtInCampaigns: Map<string, Campaign> = new Map();
  private storagePath: string;
  private autoSaveTimers: Map<string, ReturnType<typeof setInterval>> = new Map();

  constructor(options?: Partial<CampaignLoaderOptions>) {
    this.options = { ...DEFAULT_OPTIONS, ...options };
    this.storagePath = this.options.storagePath ?? path.join(os.homedir(), '.mudnd', 'campaigns');
    this.initializeBuiltInCampaigns();
  }

  /**
   * Initialize built-in campaigns
   */
  private initializeBuiltInCampaigns(): void {
    this.builtInCampaigns.set(TheForgottenRealm.id, TheForgottenRealm);
    // Additional built-in campaigns can be added here
  }

  /**
   * Get the path for a custom campaign
   */
  private getCampaignPath(campaignId: string): string {
    return path.join(this.storagePath, 'custom', campaignId);
  }

  /**
   * Get the path for a campaign JSON file
   */
  private getCampaignJsonPath(campaignId: string): string {
    return path.join(this.getCampaignPath(campaignId), 'campaign.json');
  }

  /**
   * Get the path for a campaign state file
   */
  private getStatePath(campaignId: string): string {
    return path.join(this.getCampaignPath(campaignId), 'state.json');
  }

  /**
   * Get the path for saves directory
   */
  private getSavesPath(campaignId: string): string {
    return path.join(this.storagePath, 'saves', campaignId);
  }

  /**
   * Ensure a directory exists
   */
  private ensureDirectory(dirPath: string): void {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  }

  /**
   * Load a campaign by ID
   * First checks built-in campaigns, then custom campaigns
   */
  async loadCampaign(campaignId: string): Promise<Campaign> {
    // Check if already loaded
    const loaded = this.loadedCampaigns.get(campaignId);
    if (loaded) {
      return loaded.campaign;
    }

    // Check built-in campaigns first
    const builtIn = this.builtInCampaigns.get(campaignId);
    if (builtIn) {
      // Load or create state for built-in campaign
      const existingState = await this.loadState(campaignId);
      const state = existingState ?? stateManager.createInitialState(campaignId);

      // Store in loaded campaigns
      this.loadedCampaigns.set(campaignId, {
        campaign: builtIn,
        state,
        loadedAt: new Date(),
        lastSaved: new Date(),
      });

      // Start auto-save if enabled
      if (this.options.autoSave) {
        this.startAutoSave(campaignId);
      }

      return builtIn;
    }

    // Try to load custom campaign
    const customCampaign = await this.loadFromFile(this.getCampaignJsonPath(campaignId));

    // Load or create state
    const existingState = await this.loadState(campaignId);
    const state = existingState ?? stateManager.createInitialState(campaignId);

    // Store in loaded campaigns
    this.loadedCampaigns.set(campaignId, {
      campaign: customCampaign,
      state,
      loadedAt: new Date(),
      lastSaved: new Date(),
    });

    // Start auto-save if enabled
    if (this.options.autoSave) {
      this.startAutoSave(campaignId);
    }

    return customCampaign;
  }

  /**
   * Load a campaign from a file
   */
  async loadFromFile(filePath: string): Promise<Campaign> {
    if (!fs.existsSync(filePath)) {
      throw new Error(`Campaign file not found: ${filePath}`);
    }

    const content = await fs.promises.readFile(filePath, 'utf-8');
    return this.loadFromJson(content);
  }

  /**
   * Load a campaign from JSON string
   */
  async loadFromJson(json: string): Promise<Campaign> {
    try {
      const data = JSON.parse(json);

      // Convert date strings back to Date objects
      if (data.metadata) {
        if (typeof data.metadata.createdAt === 'string') {
          data.metadata.createdAt = new Date(data.metadata.createdAt);
        }
        if (typeof data.metadata.updatedAt === 'string') {
          data.metadata.updatedAt = new Date(data.metadata.updatedAt);
        }
      }

      const validation = this.validateCampaign(data);
      if (!validation.valid) {
        throw new Error(`Invalid campaign: ${validation.errors.join(', ')}`);
      }

      return data as Campaign;
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new Error(`Invalid JSON: ${error.message}`);
      }
      throw error;
    }
  }

  /**
   * List all built-in campaigns
   */
  listBuiltInCampaigns(): string[] {
    return Array.from(this.builtInCampaigns.keys());
  }

  /**
   * Get a built-in campaign by ID
   */
  getBuiltInCampaign(id: string): Campaign | undefined {
    return this.builtInCampaigns.get(id);
  }

  /**
   * List all custom campaigns
   */
  async listCustomCampaigns(): Promise<string[]> {
    const customPath = path.join(this.storagePath, 'custom');

    if (!fs.existsSync(customPath)) {
      return [];
    }

    const entries = await fs.promises.readdir(customPath, { withFileTypes: true });
    const campaignIds: string[] = [];

    for (const entry of entries) {
      if (entry.isDirectory()) {
        const campaignJson = path.join(customPath, entry.name, 'campaign.json');
        if (fs.existsSync(campaignJson)) {
          campaignIds.push(entry.name);
        }
      }
    }

    return campaignIds;
  }

  /**
   * Save a custom campaign
   */
  async saveCustomCampaign(campaign: Campaign): Promise<void> {
    const campaignPath = this.getCampaignPath(campaign.id);
    const campaignJsonPath = this.getCampaignJsonPath(campaign.id);

    this.ensureDirectory(campaignPath);

    // Update metadata
    const campaignToSave = {
      ...campaign,
      metadata: {
        ...campaign.metadata,
        updatedAt: new Date(),
      },
    };

    const json = JSON.stringify(campaignToSave, (key, value) => {
      if (value instanceof Date) {
        return value.toISOString();
      }
      return value;
    }, 2);

    await fs.promises.writeFile(campaignJsonPath, json, 'utf-8');
  }

  /**
   * Delete a custom campaign
   */
  async deleteCustomCampaign(campaignId: string): Promise<void> {
    // Don't allow deleting built-in campaigns
    if (this.builtInCampaigns.has(campaignId)) {
      throw new Error(`Cannot delete built-in campaign: ${campaignId}`);
    }

    const campaignPath = this.getCampaignPath(campaignId);

    if (!fs.existsSync(campaignPath)) {
      return; // Already doesn't exist
    }

    // Remove from loaded campaigns
    this.loadedCampaigns.delete(campaignId);

    // Stop auto-save
    this.stopAutoSave(campaignId);

    // Delete directory
    await fs.promises.rm(campaignPath, { recursive: true, force: true });
  }

  /**
   * Switch from one campaign to another
   */
  async switchCampaign(
    currentCampaignId: string,
    newCampaignId: string
  ): Promise<{ from: CampaignState; to: CampaignState }> {
    // Save current campaign state
    const currentLoaded = this.loadedCampaigns.get(currentCampaignId);
    let fromState: CampaignState;

    if (currentLoaded) {
      fromState = currentLoaded.state;
      await this.saveState(currentCampaignId, fromState);
      this.stopAutoSave(currentCampaignId);
    } else {
      const existingState = await this.loadState(currentCampaignId);
      fromState = existingState ?? stateManager.createInitialState(currentCampaignId);
    }

    // Load new campaign
    await this.loadCampaign(newCampaignId);
    const newLoaded = this.loadedCampaigns.get(newCampaignId);

    if (!newLoaded) {
      throw new Error(`Failed to load campaign: ${newCampaignId}`);
    }

    const toState = newLoaded.state;

    // Start auto-save for new campaign
    if (this.options.autoSave) {
      this.startAutoSave(newCampaignId);
    }

    return { from: fromState, to: toState };
  }

  /**
   * Save campaign state
   */
  async saveState(campaignId: string, state: CampaignState): Promise<void> {
    const statePath = this.getStatePath(campaignId);
    const campaignPath = this.getCampaignPath(campaignId);

    this.ensureDirectory(campaignPath);

    // Update timestamp
    state.lastPlayedAt = new Date();

    const json = stateManager.serialize(state);
    await fs.promises.writeFile(statePath, json, 'utf-8');

    // Update loaded campaign
    const loaded = this.loadedCampaigns.get(campaignId);
    if (loaded) {
      loaded.state = state;
      loaded.lastSaved = new Date();
    }
  }

  /**
   * Load campaign state
   */
  async loadState(campaignId: string): Promise<CampaignState | undefined> {
    const statePath = this.getStatePath(campaignId);

    if (!fs.existsSync(statePath)) {
      return undefined;
    }

    const content = await fs.promises.readFile(statePath, 'utf-8');
    return stateManager.deserialize(content);
  }

  /**
   * Clear campaign state
   */
  async clearState(campaignId: string): Promise<void> {
    const statePath = this.getStatePath(campaignId);

    if (fs.existsSync(statePath)) {
      await fs.promises.unlink(statePath);
    }

    // Reset loaded campaign state
    const loaded = this.loadedCampaigns.get(campaignId);
    if (loaded) {
      loaded.state = stateManager.createInitialState(campaignId);
    }
  }

  /**
   * Create a save file
   */
  async createSave(campaignId: string, saveName?: string): Promise<string> {
    const savesPath = this.getSavesPath(campaignId);
    this.ensureDirectory(savesPath);

    const loaded = this.loadedCampaigns.get(campaignId);
    if (!loaded) {
      throw new Error(`Campaign not loaded: ${campaignId}`);
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = saveName ? `${saveName}.json` : `save-${timestamp}.json`;
    const savePath = path.join(savesPath, fileName);

    const saveData = {
      campaignId,
      savedAt: new Date(),
      state: loaded.state,
      campaign: loaded.campaign,
    };

    const json = JSON.stringify(saveData, (key, value) => {
      if (value instanceof Date) {
        return { __type: 'Date', value: value.toISOString() };
      }
      return value;
    }, 2);

    await fs.promises.writeFile(savePath, json, 'utf-8');
    return savePath;
  }

  /**
   * Load a save file
   */
  async loadSave(campaignId: string, savePath: string): Promise<CampaignState> {
    if (!fs.existsSync(savePath)) {
      throw new Error(`Save file not found: ${savePath}`);
    }

    const content = await fs.promises.readFile(savePath, 'utf-8');
    const saveData = JSON.parse(content, (key, value) => {
      if (value && typeof value === 'object' && value.__type === 'Date') {
        return new Date(value.value);
      }
      return value;
    });

    if (saveData.campaignId !== campaignId) {
      throw new Error(`Save file is for campaign ${saveData.campaignId}, not ${campaignId}`);
    }

    return saveData.state;
  }

  /**
   * List all saves for a campaign
   */
  async listSaves(campaignId: string): Promise<string[]> {
    const savesPath = this.getSavesPath(campaignId);

    if (!fs.existsSync(savesPath)) {
      return [];
    }

    const entries = await fs.promises.readdir(savesPath);
    return entries
      .filter(file => file.endsWith('.json'))
      .map(file => path.join(savesPath, file));
  }

  /**
   * Validate a campaign
   */
  validateCampaign(campaign: Campaign): ValidationResult {
    const errors: string[] = [];

    // Required fields
    if (!campaign.id || typeof campaign.id !== 'string') {
      errors.push('Campaign must have a valid id');
    }

    if (!campaign.name || typeof campaign.name !== 'string') {
      errors.push('Campaign must have a valid name');
    }

    if (!campaign.description || typeof campaign.description !== 'string') {
      errors.push('Campaign must have a valid description');
    }

    // Validate tone
    const validTones: Campaign['tone'][] = ['heroic', 'dark', 'mysterious', 'whimsical', 'gritty'];
    if (!validTones.includes(campaign.tone)) {
      errors.push(`Invalid tone: ${campaign.tone}`);
    }

    // Validate theme
    const validThemes: Campaign['theme'][] = ['fantasy', 'horror', 'sci-fi', 'post-apocalyptic', 'steampunk', 'pirate'];
    if (!validThemes.includes(campaign.theme)) {
      errors.push(`Invalid theme: ${campaign.theme}`);
    }

    // Validate status
    const validStatuses: Campaign['status'][] = ['draft', 'active', 'completed', 'archived'];
    if (!validStatuses.includes(campaign.status)) {
      errors.push(`Invalid status: ${campaign.status}`);
    }

    // Validate level range
    if (campaign.minLevel < 1 || campaign.minLevel > 20) {
      errors.push('minLevel must be between 1 and 20');
    }

    if (campaign.maxLevel < 1 || campaign.maxLevel > 20) {
      errors.push('maxLevel must be between 1 and 20');
    }

    if (campaign.minLevel > campaign.maxLevel) {
      errors.push('minLevel cannot be greater than maxLevel');
    }

    // Validate world
    if (!campaign.world || !campaign.world.id) {
      errors.push('Campaign must have a valid world');
    }

    // Validate metadata
    if (!campaign.metadata) {
      errors.push('Campaign must have metadata');
    } else {
      if (!campaign.metadata.createdAt) {
        errors.push('Campaign metadata must have createdAt');
      }
      if (!campaign.metadata.updatedAt) {
        errors.push('Campaign metadata must have updatedAt');
      }
    }

    // Validate quests
    if (campaign.mainQuest) {
      const mainQuestErrors = this.validateQuest(campaign.mainQuest, 'mainQuest');
      errors.push(...mainQuestErrors);
    }

    for (const sideQuest of campaign.sideQuests || []) {
      const sideQuestErrors = this.validateQuest(sideQuest, `sideQuests.${sideQuest.id}`);
      errors.push(...sideQuestErrors);
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate a quest
   */
  private validateQuest(quest: { id: string; name: string; objectives: { id: string; description: string }[] }, prefix: string): string[] {
    const errors: string[] = [];

    if (!quest.id) {
      errors.push(`${prefix} must have an id`);
    }

    if (!quest.name) {
      errors.push(`${prefix} must have a name`);
    }

    if (!quest.objectives || quest.objectives.length === 0) {
      errors.push(`${prefix} must have at least one objective`);
    } else {
      for (const objective of quest.objectives) {
        if (!objective.id) {
          errors.push(`${prefix} objective must have an id`);
        }
        if (!objective.description) {
          errors.push(`${prefix} objective must have a description`);
        }
      }
    }

    return errors;
  }

  /**
   * Get campaign metadata
   */
  getCampaignMetadata(campaignId: string): CampaignMetadata {
    const loaded = this.loadedCampaigns.get(campaignId);
    const campaign = loaded?.campaign ?? this.builtInCampaigns.get(campaignId);

    if (!campaign) {
      throw new Error(`Campaign not found: ${campaignId}`);
    }

    const state = loaded?.state;

    // Calculate completion percentage using state manager
    let completionPercentage = 0;
    if (state) {
      const allQuests: { id: string; objectives: { id: string; description: string }[] }[] = [];
      if (campaign.mainQuest) {
        allQuests.push(campaign.mainQuest);
      }
      if (campaign.sideQuests) {
        allQuests.push(...campaign.sideQuests);
      }
      completionPercentage = stateManager.getCompletionPercentage(state, allQuests as QuestLine[]);
    }

    return {
      id: campaign.id,
      name: campaign.name,
      author: campaign.metadata.author ?? 'Unknown',
      version: campaign.metadata.version ?? '1.0.0',
      lastModified: campaign.metadata.updatedAt,
      playTime: state?.stats.playTime ?? 0,
      completionPercentage,
    };
  }

  /**
   * Get a loaded campaign
   */
  getLoadedCampaign(campaignId: string): LoadedCampaign | undefined {
    return this.loadedCampaigns.get(campaignId);
  }

  /**
   * Unload a campaign
   */
  async unloadCampaign(campaignId: string): Promise<void> {
    const loaded = this.loadedCampaigns.get(campaignId);

    if (loaded) {
      // Save state before unloading
      if (this.options.autoSave) {
        await this.saveState(campaignId, loaded.state);
      }

      // Stop auto-save
      this.stopAutoSave(campaignId);

      // Remove from loaded campaigns
      this.loadedCampaigns.delete(campaignId);
    }
  }

  /**
   * Start auto-save for a campaign
   */
  private startAutoSave(campaignId: string): void {
    // Stop existing timer if any
    this.stopAutoSave(campaignId);

    const timer = setInterval(async () => {
      const loaded = this.loadedCampaigns.get(campaignId);
      if (loaded) {
        try {
          await this.saveState(campaignId, loaded.state);
        } catch (error) {
          console.error(`Auto-save failed for campaign ${campaignId}:`, error);
        }
      }
    }, this.options.saveInterval);

    this.autoSaveTimers.set(campaignId, timer);
  }

  /**
   * Stop auto-save for a campaign
   */
  private stopAutoSave(campaignId: string): void {
    const timer = this.autoSaveTimers.get(campaignId);
    if (timer) {
      clearInterval(timer);
      this.autoSaveTimers.delete(campaignId);
    }
  }

  /**
   * Dispose of the loader and save all campaigns
   */
  async dispose(): Promise<void> {
    // Save all loaded campaigns
    for (const [campaignId, loaded] of this.loadedCampaigns) {
      try {
        await this.saveState(campaignId, loaded.state);
        this.stopAutoSave(campaignId);
      } catch (error) {
        console.error(`Failed to save campaign ${campaignId}:`, error);
      }
    }

    this.loadedCampaigns.clear();
  }
}

export default CampaignLoader;