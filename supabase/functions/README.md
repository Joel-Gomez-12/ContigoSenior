# Contigo Senior — Edge Functions

Todas las funciones corren en Deno (TypeScript) sobre la infraestructura de Supabase.
El cliente frontend nunca llama a la API de Anthropic directamente: siempre pasa por aquí.

## Requisitos

- [Supabase CLI](https://supabase.com/docs/guides/cli) instalado globalmente.
- Variable de entorno `ANTHROPIC_API_KEY` configurada como secret (ver abajo).

---

## `/converse` — Turno de conversación

El corazón de la app. Recibe un mensaje del mayor, carga su contexto personalizado,
llama a Claude y devuelve la respuesta de María.

### Request

```json
{
  "mayor_id":        "uuid del mayor",
  "conversacion_id": "uuid | null  (null = crear nueva conversación)",
  "user_text":       "texto del mayor, o \"__init__\" para el saludo inicial",
  "history":         [{ "role": "user|assistant", "content": "..." }]
}
```

> `history` contiene los turnos anteriores de la sesión actual (sin incluir `user_text`).
> El frontend mantiene este array en memoria; la función no necesita recuperarlo de DB.

### Response `200`

```json
{
  "reply":           "respuesta de María",
  "conversacion_id": "uuid de la conversación activa"
}
```

### Comportamiento de `__init__`

El primer turno de cada sesión envía `user_text: "__init__"`. La función:
- Genera un saludo de María cargado con el contexto del mayor.
- No guarda ningún mensaje del mayor en la tabla `mensajes` (el mensaje sintético no es real).
- Solo guarda la respuesta de María.

### Detección de alertas urgentes

Si `user_text` contiene alguna de estas frases, se inserta automáticamente una fila
en la tabla `alertas` con `nivel = 'urgente'`:

| Categoría            | Frases detectadas                                                |
|----------------------|------------------------------------------------------------------|
| `fuego`              | fuego, incendio, humo                                           |
| `caida`              | me he caído, no me puedo levantar, no puedo levantarme          |
| `persona_desconocida`| persona extraña, desconocido en casa                            |
| `salud`              | me duele mucho, no me encuentro bien, me siento muy mal         |
| `emergencia`         | llama a los bomberos / la policía / urgencias / al médico       |

---

## `/resumen-diario` — Resumen diario

Genera el resumen del día de un mayor a partir de las transcripciones de sus conversaciones.
Diseñada para ejecutarse cada noche vía cron (ver configuración de Supabase Cron más abajo).

### Request

```json
{
  "mayor_id": "uuid del mayor",
  "fecha":    "2026-05-27  (opcional, por defecto = hoy)"
}
```

### Response `200`

Devuelve la fila insertada/actualizada de `resumenes_diarios`:

```json
{
  "id":           "uuid",
  "mayor_id":     "uuid",
  "fecha":        "2026-05-27",
  "resumen":      "Hoy Antonia estuvo muy animada...",
  "estado_animo": "animada",
  "destacados":   "- Habló de sus nietos...\n- Recordó...",
  "created_at":   "..."
}
```

### Valores de `estado_animo`

`animada` · `tranquila` · `nostalgica` · `triste` · `ansiosa` · `confusa`

---

## Configuración de secrets

```bash
# Clave de Anthropic (NUNCA en el código fuente ni en .env de frontend)
supabase secrets set ANTHROPIC_API_KEY=sk-ant-...

# Verificar secrets configurados
supabase secrets list
```

`SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` son inyectados automáticamente
por Supabase en tiempo de ejecución; no hace falta configurarlos manualmente.

---

## Deploy

```bash
# Desplegar función de conversación
supabase functions deploy converse

# Desplegar función de resumen diario
supabase functions deploy resumen-diario

# Desplegar ambas a la vez
supabase functions deploy
```

---

## Cron — Resumen nocturno automático

Configura el cron desde el Dashboard de Supabase (Database → Cron Jobs) o con la CLI:

```sql
-- Ejecutar cada noche a las 22:00 hora española (UTC+1 → 21:00 UTC)
select cron.schedule(
  'resumen-diario-noche',
  '0 21 * * *',
  $$
    select net.http_post(
      url     := current_setting('app.supabase_url') || '/functions/v1/resumen-diario',
      headers := jsonb_build_object(
        'Content-Type',  'application/json',
        'Authorization', 'Bearer ' || current_setting('app.service_role_key')
      ),
      body    := jsonb_build_object('mayor_id', '<UUID_DEL_MAYOR>')
    )
  $$
);
```

> En un sistema multi-mayor, el cron deberá iterar sobre todos los mayores activos.
> Eso se implementará en el sprint de gestión de múltiples usuarios.

---

## Desarrollo local

```bash
# Levantar Supabase local (requiere Docker)
supabase start

# Ejecutar función localmente con un payload de prueba
supabase functions serve converse --env-file .env.local

# Invocar la función local
curl -i --location --request POST \
  'http://localhost:54321/functions/v1/converse' \
  --header 'Authorization: Bearer <SUPABASE_ANON_KEY>' \
  --header 'Content-Type: application/json' \
  --data '{ "mayor_id": "<UUID>", "user_text": "__init__", "history": [] }'
```
