# Dulce Novena — Concurso de Postres Navideños

Aplicación web *mobile-first* para calificar una competencia culinaria de postres durante 4 días de novenas navideñas en la oficina.

## Características principales

- **Vista pública de votación (`/`)**:
  - Estética navideña moderna (rojo vino, verde pino, crema y dorado suave).
  - Botones táctiles grandes del `1` al `5` optimizados para celular.
  - 5 criterios ponderados obligatorios:
    1. **Sabor** (40%)
    2. **Textura y punto** (20%)
    3. **Presentación** (15%)
    4. **Originalidad / Toque navideño** (15%)
    5. **Factor "¡Quiero repetir!"** (10%)
  - Comentario o mención especial opcional (máximo 150 caracteres).
  - Validación para impedir que un mismo nombre o correo vote más de una vez por el mismo postre.
- **Panel de Resultados y Admin (`/admin`)**:
  - Protegido con PIN simple (por defecto `1224`, configurable con `ADMIN_PIN`).
  - Ranking automático por **promedio ponderado** (no suma total).
  - **Desempate automático**: en caso de empate en el puntaje final, gana el postre con mayor promedio en **Sabor**.
  - Sección de comentarios y menciones especiales **anónimas** para leer el día de la premiación.
  - **Exportar resultados a CSV** (compatible con Excel).
  - Edición rápida de los nombres y equipos de los 4 días/postres desde el panel.

## Ejecución local inmediata

```bash
npm install
npm run dev
```

Abre `http://localhost:3000` para votar y `http://localhost:3000/admin` (PIN: `1224`) para ver resultados.

> Sin configurar variables de entorno, la app funciona en **Modo Local** guardando los datos en `data/local-db.json`.

## Conectar Supabase (tiempo real multi-dispositivo)

1. Crea un proyecto en [Supabase](https://supabase.com).
2. Ejecuta el script [`supabase/schema.sql`](./supabase/schema.sql) en el **SQL Editor** de Supabase.
3. Crea un archivo `.env.local` basado en `.env.example`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-clave-anon-publica
   ADMIN_PIN=1224
   ```
4. Reinicia el servidor (`npm run dev` o despliega en Vercel con esas variables de entorno).
