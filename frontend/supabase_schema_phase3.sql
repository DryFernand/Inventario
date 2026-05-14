-- TABLAS PARA FASE 3: TRANSACCIONES Y MOVIMIENTOS

-- 1. Órdenes de Compra (Cabecera)
CREATE TYPE order_status AS ENUM ('pendiente', 'recibido', 'cancelado');

CREATE TABLE purchase_orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  supplier_id UUID REFERENCES suppliers(id) ON DELETE RESTRICT,
  order_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  status order_status DEFAULT 'pendiente',
  total_amount DECIMAL(12,2) DEFAULT 0.00,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Detalles de Órden de Compra
CREATE TABLE purchase_order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  purchase_order_id UUID REFERENCES purchase_orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL,
  unit_price DECIMAL(12,2) NOT NULL,
  total_price DECIMAL(12,2) NOT NULL
);

-- 3. Órdenes de Venta (Cabecera)
CREATE TABLE sales_orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID REFERENCES customers(id) ON DELETE RESTRICT,
  order_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  status order_status DEFAULT 'pendiente', -- pendiente, entregado, cancelado
  total_amount DECIMAL(12,2) DEFAULT 0.00,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Detalles de Órden de Venta
CREATE TABLE sales_order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sales_order_id UUID REFERENCES sales_orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL,
  unit_price DECIMAL(12,2) NOT NULL,
  total_price DECIMAL(12,2) NOT NULL
);

-- 5. Histórico de Movimientos de Inventario (Kardex)
CREATE TYPE transaction_type AS ENUM ('entrada', 'salida', 'transferencia', 'ajuste');

CREATE TABLE inventory_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID REFERENCES products(id) ON DELETE RESTRICT,
  warehouse_id UUID REFERENCES warehouses(id) ON DELETE RESTRICT,
  type transaction_type NOT NULL,
  quantity INTEGER NOT NULL, -- Positivo para entrada, negativo para salida
  reference_id UUID, -- ID de la orden de compra, venta o transferencia relacionada
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS para Fase 3
ALTER TABLE purchase_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow authenticated full access" ON purchase_orders FOR ALL TO authenticated USING (true);

ALTER TABLE purchase_order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow authenticated full access" ON purchase_order_items FOR ALL TO authenticated USING (true);

ALTER TABLE sales_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow authenticated full access" ON sales_orders FOR ALL TO authenticated USING (true);

ALTER TABLE sales_order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow authenticated full access" ON sales_order_items FOR ALL TO authenticated USING (true);

ALTER TABLE inventory_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow authenticated full access" ON inventory_transactions FOR ALL TO authenticated USING (true);

-- FUNCIÓN PARA ACTUALIZAR STOCK AUTOMÁTICAMENTE (TRIGGER)
-- Esta función se activará cada vez que se inserte un movimiento en inventory_transactions
CREATE OR REPLACE FUNCTION update_product_stock()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO product_stock (product_id, warehouse_id, quantity)
  VALUES (NEW.product_id, NEW.warehouse_id, NEW.quantity)
  ON CONFLICT (product_id, warehouse_id)
  DO UPDATE SET quantity = product_stock.quantity + EXCLUDED.quantity;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_stock
AFTER INSERT ON inventory_transactions
FOR EACH ROW
EXECUTE FUNCTION update_product_stock();
