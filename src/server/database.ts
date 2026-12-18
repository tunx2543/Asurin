import fs from 'node:fs';
import path from 'node:path';
import type {
  GuildInfo,
  InventoryItem,
  MailMessage,
  MarketListing,
  PlayerState,
  SavedCharacterSummary,
} from '../shared/types';

export interface StorageVaultData {
  items: InventoryItem[];
  gold: number;
}

export interface BannedAccountRecord {
  accountKey: string;
  playerName: string;
  reason: string;
  bannedBy: string;
  bannedAt: number;
}

export interface PersistedGuildSiegeData {
  ownerGuildId: string | null;
  ownerGuildName: string | null;
  ownerGuildTag: string | null;
  capturedAt: number;
  totalCaptures: number;
  guildCapturesById: Record<string, number>;
  lastTributeClaimByGuild: Record<string, number>;
}

export interface RegisteredAccountRecord {
  username: string;
  accountKey: string;
  passwordHash: string;
  createdAt: number;
  lastLoginAt: number;
}

export interface PersistedDatabaseSchema {
  version: number;
  accounts: Record<string, RegisteredAccountRecord>;
  characters: Record<string, PlayerState>;
  storages: Record<string, StorageVaultData>;
  guilds: Record<string, GuildInfo>;
  bannedAccounts: Record<string, BannedAccountRecord>;
  marketListings: Record<string, MarketListing>;
  mailboxes: Record<string, MailMessage[]>;
  siegeState: PersistedGuildSiegeData;
}

const DEFAULT_DB_DIR = path.resolve(process.cwd(), 'data');
const DEFAULT_DB_PATH = path.join(DEFAULT_DB_DIR, 'asurin_db.json');

const DEFAULT_SIEGE_STATE: PersistedGuildSiegeData = {
  ownerGuildId: null,
  ownerGuildName: null,
  ownerGuildTag: null,
  capturedAt: 0,
  totalCaptures: 0,
  guildCapturesById: {},
  lastTributeClaimByGuild: {},
};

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
      version: 3,
      accounts: {},
      characters: {},
      storages: {},
      guilds: {},
      bannedAccounts: {},
      marketListings: {},
      mailboxes: {},
      siegeState: cloneJson(DEFAULT_SIEGE_STATE),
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
          version: Number(parsed.version ?? 3),
          accounts: parsed.accounts && typeof parsed.accounts === 'object' ? parsed.accounts : {},
          characters: parsed.characters && typeof parsed.characters === 'object' ? parsed.characters : {},
          storages: parsed.storages && typeof parsed.storages === 'object' ? parsed.storages : {},
          guilds: parsed.guilds && typeof parsed.guilds === 'object' ? parsed.guilds : {},
          bannedAccounts:
            parsed.bannedAccounts && typeof parsed.bannedAccounts === 'object' ? parsed.bannedAccounts : {},
          marketListings:
            parsed.marketListings && typeof parsed.marketListings === 'object' ? parsed.marketListings : {},
          mailboxes: parsed.mailboxes && typeof parsed.mailboxes === 'object' ? parsed.mailboxes : {},
          siegeState:
            parsed.siegeState && typeof parsed.siegeState === 'object'
              ? {
                  ...cloneJson(DEFAULT_SIEGE_STATE),
                  ...parsed.siegeState,
                  guildCapturesById:
                    parsed.siegeState.guildCapturesById && typeof parsed.siegeState.guildCapturesById === 'object'
                      ? parsed.siegeState.guildCapturesById
                      : {},
                  lastTributeClaimByGuild:
                    parsed.siegeState.lastTributeClaimByGuild &&
                    typeof parsed.siegeState.lastTributeClaimByGuild === 'object'
                      ? parsed.siegeState.lastTributeClaimByGuild
                      : {},
                }
              : cloneJson(DEFAULT_SIEGE_STATE),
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

  public getAccount(username: string): RegisteredAccountRecord | null {
    const key = username.trim().toLowerCase();
    const rec = this.data.accounts[key];
    return rec ? cloneJson(rec) : null;
  }

  public createAccount(username: string, passwordHash: string): RegisteredAccountRecord {
    const key = username.trim().toLowerCase();
    const now = Date.now();
    const record: RegisteredAccountRecord = {
      username: key,
      accountKey: `usr_${key}`,
      passwordHash,
      createdAt: now,
      lastLoginAt: now,
    };
    this.data.accounts[key] = record;
    this.dirty = true;
    this.flush();
    return cloneJson(record);
  }

  public touchAccountLogin(username: string): void {
    const key = username.trim().toLowerCase();
    const rec = this.data.accounts[key];
    if (!rec) return;
    rec.lastLoginAt = Date.now();
    this.dirty = true;
    this.flush();
  }

  public migrateGuestToAccount(guestAccountKey: string, targetAccountKey: string): number {
    const src = guestAccountKey.trim();
    const dst = targetAccountKey.trim();
    if (!src.startsWith('acc_') || !dst.startsWith('usr_') || src === dst) return 0;
    let moved = 0;
    for (const ch of Object.values(this.data.characters)) {
      if ((ch.accountKey || 'default') === src) {
        ch.accountKey = dst;
        ch.updatedAt = Date.now();
        moved += 1;
      }
    }
    const guestVault = this.data.storages[src];
    if (guestVault && (guestVault.items.length > 0 || guestVault.gold > 0)) {
      const targetVault = this.data.storages[dst] ?? { items: [], gold: 0 };
      targetVault.gold = Math.max(0, Math.floor(targetVault.gold + (guestVault.gold || 0)));
      const mergedItems = [...targetVault.items, ...guestVault.items].slice(0, 120);
      targetVault.items = mergedItems;
      this.data.storages[dst] = targetVault;
      delete this.data.storages[src];
    }
    if (moved > 0 || guestVault) {
      this.dirty = true;
      this.flush();
    }
    return moved;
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

  public findCharacterByName(playerName: string): PlayerState | null {
    const query = playerName.trim().toLowerCase();
    if (!query) return null;
    const all = Object.values(this.data.characters).sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
    const exact = all.find((c) => c.name.trim().toLowerCase() === query);
    if (exact) return cloneJson(exact);
    const partial = all.find((c) => c.name.trim().toLowerCase().includes(query));
    return partial ? cloneJson(partial) : null;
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

  public banAccount(
    accountKey: string,
    playerName: string,
    reason: string,
    bannedBy: string,
    flushNow = true,
  ): BannedAccountRecord {
    const cleanAcc = (accountKey || '').trim();
    const cleanName = (playerName || 'ผู้เล่น').trim();
    const storageKey =
      cleanAcc && cleanAcc !== 'default' ? cleanAcc : `name:${cleanName.toLowerCase()}`;
    const record: BannedAccountRecord = {
      accountKey: storageKey,
      playerName: cleanName,
      reason: (reason || 'ละเมิดกฎเซิร์ฟเวอร์').trim().slice(0, 160),
      bannedBy: (bannedBy || 'GM').trim().slice(0, 40),
      bannedAt: Date.now(),
    };
    this.data.bannedAccounts[storageKey] = record;
    this.dirty = true;
    if (flushNow) {
      this.flush();
    }
    return cloneJson(record);
  }

  public unbanAccount(query: string, flushNow = true): BannedAccountRecord | null {
    const needle = query.trim().toLowerCase();
    if (!needle) return null;
    for (const [key, rec] of Object.entries(this.data.bannedAccounts)) {
      if (
        key.toLowerCase() === needle ||
        rec.accountKey.toLowerCase() === needle ||
        rec.playerName.trim().toLowerCase() === needle
      ) {
        const removed = cloneJson(rec);
        delete this.data.bannedAccounts[key];
        this.dirty = true;
        if (flushNow) {
          this.flush();
        }
        return removed;
      }
    }
    return null;
  }

  public isBanned(accountKey?: string, playerName?: string): BannedAccountRecord | null {
    const cleanAcc = (accountKey || '').trim();
    const cleanName = (playerName || '').trim().toLowerCase();
    if (cleanAcc && cleanAcc !== 'default') {
      const byKey = this.data.bannedAccounts[cleanAcc];
      if (byKey) return cloneJson(byKey);
    }
    if (cleanName) {
      const byNameKey = this.data.bannedAccounts[`name:${cleanName}`];
      if (byNameKey) return cloneJson(byNameKey);
      for (const rec of Object.values(this.data.bannedAccounts)) {
        if (rec.playerName.trim().toLowerCase() === cleanName) {
          return cloneJson(rec);
        }
      }
    }
    return null;
  }

  public listBans(): BannedAccountRecord[] {
    return Object.values(this.data.bannedAccounts)
      .sort((a, b) => b.bannedAt - a.bannedAt)
      .map((rec) => cloneJson(rec));
  }

  public listAllCharacters(): PlayerState[] {
    return Object.values(this.data.characters).map((c) => cloneJson(c));
  }

  public getMarketListings(): MarketListing[] {
    return Object.values(this.data.marketListings)
      .sort((a, b) => b.listedAt - a.listedAt)
      .map((l) => cloneJson(l));
  }

  public saveMarketListing(listing: MarketListing, flushNow = true): void {
    this.data.marketListings[listing.id] = cloneJson(listing);
    this.dirty = true;
    if (flushNow) this.flush();
  }

  public deleteMarketListing(listingId: string, flushNow = true): MarketListing | null {
    const existing = this.data.marketListings[listingId];
    if (!existing) return null;
    delete this.data.marketListings[listingId];
    this.dirty = true;
    if (flushNow) this.flush();
    return cloneJson(existing);
  }

  public getMailbox(characterId: string): MailMessage[] {
    const key = (characterId || '').trim();
    if (!key) return [];
    const list = this.data.mailboxes[key];
    return Array.isArray(list) ? list.map((m) => cloneJson(m)) : [];
  }

  public setMailbox(characterId: string, mails: MailMessage[], flushNow = true): MailMessage[] {
    const key = (characterId || '').trim();
    if (!key) return [];
    const trimmed = mails
      .slice()
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 80)
      .map((m) => cloneJson(m));
    this.data.mailboxes[key] = trimmed;
    this.dirty = true;
    if (flushNow) this.flush();
    return trimmed.map((m) => cloneJson(m));
  }

  public addMail(characterId: string, mail: MailMessage, flushNow = true): MailMessage[] {
    const current = this.getMailbox(characterId);
    current.unshift(cloneJson(mail));
    return this.setMailbox(characterId, current, flushNow);
  }

  public getSiegeState(): PersistedGuildSiegeData {
    return cloneJson(this.data.siegeState);
  }

  public saveSiegeState(state: PersistedGuildSiegeData, flushNow = true): void {
    this.data.siegeState = cloneJson(state);
    this.dirty = true;
    if (flushNow) this.flush();
  }
}

export const serverDb = new ServerDatabase();

