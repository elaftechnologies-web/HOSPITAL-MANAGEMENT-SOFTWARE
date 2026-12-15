-- HMS Database Initialization Script
-- Creates required PostgreSQL extensions

-- Automatically run when the postgres container initializes a fresh volume

SELECT 'Initializing HMS database...' AS status;

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- For fuzzy text search

SELECT 'Database initialization complete.' AS status;
