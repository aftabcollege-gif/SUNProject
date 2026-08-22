-- 0002_catalog_commission_images.sql
-- Product image + per-product commission (percent or fixed) + admin base-info lists.

-- 1) Per-product commission (platform cut) — can be a percentage or a fixed amount.
CREATE TYPE commission_type AS ENUM ('percent', 'fixed');

ALTER TABLE products ADD COLUMN image_url text;
ALTER TABLE products ADD COLUMN commission_type commission_type NOT NULL DEFAULT 'percent';
ALTER TABLE products ADD COLUMN commission_value numeric(14, 2) NOT NULL DEFAULT 0;

-- 2) Base information lists (admin-managed dropdowns / combo boxes / menus).
--    tenant_id NULL => global/platform list shared across tenants.
CREATE TABLE base_lists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES tenants(id) ON DELETE CASCADE,
  code varchar(96) NOT NULL,
  label varchar(255) NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX base_lists_tenant_code_unique ON base_lists(COALESCE(tenant_id, '00000000-0000-0000-0000-000000000000'), code);
CREATE INDEX base_lists_tenant_idx ON base_lists(tenant_id);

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

CREATE INDEX base_list_items_list_idx ON base_list_items(base_list_id);
