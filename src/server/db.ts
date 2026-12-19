import dotenv from 'dotenv';
import { drizzle } from 'drizzle-orm/node-postgres';
import { bigint, boolean, char, index, integer, jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core';
import { Pool } from 'pg';

dotenv.config({ path: '.env.development.local' });
dotenv.config();

export const asurinLegacyGameState = pgTable('asurin_game_state', {
  id: boolean('id').default(true).primaryKey(),
  schemaVersion: integer('schema_version').notNull().default(3),
  payload: jsonb('payload').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
});

export const asurinAccounts = pgTable('asurin_accounts', {
  username: text('username').primaryKey(),
  accountKey: text('account_key').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: bigint('created_at', { mode: 'number' }).notNull(),
  lastLoginAt: bigint('last_login_at', { mode: 'number' }).notNull(),
});

export const asurinCharacters = pgTable(
  'asurin_characters',
  {
    characterId: text('character_id').primaryKey(),
    accountKey: text('account_key').notNull(),
    name: text('name').notNull(),
    payload: jsonb('payload').notNull(),
    updatedAt: bigint('updated_at', { mode: 'number' }).notNull().default(0),
  },
  (table) => [index('asurin_characters_account_key_idx').on(table.accountKey)],
);

export const asurinStorages = pgTable('asurin_storages', {
  accountKey: text('account_key').primaryKey(),
  payload: jsonb('payload').notNull(),
});

export const asurinGuilds = pgTable('asurin_guilds', {
  guildId: text('guild_id').primaryKey(),
  name: text('name').notNull(),
  payload: jsonb('payload').notNull(),
});

export const asurinBannedAccounts = pgTable('asurin_banned_accounts', {
  accountKey: text('account_key').primaryKey(),
  payload: jsonb('payload').notNull(),
});

export const asurinMarketListings = pgTable(
  'asurin_market_listings',
  {
    listingId: text('listing_id').primaryKey(),
    sellerCharacterId: text('seller_character_id'),
    payload: jsonb('payload').notNull(),
  },
  (table) => [index('asurin_market_listings_seller_idx').on(table.sellerCharacterId)],
);

export const asurinMailboxes = pgTable('asurin_mailboxes', {
  characterId: text('character_id').primaryKey(),
  payload: jsonb('payload').notNull(),
});

export const asurinSiegeState = pgTable('asurin_siege_state', {
  id: boolean('id').default(true).primaryKey(),
  payload: jsonb('payload').notNull(),
});

export const asurinAuthSessions = pgTable(
  'asurin_auth_sessions',
  {
    tokenHash: char('token_hash', { length: 64 }).primaryKey(),
    username: text('username').notNull(),
    accountKey: text('account_key').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (table) => [index('asurin_auth_sessions_expires_at_idx').on(table.expiresAt)],
);

const rawConnectionString = process.env.DATABASE_URL?.trim();
const connectionString = rawConnectionString?.replace(/([?&]sslmode=)require(?=&|$)/i, '$1verify-full');

export const databasePool = connectionString
  ? new Pool({
      connectionString,
      max: 8,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 8_000,
      keepAlive: true,
      application_name: 'asurin-game-server',
    })
  : null;

export const database = databasePool
  ? drizzle(databasePool, {
      schema: {
        asurinLegacyGameState,
        asurinAccounts,
        asurinCharacters,
        asurinStorages,
        asurinGuilds,
        asurinBannedAccounts,
        asurinMarketListings,
        asurinMailboxes,
        asurinSiegeState,
        asurinAuthSessions,
      },
    })
  : null;

export function requireDatabase() {
  if (!database) {
    throw new Error('DATABASE_URL is required to use PostgreSQL persistence.');
  }
  return database;
}
