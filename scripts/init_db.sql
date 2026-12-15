-- MEDCARE HMS Database Initialization Script
-- Creates the hms_db database with proper settings

-- These are automatically run when postgres container starts

SELECT 'Creating MEDCARE HMS database...' AS status;

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- For fuzzy text search

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE hms_db TO hms_user;

SELECT 'Database initialization complete.' AS status;
