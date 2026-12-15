import fs from 'node:fs';
import path from 'node:path';
import type { GuildInfo, InventoryItem, PlayerState, SavedCharacterSummary } from '../shared/types';

export interface StorageVaultData {
  items: InventoryItem[];
  gold: number;
}

export interface PersistedDatabaseSchema {
  version: number;
  characters: Record<string, PlayerState>;
  storages: Record<string, StorageVaultData>;
  guilds: Record<string, GuildInfo>;
}

const DEFAULT_DB_DIR = path.resolve(process.cwd(), 'data');
const DEFAULT_DB_PATH = path.join(DEFAULT_DB_DIR, 'asurin_db.json');

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export class ServerDatabase {
  private readonly filePath: string;
  private data: PersistedDatabaseSchema;
  private dirty = false;

  constructor(filePath = DEFAULT_DB_PATH) {
    this.filePath = filePath;
    this.data = {
      version: 1,
      characters: {},
      storages: {},
      guilds: {},
    };
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    try {
      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      if (!fs.existsSync(this.filePath)) {
        return;
      }
      const raw = fs.readFileSync(this.filePath, 'utf8');
      if (!raw.trim()) return;
      const parsed = JSON.parse(raw) as Partial<PersistedDatabaseSchema>;
      if (parsed && typeof parsed === 'object') {
        this.data = {
          version: Number(parsed.version ?? 1),
          characters: parsed.characters && typeof parsed.characters === 'object' ? parsed.characters : {},
          storages: parsed.storages && typeof parsed.storages === 'object' ? parsed.storages : {},
          guilds: parsed.guilds && typeof parsed.guilds === 'object' ? parsed.guilds : {},
        };
      }
    } catch {
      // Keep clean default DB if file was empty or corrupted
    }
  }

  public flush(): void {
    try {
      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const tmpPath = `${this.filePath}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(this.data, null, 2), 'utf8');
      fs.renameSync(tmpPath, this.filePath);
      this.dirty = false;
    } catch {
      // Ignore transient disk write errors
    }
  }

  public flushIfDirty(): void {
    if (this.dirty) {
      this.flush();
    }
  }

  public markDirty(): void {
    this.dirty = true;
  }

  public saveCharacter(player: PlayerState, flushNow = true): PlayerState {
    const accountKey = (player.accountKey || 'default').trim() || 'default';
    const characterId = (player.characterId || player.id || `${accountKey}_${player.name}`).trim();
    const record: PlayerState = cloneJson({
      ...player,
      accountKey,
      characterId,
      updatedAt: Date.now(),
    });
    this.data.characters[characterId] = record;
    this.dirty = true;
    if (flushNow) {
      this.flush();
    }
    return cloneJson(record);
  }

  public getCharacter(characterId: string): PlayerState | null {
    const found = this.data.characters[characterId];
    return found ? cloneJson(found) : null;
  }

  public listCharactersByAccount(accountKey: string): SavedCharacterSummary[] {
    const key = (accountKey || 'default').trim() || 'default';
    return Object.values(this.data.characters)
      .filter((c) => (c.accountKey || 'default') === key)
      .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
      .map((c) => ({
        characterId: c.characterId || c.id,
        accountKey: c.accountKey || key,
        name: c.name,
        race: c.race,
        classId: c.classId,
        level: c.level,
        mapId: c.mapId,
        gold: c.gold,
        rebirthCount: c.rebirthCount ?? 0,
        guildName: c.guildName ?? null,
        fashion: cloneJson(c.fashion),
        updatedAt: c.updatedAt ?? 0,
      }));
  }

  public deleteCharacter(characterId: string, accountKey?: string): boolean {
    const existing = this.data.characters[characterId];
    if (!existing) return false;
    if (accountKey && (existing.accountKey || 'default') !== accountKey) {
      return false;
    }
    delete this.data.characters[characterId];
    this.dirty = true;
    this.flush();
    return true;
  }

  public getStorage(accountKey: string): StorageVaultData {
    const key = (accountKey || 'default').trim() || 'default';
    const existing = this.data.storages[key];
    if (!existing) {
      return { items: [], gold: 0 };
    }
    return cloneJson({
      items: Array.isArray(existing.items) ? existing.items : [],
      gold: Math.max(0, Math.floor(existing.gold ?? 0)),
    });
  }

  public setStorage(accountKey: string, vault: StorageVaultData, flushNow = true): StorageVaultData {
    const key = (accountKey || 'default').trim() || 'default';
    const clean: StorageVaultData = {
      items: cloneJson(vault.items.slice(0, 120)),
      gold: Math.max(0, Math.floor(vault.gold ?? 0)),
    };
    this.data.storages[key] = clean;
    this.dirty = true;
    if (flushNow) {
      this.flush();
    }
    return cloneJson(clean);
  }

  public getAllGuilds(): Record<string, GuildInfo> {
    return cloneJson(this.data.guilds);
  }

  public saveGuild(guild: GuildInfo, flushNow = true): void {
    this.data.guilds[guild.id] = cloneJson(guild);
    this.dirty = true;
    if (flushNow) {
      this.flush();
    }
  }

  public deleteGuild(guildId: string, flushNow = true): void {
    if (this.data.guilds[guildId]) {
      delete this.data.guilds[guildId];
      this.dirty = true;
      if (flushNow) {
        this.flush();
      }
    }
  }
}

export const serverDb = new ServerDatabase();
