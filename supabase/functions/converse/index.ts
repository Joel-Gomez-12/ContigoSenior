import { createClient }   from "https://esm.sh/@supabase/supabase-js@2"
import { buildContext, CONVERSATION_SYSTEM_PROMPT } from "../_shared/prompts.ts"

const CORS_HEADERS = {
  "Access-Control-Allow-Origin":  "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}

// ─── Detección de alertas urgentes en tiempo real ────────────────────────────
// Solo disparamos alertas en el turno del mayor, no en la respuesta de María.
// Las alertas de ánimo bajo / soledad se detectan en el resumen diario.
const ALERT_PATTERNS: { pattern: RegExp; categoria: string }[] = [
  {
    pattern: /\b(fuego|incendio|humo)\b/i,
    categoria: "fuego",
  },
  {
    // Variaciones de "caerse" con o sin acento
    pattern: /(me he ca[ií]do|he ca[ií]do|me ca[ií]|no me puedo levantar|no puedo levantarme)/i,
    categoria: "caida",
  },
  {
    pattern: /persona extra[ñn]a|alguien que no conozco|desconocido en casa/i,
    categoria: "persona_desconocida",
  },
  {
    pattern: /(me duele mucho|dolor (muy )?fuerte|no me encuentro bien|me siento muy mal)/i,
    categoria: "salud",
  },
  {
    pattern: /llama (a los bomberos|a la polic[ií]a|a urgencias|al m[eé]dico|a mi (hijo|hija|familia))/i,
    categoria: "emergencia",
  },
]

function detectAlerts(text: string): { categoria: string; disparada_por: string }[] {
  const found: { categoria: string; disparada_por: string }[] = []
  for (const { pattern, categoria } of ALERT_PATTERNS) {
    const match = text.match(pattern)
    if (match) {
      found.push({ categoria, disparada_por: match[0] })
    }
  }
  return found
}

// ─── Handler principal ────────────────────────────────────────────────────────
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS })
  }

  try {
    // Las Edge Functions reciben SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY
    // automáticamente. ANTHROPIC_API_KEY se configura manualmente como secret.
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")            ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    )

    const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY")
    if (!anthropicKey) {
      return jsonError("Servicio no configurado correctamente", 500)
    }

    // ── Parsear body ──────────────────────────────────────────────────────────
    // history: turnos anteriores de esta sesión [{role, content}], sin incluir user_text actual.
    // conversacion_id: null en el primer turno → la función crea una nueva conversación.
    const { mayor_id, conversacion_id: incomingConvId, user_text, history = [] } =
      await req.json()

    if (!mayor_id || !user_text) {
      return jsonError("Parámetros requeridos: mayor_id, user_text", 400)
    }

    // ── 1. Obtener o crear conversación ───────────────────────────────────────
    let conversacion_id: string = incomingConvId
    if (!conversacion_id) {
      const { data: conv, error: convErr } = await supabase
        .from("conversaciones")
        .insert({ mayor_id })
        .select("id")
        .single()
      if (convErr) throw convErr
      conversacion_id = conv.id
    }

    // ── 2. Cargar contexto del mayor en paralelo ───────────────────────────────
    const [
      { data: mayor },
      { data: recuerdosRaw },
      { data: resumenes },
    ] = await Promise.all([
      supabase.from("mayores").select("nombre, edad, modelo").eq("id", mayor_id).single(),
      supabase.from("recuerdos").select("categoria, contenido").eq("mayor_id", mayor_id).order("created_at"),
      supabase.from("resumenes_diarios").select("fecha, resumen").eq("mayor_id", mayor_id)
        .order("fecha", { ascending: false }).limit(3),
    ])

    // Agrupar recuerdos por categoría para buildContext
    const recuerdosAgrupados: Record<string, { contenido: string }[]> = {}
    for (const r of recuerdosRaw ?? []) {
      recuerdosAgrupados[r.categoria] = [
        ...(recuerdosAgrupados[r.categoria] ?? []),
        r,
      ]
    }

    const nombre = mayor?.nombre ?? "amigo"
    const contexto = buildContext(recuerdosAgrupados, mayor ?? { nombre })
    const resumenReciente = resumenes?.length
      ? resumenes.map((r) => `${r.fecha}: ${r.resumen}`).join("\n\n")
      : "Sin conversaciones previas registradas."

    // ── 3. Componer system prompt ─────────────────────────────────────────────
    const systemPrompt = CONVERSATION_SYSTEM_PROMPT
      .replace(/\{NOMBRE\}/g,           nombre)
      .replace("{CONTEXTO}",            contexto)
      .replace("{RESUMEN_RECIENTE}",    resumenReciente)

    // ── 4. Construir mensajes para Claude ─────────────────────────────────────
    // Para "__init__" enviamos un mensaje sintético que genera el saludo inicial.
    // No se guarda en DB como turno del mayor para no contaminar el historial.
    const isInit = user_text === "__init__"
    const messagesForClaude = isInit
      ? [{ role: "user", content: "Hola María, ¿cómo estás?" }]
      : [...history, { role: "user", content: user_text }]

    // ── 5. Llamar a Claude ────────────────────────────────────────────────────
    const claudeRes = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type":     "application/json",
        "x-api-key":        anthropicKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model:      mayor?.modelo ?? "claude-haiku-4-5-20251001",
        max_tokens: 150,  // respuestas cortas: se leen en voz alta
        system:     systemPrompt,
        messages:   messagesForClaude,
      }),
    })

    if (!claudeRes.ok) {
      // No exponemos detalles del error de Claude al cliente
      console.error("[converse] Claude API error:", await claudeRes.text())
      return jsonError("No se pudo conectar con María en este momento", 502)
    }

    const claudeData = await claudeRes.json()
    const reply: string = claudeData.content?.[0]?.text ?? ""

    // ── 6. Persistir mensajes ─────────────────────────────────────────────────
    // El mensaje sintético de __init__ no se guarda; solo la respuesta de María.
    const messagesToInsert = []
    if (!isInit) {
      messagesToInsert.push({ conversacion_id, rol: "mayor", texto: user_text })
    }
    messagesToInsert.push({ conversacion_id, rol: "maria", texto: reply })

    await supabase.from("mensajes").insert(messagesToInsert)

    // ── 7. Detectar y guardar alertas urgentes ────────────────────────────────
    if (!isInit) {
      const alerts = detectAlerts(user_text)
      if (alerts.length > 0) {
        await supabase.from("alertas").insert(
          alerts.map((a) => ({
            mayor_id,
            conversacion_id,
            nivel:         "urgente",
            categoria:     a.categoria,
            detalle:       user_text.slice(0, 300),
            disparada_por: a.disparada_por,
          }))
        )
      }
    }

    return new Response(
      JSON.stringify({ reply, conversacion_id }),
      { headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
    )
  } catch (err) {
    console.error("[converse] Error inesperado:", err)
    return jsonError("Error interno del servidor", 500)
  }
})

function jsonError(message: string, status: number): Response {
  return new Response(
    JSON.stringify({ error: message }),
    { status, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
  )
}
