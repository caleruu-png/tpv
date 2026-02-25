# Súper TPV v1.0.0 - Guía de Configuración

Este es un TPV (Point of Sale) portátil y minimalista construido con **React** y **Tailwind CSS**, diseñado para funcionar con **Supabase** como backend.

## 🚀 Inicio Rápido

1. **Configurar Base de Datos**:
   - Accede a tu proyecto en [Supabase](https://supabase.com/).
   - Abre el **SQL Editor**.
   - Copia y pega el contenido de [schema.sql](file:///c:/Users/marco/Desktop/carnaval/tpv/schema.sql) y ejecútalo. Esto creará las tablas necesarias.
   - **Importante**: Crea al menos una categoría y algunos productos en la tabla `productos` para ver contenido.

2. **Abrir la App**:
   - Abre el archivo [index.html](file:///c:/Users/marco/Desktop/carnaval/tpv/index.html) directamente en cualquier navegador moderno.

3. **Conexión**:
   - La primera vez que abras la app, te pedirá la **URL de Supabase** y la **Anon Key**.
   - Puedes encontrarlas en `Project Settings > API` en tu panel de Supabase.

## 🛠️ Características

- **Gestión de Stock**: El stock se resta automáticamente al finalizar una venta.
- **Modos Visuales**: La pantalla de cobro usa un tono oscuro profesional, mientras que la gestión es clara y limpia.
- **Sin IVA**: Todos los cálculos son sobre precio final.
- **Estadísticas**: Gráfico de ventas y resumen de transacciones recientes.

## 📂 Estructura de Archivos

- `index.html`: La aplicación completa (React, Tailwind, Lógica).
- `schema.sql`: Estructura de la base de datos para Supabase.
