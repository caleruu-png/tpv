-- TABLA DE CATEGORÍAS
CREATE TABLE categorias (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,
  color_hex TEXT DEFAULT '#3b82f6',
  orden INTEGER DEFAULT 0
);

-- TABLA DE PRODUCTOS (Con gestión de Stock)
CREATE TABLE productos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,
  precio DECIMAL(10,2) NOT NULL, -- Precio Final (Sin IVA)
  stock INTEGER DEFAULT 0, -- Cantidad disponible
  categoria_id UUID REFERENCES categorias(id),
  imagen_url TEXT,
  codigo_barras TEXT UNIQUE -- Útil para búsquedas rápidas
);

-- TABLA DE VENTAS (Simplificada para usuario único)
CREATE TABLE ventas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  total DECIMAL(10,2) NOT NULL,
  metodo_pago TEXT NOT NULL -- 'efectivo', 'tarjeta'
);

-- TABLA DE DETALLE DE VENTA
CREATE TABLE venta_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venta_id UUID REFERENCES ventas(id) ON DELETE CASCADE,
  producto_id UUID REFERENCES productos(id),
  cantidad INTEGER NOT NULL,
  precio_unitario DECIMAL(10,2) NOT NULL
);

-- Habilitar RLS (Row Level Security) - Para un terminal único simplificado, 
-- podrías dejarlo abierto o configurar políticas básicas si hay auth.
-- Aquí asumimos que el usuario manejará su propia seguridad en Supabase.
