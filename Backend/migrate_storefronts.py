"""
Additive migration script adhering to Section 2.1 of technical_specification.md
Adds columns using ADD COLUMN IF NOT EXISTS without altering or deleting existing data.
"""
from dotenv import load_dotenv
load_dotenv()

from app import app
from models import db
from sqlalchemy import text

MIGRATION_SQL = """
-- 1. Extend products table with storefront scoping and custom configuration schemas
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS store_id VARCHAR(50) DEFAULT 'absoluthings',
ADD COLUMN IF NOT EXISTS categories JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS customization_schema JSONB DEFAULT '{}'::jsonb;

-- 2. Extend past_orders table with storefront tracking and custom engraving metadata
ALTER TABLE past_orders 
ADD COLUMN IF NOT EXISTS store_id VARCHAR(50) DEFAULT 'absoluthings',
ADD COLUMN IF NOT EXISTS custom_engraving_data JSONB DEFAULT '{}'::jsonb;

-- Extend cart_items table with storefront scoping and custom engraving options
ALTER TABLE cart_items
ADD COLUMN IF NOT EXISTS store_id VARCHAR(50) DEFAULT 'absoluthings',
ADD COLUMN IF NOT EXISTS custom_engraving_data JSONB DEFAULT '{}'::jsonb;

-- 3. Create Storefront Metadata Registry (Additive Table)
CREATE TABLE IF NOT EXISTS storefronts (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    domain VARCHAR(255) NOT NULL,
    theme_config JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Seed initial storefront identifiers
INSERT INTO storefronts (id, name, domain, theme_config) 
VALUES 
('absoluthings', 'AbsoluThings Core', 'absoluthings.co.in', '{"primary_color": "#1E293B", "accent_color": "#F59E0B"}'),
('trinity', 'Trinity by AbsoluThings', 'trinity.absoluthings.co.in', '{"primary_color": "#0F172A", "accent_color": "#D97706"}')
ON CONFLICT (id) DO NOTHING;
"""

def run_migration():
    with app.app_context():
        with db.engine.connect() as connection:
            connection.execute(text(MIGRATION_SQL))
            connection.commit()
            print("Additive migration executed successfully on PostgreSQL database!")

if __name__ == '__main__':
    run_migration()
