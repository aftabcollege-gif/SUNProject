-- 0002_catalog_commission_images.sql
-- Product image + per-product commission (percent or fixed) + admin base-info lists.
-- Each statement is delimited on its own line by the drizzle breakpoint marker
-- so the migrator can apply them one-by-one (PgBouncer-safe on Neon).

CREATE TYPE commission_type AS ENUM ('percent', 'fixed');
--> statement-breakpoint

ALTER TABLE products ADD COLUMN image_url text;
--> statement-breakpoint

ALTER TABLE products ADD COLUMN commission_type commission_type NOT NULL DEFAULT 'percent';
--> statement-breakpoint

ALTER TABLE products ADD COLUMN commission_value numeric(14, 2) NOT NULL DEFAULT 0;
--> statement-breakpoint

CREATE TABLE base_lists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES tenants(id) ON DELETE CASCADE,
  code varchar(96) NOT NULL,
  label varchar(255) NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE UNIQUE INDEX base_lists_tenant_code_unique ON base_lists(COALESCE(tenant_id, '00000000-0000-0000-0000-000000000000'), code);
--> statement-breakpoint

CREATE INDEX base_lists_tenant_idx ON base_lists(tenant_id);
--> statement-breakpoint

CREATE TABLE base_list_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  base_list_id uuid NOT NULL REFERENCES base_lists(id) ON DELETE CASCADE,
  value varchar(255) NOT NULL,
  label varchar(255) NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX base_list_items_list_idx ON base_list_items(base_list_id);
--> statement-breakpoint
