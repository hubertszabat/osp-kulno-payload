import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'

/** User roles: superAdmin | admin | contentModerator */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`users\` ADD \`role\` text DEFAULT 'contentModerator';`)
  // Existing owner account → super admin
  await db.run(sql`UPDATE \`users\` SET \`role\` = 'superAdmin' WHERE \`id\` = 1;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`SELECT 1;`)
}
