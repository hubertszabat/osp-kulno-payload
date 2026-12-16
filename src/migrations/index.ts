import * as migration_20260918_151419_initial from './20260918_151419_initial'
import * as migration_20260918_174406_pages from './20260918_174406_pages'
import * as migration_20260919_092625 from './20260919_092625'
import * as migration_20260919_osp_schema from './20260919_osp_schema'
import * as migration_20260920_menu_link_type from './20260920_menu_link_type'
import * as migration_20260920_150840_page_layout_blocks from './20260920_150840_page_layout_blocks'
import * as migration_20260920_posts_lp from './20260920_posts_lp'
import * as migration_20260920_153502_site_seo_globals from './20260920_153502_site_seo_globals'
import * as migration_20260920_210527_media_folders from './20260920_210527_media_folders'
import * as migration_20260921_albums from './20260921_albums'
import * as migration_20260921_posts_show_in_gallery from './20260921_posts_show_in_gallery'
import * as migration_20260921_users_roles from './20260921_users_roles'
import * as migration_20260921_tools_global from './20260921_tools_global'

export const migrations = [
  {
    up: migration_20260918_151419_initial.up,
    down: migration_20260918_151419_initial.down,
    name: '20260918_151419_initial',
  },
  {
    up: migration_20260918_174406_pages.up,
    down: migration_20260918_174406_pages.down,
    name: '20260918_174406_pages',
  },
  {
    up: migration_20260919_092625.up,
    down: migration_20260919_092625.down,
    name: '20260919_092625',
  },
  {
    up: migration_20260919_osp_schema.up,
    down: migration_20260919_osp_schema.down,
    name: '20260919_osp_schema',
  },
  {
    up: migration_20260920_menu_link_type.up,
    down: migration_20260920_menu_link_type.down,
    name: '20260920_menu_link_type',
  },
  {
    up: migration_20260920_150840_page_layout_blocks.up,
    down: migration_20260920_150840_page_layout_blocks.down,
    name: '20260920_150840_page_layout_blocks',
  },
  {
    up: migration_20260920_posts_lp.up,
    down: migration_20260920_posts_lp.down,
    name: '20260920_posts_lp',
  },
  {
    up: migration_20260920_153502_site_seo_globals.up,
    down: migration_20260920_153502_site_seo_globals.down,
    name: '20260920_153502_site_seo_globals',
  },
  {
    up: migration_20260920_210527_media_folders.up,
    down: migration_20260920_210527_media_folders.down,
    name: '20260920_210527_media_folders',
  },
  {
    up: migration_20260921_albums.up,
    down: migration_20260921_albums.down,
    name: '20260921_albums',
  },
  {
    up: migration_20260921_posts_show_in_gallery.up,
    down: migration_20260921_posts_show_in_gallery.down,
    name: '20260921_posts_show_in_gallery',
  },
  {
    up: migration_20260921_users_roles.up,
    down: migration_20260921_users_roles.down,
    name: '20260921_users_roles',
  },
  {
    up: migration_20260921_tools_global.up,
    down: migration_20260921_tools_global.down,
    name: '20260921_tools_global',
  },
]
