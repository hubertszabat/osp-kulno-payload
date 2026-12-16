import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'

/** Empty global for admin tools UI (cache purge button). */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`tools\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`updated_at\` text,
  	\`created_at\` text
  );`)
  await db.run(sql`
    INSERT INTO \`tools\` (\`id\`, \`updated_at\`, \`created_at\`)
    VALUES (1, '2026-09-21T00:00:00.000Z', '2026-09-21T00:00:00.000Z');
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE IF EXISTS \`tools\`;`)
}
