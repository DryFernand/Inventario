-- TABLAS PARA FASE 2: CATÁLOGOS BASE

-- 1. Categorías
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Almacenes (Bodegas)
CREATE TABLE warehouses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  location TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Productos
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sku TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  price DECIMAL(12,2) DEFAULT 0.00,
  cost DECIMAL(12,2) DEFAULT 0.00,
  min_stock INTEGER DEFAULT 0,
  unit TEXT DEFAULT 'unidad', -- unidad, kg, litro, etc.
  image_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Stock por Almacén (Relación muchos a muchos con cantidad)
CREATE TABLE product_stock (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  warehouse_id UUID REFERENCES warehouses(id) ON DELETE CASCADE,
  quantity INTEGER DEFAULT 0,
  UNIQUE(product_id, warehouse_id)
);

-- 5. Clientes
CREATE TABLE customers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  address TEXT,
  tax_id TEXT, -- RNC / NIT / RFC
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Proveedores
CREATE TABLE suppliers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  contact_name TEXT,
  email TEXT,
  phone TEXT,
  address TEXT,
  tax_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Habilitar RLS (Row Level Security) - Ejemplo básico permitiendo todo a usuarios autenticados
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow authenticated full access" ON categories FOR ALL TO authenticated USING (true);

ALTER TABLE warehouses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow authenticated full access" ON warehouses FOR ALL TO authenticated USING (true);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow authenticated full access" ON products FOR ALL TO authenticated USING (true);

ALTER TABLE product_stock ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow authenticated full access" ON product_stock FOR ALL TO authenticated USING (true);

ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow authenticated full access" ON customers FOR ALL TO authenticated USING (true);

ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow authenticated full access" ON suppliers FOR ALL TO authenticated USING (true);
