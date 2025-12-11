-- Optimización de la tabla news para queries más rápidos

-- 1. Crear índice en la columna 'date' para ordenamiento rápido
CREATE INDEX IF NOT EXISTS idx_news_date ON news(date DESC);

-- 2. Crear índice en 'slug' para búsquedas por slug (páginas individuales)
CREATE INDEX IF NOT EXISTS idx_news_slug ON news(slug);

-- 3. Índice compuesto para filtros + ordenamiento
CREATE INDEX IF NOT EXISTS idx_news_category_date ON news(category, date DESC);

-- 4. Verificar que existe índice en id (ya debería existir por ser PRIMARY KEY)
-- Si necesitas búsquedas UUID rápidas, esto es automático

-- OPCIONAL: Si usas búsqueda de texto completo, agregar índice GIN
-- CREATE INDEX IF NOT EXISTS idx_news_fulltext ON news USING gin(to_tsvector('english', title || ' ' || summary));

-- Ver los índices creados
SELECT 
    tablename,
    indexname,
    indexdef
FROM 
    pg_indexes
WHERE 
    tablename = 'news';
