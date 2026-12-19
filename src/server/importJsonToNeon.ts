import fs from 'node:fs';
import path from 'node:path';
import { eq } from 'drizzle-orm';
import {
  asurinAccounts,
  asurinAuthSessions,
  asurinBannedAccounts,
  asurinCharacters,
  asurinGuilds,
  asurinLegacyGameState,
  asurinMailboxes,
  asurinMarketListings,
  asurinSiegeState,
  asurinStorages,
  databasePool,
  requireDatabase,
} from './db';

function chunkRows<T>(rows: T[], size = 500): T[][] {
  const chunks: T[][] = [];
  for (let index = 0; index < rows.length; index += size) chunks.push(rows.slice(index, index + size));
  return chunks;
}

function records(value: unknown, label: string): Array<[string, Record<string, unknown>]> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`Snapshot has invalid ${label}.`);
  return Object.entries(value).map(([key, row]) => {
    if (!row || typeof row !== 'object' || Array.isArray(row)) throw new Error(`Snapshot has an invalid ${label} record.`);
    return [key, row as Record<string, unknown>];
  });
}

async function importSnapshot() {
  if (!process.argv.includes('--confirm-import')) {
    throw new Error('Pass --confirm-import to explicitly import the local JSON snapshot.');
  }

  const sourceArg = process.argv.find((arg) => arg.startsWith('--source='));
  const sourcePath = sourceArg
    ? path.resolve(sourceArg.slice('--source='.length))
    : path.resolve(process.cwd(), 'data', 'asurin_db.json');
  if (!fs.existsSync(sourcePath)) {
    throw new Error(`Snapshot file not found: ${sourcePath}`);
  }

  const parsed: unknown = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Snapshot must contain a JSON object.');
  }

  const payload = parsed as Record<string, unknown>;
  for (const key of ['accounts', 'characters', 'storages', 'guilds', 'bannedAccounts', 'marketListings', 'mailboxes']) {
    if (!payload[key] || typeof payload[key] !== 'object' || Array.isArray(payload[key])) {
      throw new Error(`Snapshot is missing a valid ${key} collection.`);
    }
  }
  if (!payload.siegeState || typeof payload.siegeState !== 'object' || Array.isArray(payload.siegeState)) {
    throw new Error('Snapshot is missing valid siegeState data.');
  }

  const schemaVersion = Number(payload.version ?? 3);
  if (!Number.isInteger(schemaVersion) || schemaVersion < 1 || schemaVersion > 3) {
    throw new Error('Unsupported snapshot version.');
  }

  const accountEntries = records(payload.accounts, 'accounts');
  const characterEntries = records(payload.characters, 'characters');
  const storageEntries = records(payload.storages, 'storages');
  const guildEntries = records(payload.guilds, 'guilds');
  const bannedEntries = records(payload.bannedAccounts, 'banned accounts');
  const listingEntries = records(payload.marketListings, 'market listings');
  const mailboxEntries = records(payload.mailboxes, 'mailboxes');
  const db = requireDatabase();
  let imported = false;

  await db.transaction(async (tx) => {
    const [legacy] = await tx
      .select({ payload: asurinLegacyGameState.payload })
      .from(asurinLegacyGameState)
      .where(eq(asurinLegacyGameState.id, true))
      .limit(1);
    const legacyPayload = legacy?.payload as Record<string, unknown> | undefined;
    const legacyHasData = legacyPayload
      ? ['accounts', 'characters', 'storages', 'guilds', 'bannedAccounts', 'marketListings', 'mailboxes'].some(
          (key) => Boolean(legacyPayload[key] && Object.keys(legacyPayload[key] as object).length),
        )
      : false;

    const [existingAccount] = await tx.select({ username: asurinAccounts.username }).from(asurinAccounts).limit(1);
    const [existingCharacter] = await tx.select({ characterId: asurinCharacters.characterId }).from(asurinCharacters).limit(1);
    const [existingStorage] = await tx.select({ accountKey: asurinStorages.accountKey }).from(asurinStorages).limit(1);
    const [existingGuild] = await tx.select({ guildId: asurinGuilds.guildId }).from(asurinGuilds).limit(1);
    const [existingBan] = await tx.select({ accountKey: asurinBannedAccounts.accountKey }).from(asurinBannedAccounts).limit(1);
    const [existingListing] = await tx.select({ listingId: asurinMarketListings.listingId }).from(asurinMarketListings).limit(1);
    const [existingMailbox] = await tx.select({ characterId: asurinMailboxes.characterId }).from(asurinMailboxes).limit(1);
    const [existingSiege] = await tx.select({ payload: asurinSiegeState.payload }).from(asurinSiegeState).limit(1);
    const siegePayload = existingSiege?.payload as Record<string, unknown> | undefined;
    const existingSiegeHasData = Boolean(
      siegePayload && (
        siegePayload.ownerGuildId || siegePayload.ownerGuildName || siegePayload.ownerGuildTag ||
        Number(siegePayload.capturedAt) > 0 || Number(siegePayload.totalCaptures) > 0 ||
        Object.keys((siegePayload.guildCapturesById as object) ?? {}).length > 0 ||
        Object.keys((siegePayload.lastTributeClaimByGuild as object) ?? {}).length > 0
      ),
    );
    const [existingSession] = await tx.select({ tokenHash: asurinAuthSessions.tokenHash }).from(asurinAuthSessions).limit(1);

    if (
      legacyHasData || existingAccount || existingCharacter || existingStorage || existingGuild || existingBan ||
      existingListing || existingMailbox || existingSiegeHasData || existingSession
    ) {
      throw new Error('Neon already contains data; import aborted to protect existing records.');
    }

    const accounts = accountEntries.map(([key, row]) => {
      const username = typeof row.username === 'string' ? row.username : key;
      if (
        !username || typeof row.accountKey !== 'string' || typeof row.passwordHash !== 'string' ||
        !Number.isFinite(Number(row.createdAt)) || !Number.isFinite(Number(row.lastLoginAt))
      ) {
        throw new Error('Snapshot contains an invalid account record.');
      }
      return {
        username,
        accountKey: row.accountKey,
        passwordHash: row.passwordHash,
        createdAt: Number(row.createdAt),
        lastLoginAt: Number(row.lastLoginAt),
      };
    });
    const characters = characterEntries.map(([key, row]) => {
      const characterId = typeof row.characterId === 'string' ? row.characterId : typeof row.id === 'string' ? row.id : key;
      if (!characterId || typeof row.name !== 'string') throw new Error('Snapshot contains an invalid character record.');
      return {
        characterId,
        accountKey: typeof row.accountKey === 'string' ? row.accountKey : 'default',
        name: row.name,
        payload: row,
        updatedAt: Number.isFinite(Number(row.updatedAt)) ? Number(row.updatedAt) : 0,
      };
    });
    const storages = storageEntries.map(([accountKey, row]) => ({ accountKey, payload: row }));
    const guilds = guildEntries.map(([key, row]) => {
      const guildId = typeof row.id === 'string' ? row.id : key;
      if (!guildId || typeof row.name !== 'string') throw new Error('Snapshot contains an invalid guild record.');
      return { guildId, name: row.name, payload: row };
    });
    const bannedAccounts = bannedEntries.map(([key, row]) => ({
      accountKey: typeof row.accountKey === 'string' ? row.accountKey : key,
      payload: row,
    }));
    const marketListings = listingEntries.map(([key, row]) => ({
      listingId: typeof row.id === 'string' ? row.id : key,
      sellerCharacterId: typeof row.sellerCharacterId === 'string' ? row.sellerCharacterId : null,
      payload: row,
    }));
    const mailboxes = mailboxEntries.map(([characterId, row]) => {
      if (!Array.isArray(row)) throw new Error('Snapshot contains an invalid mailbox record.');
      return { characterId, payload: row };
    });
    const siegeState = payload.siegeState as Record<string, unknown>;

    for (const batch of chunkRows(accounts)) await tx.insert(asurinAccounts).values(batch);
    for (const batch of chunkRows(characters)) await tx.insert(asurinCharacters).values(batch);
    for (const batch of chunkRows(storages)) await tx.insert(asurinStorages).values(batch);
    for (const batch of chunkRows(guilds)) await tx.insert(asurinGuilds).values(batch);
    for (const batch of chunkRows(bannedAccounts)) await tx.insert(asurinBannedAccounts).values(batch);
    for (const batch of chunkRows(marketListings)) await tx.insert(asurinMarketListings).values(batch);
    for (const batch of chunkRows(mailboxes)) await tx.insert(asurinMailboxes).values(batch);
    await tx
      .insert(asurinSiegeState)
      .values({ id: true, payload: siegeState })
      .onConflictDoUpdate({ target: asurinSiegeState.id, set: { payload: siegeState } });
    imported = true;
  });

  if (imported) {
    console.info(
      `Imported snapshot version ${schemaVersion}: ${accountEntries.length} accounts and ${characterEntries.length} characters.`,
    );
  }
}

try {
  await importSnapshot();
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Snapshot import failed.');
  process.exitCode = 1;
} finally {
  // Closing the pool lets this one-shot migration command exit cleanly.
  const { databasePool } = await import('./db');
  await databasePool?.end();
}
