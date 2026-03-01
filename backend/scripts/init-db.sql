-- PostgreSQL 初始化脚本
-- 在容器启动时自动执行

-- 创建UUID扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 创建数据库元数据表
CREATE TABLE IF NOT EXISTS _db_metadata (
    key VARCHAR(50) PRIMARY KEY,
    value TEXT,
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 记录数据库版本
INSERT INTO _db_metadata (key, value) VALUES
    ('schema_version', '1.0.0'),
    ('initialized_at', NOW()::TEXT)
ON CONFLICT (key) DO NOTHING;

-- 添加注释
COMMENT ON TABLE _db_metadata IS '数据库元数据表,用于记录版本和初始化信息';
