CREATE TABLE `site` (
	`id` integer PRIMARY KEY NOT NULL,
	`site_name` text DEFAULT 'OSP Kulno' NOT NULL,
	`site_name_full` text DEFAULT 'Ochotnicza Straż Pożarna w Kulnie',
	`tagline` text DEFAULT 'Bogu na chwałę, ludziom na pożytek',
	`logo_id` integer,
	`footer_about` text DEFAULT 'Ochotnicza Straż Pożarna w Kulnie — w służbie mieszkańców gminy Kuryłówka od pokoleń.',
	`footer_nav_title` text DEFAULT 'Nawigacja',
	`footer_contact_title` text DEFAULT 'Kontakt',
	`address_line1` text DEFAULT 'Kulno, gmina Kuryłówka,',
	`address_line2` text DEFAULT 'woj. podkarpackie',
	`phone_primary` text DEFAULT '998',
	`phone_secondary` text DEFAULT '112',
	`email` text DEFAULT 'kontakt@ospkulno.pl',
	`copyright` text DEFAULT 'Ochotnicza Straż Pożarna w Kulnie. Wszelkie prawa zastrzeżone.',
	`updated_at` text,
	`created_at` text,
	FOREIGN KEY (`logo_id`) REFERENCES `media`(`id`) ON UPDATE no action ON DELETE set null
);
CREATE INDEX `site_logo_idx` ON `site` (`logo_id`);
CREATE TABLE `seo` (
	`id` integer PRIMARY KEY NOT NULL,
	`title_template` text DEFAULT '%s — OSP Kulno',
	`default_title` text DEFAULT 'OSP Kulno — Ochotnicza Straż Pożarna w Kulnie' NOT NULL,
	`default_description` text DEFAULT 'Oficjalna strona Ochotniczej Straży Pożarnej w Kulnie (gmina Kuryłówka). Aktualności, historia jednostki, galeria, kontakt — 24/7 w służbie mieszkańcom.' NOT NULL,
	`default_og_image_id` integer,
	`keywords` text DEFAULT 'OSP Kulno, Ochotnicza Straż Pożarna Kulno, straż pożarna Kuryłówka, druhowie OSP, ratownictwo Podkarpacie',
	`twitter_card` text DEFAULT 'summary_large_image',
	`updated_at` text,
	`created_at` text,
	FOREIGN KEY (`default_og_image_id`) REFERENCES `media`(`id`) ON UPDATE no action ON DELETE set null
);
CREATE INDEX `seo_default_og_image_idx` ON `seo` (`default_og_image_id`);
INSERT INTO `site` (
  `id`, `site_name`, `site_name_full`, `tagline`,
  `footer_about`, `footer_nav_title`, `footer_contact_title`,
  `address_line1`, `address_line2`, `phone_primary`, `phone_secondary`,
  `email`, `copyright`, `updated_at`, `created_at`
) VALUES (
  1, 'OSP Kulno', 'Ochotnicza Straż Pożarna w Kulnie', 'Bogu na chwałę, ludziom na pożytek',
  'Ochotnicza Straż Pożarna w Kulnie — w służbie mieszkańców gminy Kuryłówka od pokoleń.',
  'Nawigacja', 'Kontakt',
  'Kulno, gmina Kuryłówka,', 'woj. podkarpackie', '998', '112',
  'kontakt@ospkulno.pl', 'Ochotnicza Straż Pożarna w Kulnie. Wszelkie prawa zastrzeżone.',
  '2026-09-20T00:00:00.000Z', '2026-09-20T00:00:00.000Z'
);
INSERT INTO `seo` (
  `id`, `title_template`, `default_title`, `default_description`,
  `keywords`, `twitter_card`, `updated_at`, `created_at`
) VALUES (
  1, '%s — OSP Kulno',
  'OSP Kulno — Ochotnicza Straż Pożarna w Kulnie',
  'Oficjalna strona Ochotniczej Straży Pożarnej w Kulnie (gmina Kuryłówka). Aktualności, historia jednostki, galeria, kontakt — 24/7 w służbie mieszkańcom.',
  'OSP Kulno, Ochotnicza Straż Pożarna Kulno, straż pożarna Kuryłówka, druhowie OSP, ratownictwo Podkarpacie',
  'summary_large_image',
  '2026-09-20T00:00:00.000Z', '2026-09-20T00:00:00.000Z'
);
INSERT INTO `payload_migrations` (`name`, `batch`, `updated_at`, `created_at`)
VALUES ('20260920_153502_site_seo_globals', 8, '2026-09-20T00:00:00.000Z', '2026-09-20T00:00:00.000Z');
