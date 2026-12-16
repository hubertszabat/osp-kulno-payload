import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'

/** Sequential LP on posts — newer posts get higher numbers. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`posts\` ADD \`lp\` numeric;`)
  await db.run(sql`CREATE UNIQUE INDEX \`posts_lp_idx\` ON \`posts\` (\`lp\`);`)

  // Backfill oldest → 1, newest → N (by published_at, then created_at)
  await db.run(sql`
    UPDATE \`posts\`
    SET \`lp\` = (
      SELECT COUNT(*)
      FROM \`posts\` AS p2
      WHERE
        COALESCE(p2.\`published_at\`, p2.\`created_at\`) < COALESCE(\`posts\`.\`published_at\`, \`posts\`.\`created_at\`)
        OR (
          COALESCE(p2.\`published_at\`, p2.\`created_at\`) = COALESCE(\`posts\`.\`published_at\`, \`posts\`.\`created_at\`)
          AND p2.\`id\` <= \`posts\`.\`id\`
        )
    )
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP INDEX IF EXISTS \`posts_lp_idx\`;`)
  await db.run(sql`SELECT 1;`)
}
