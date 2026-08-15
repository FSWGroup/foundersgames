import { jsonb, pgTable, text } from 'drizzle-orm/pg-core';

export const appState = pgTable('app_state', {
  key: text('key').primaryKey(),
  data: jsonb('data').notNull(),
});
