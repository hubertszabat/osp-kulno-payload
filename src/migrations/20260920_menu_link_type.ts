import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'

/**
 * Menu link picker: link to CMS page / home / posts list / custom URL.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`menu_items\` ADD \`link_type\` text DEFAULT 'custom';`)
  await db.run(sql`ALTER TABLE \`menu_items\` ADD \`custom_url\` text;`)
  await db.run(sql`ALTER TABLE \`menu_items\` ADD \`page_id\` integer REFERENCES pages(id);`)
  await db.run(sql`CREATE INDEX \`menu_items_page_idx\` ON \`menu_items\` (\`page_id\`);`)

  // Backfill from existing href values
  await db.run(sql`UPDATE \`menu_items\` SET \`link_type\` = 'home', \`custom_url\` = NULL, \`page_id\` = NULL WHERE \`href\` = '/' OR \`href\` = '';`)
  await db.run(sql`UPDATE \`menu_items\` SET \`link_type\` = 'posts', \`custom_url\` = NULL, \`page_id\` = NULL WHERE \`href\` = '/aktualnosci' OR \`href\` = '/aktualnosci/';`)
  await db.run(sql`UPDATE \`menu_items\` SET \`link_type\` = 'custom', \`custom_url\` = \`href\` WHERE \`link_type\` IS NULL OR \`link_type\` = 'custom';`)

  // Match internal paths to pages by slug (e.g. /o-nas → slug o-nas)
  await db.run(sql`
    UPDATE \`menu_items\`
    SET
      \`link_type\` = 'page',
      \`page_id\` = (SELECT \`id\` FROM \`pages\` WHERE \`pages\`.\`slug\` = TRIM(\`menu_items\`.\`href\`, '/') LIMIT 1),
      \`custom_url\` = NULL
    WHERE \`href\` LIKE '/%'
      AND \`href\` NOT LIKE '//%'
      AND \`href\` != '/'
      AND \`href\` != '/aktualnosci'
      AND \`href\` != '/aktualnosci/'
      AND EXISTS (SELECT 1 FROM \`pages\` WHERE \`pages\`.\`slug\` = TRIM(\`menu_items\`.\`href\`, '/'))
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  // SQLite cannot DROP COLUMN reliably across versions — leave columns.
  await db.run(sql`SELECT 1;`)
}
