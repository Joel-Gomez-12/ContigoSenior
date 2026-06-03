import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import { SUMMARY_SYSTEM_PROMPT } from "../_shared/prompts.ts"

const CORS_HEADERS = {
  "Access-Control-Allow-Origin":  "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}

// ─── Parser de la respuesta estructurada de Claude ───────────────────────────
// Claude devuelve texto con secciones RESUMEN:, DESTACADOS: y ANIMO:.
// Si el formato no se respeta, usamos fallbacks razonables.
function parseClaudeResponse(text: string): {
  resumen:      string
  destacados:   string
  estado_animo: string
} {
  const resumenMatch     = text.match(/RESUMEN:\s*([\s\S]*?)(?=DESTACADOS:|ANIMO:|$)/i)
  const destacadosMatch  = text.match(/DESTACADOS:\s*([\s\S]*?)(?=ANIMO:|$)/i)
  const animoMatch       = text.match(/ANIMO:\s*(\w+)/i)

  const animoValido = new Set([
    "animada", "tranquila", "nostalgica", "triste", "ansiosa", "confusa",
  ])
  const animoRaw = animoMatch?.[1]?.toLowerCase().trim() ?? "tranquila"

  return {
    resumen:      resumenMatch?.[1]?.trim()     ?? text.trim(),
    destacados:   destacadosMatch?.[1]?.trim()  ?? "",
    estado_animo: animoValido.has(animoRaw) ? animoRaw : "tranquila",
  }
}

// ─── Handler principal ────────────────────────────────────────────────────────
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS })
  }

  try {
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
    // fecha: YYYY-MM-DD. Por defecto = hoy. Permite regenerar resúmenes pasados.
    const body = await req.json().catch(() => ({}))
    const { mayor_id, fecha: fechaParam } = body

    if (!mayor_id) {
      return jsonError("Parámetro requerido: mayor_id", 400)
    }

    const fecha = fechaParam ?? new Date().toISOString().slice(0, 10)

    // Rango completo del día en UTC para comparar con iniciada_en (timestamptz)
    const fechaInicio = `${fecha}T00:00:00.000Z`
    const fechaFin    = `${fecha}T23:59:59.999Z`

    // ── 1. Conversaciones del día ─────────────────────────────────────────────
    const { data: conversaciones, error: convErr } = await supabase
      .from("conversaciones")
      .select("id")
      .eq("mayor_id", mayor_id)
      .gte("iniciada_en", fechaInicio)
      .lte("iniciada_en", fechaFin)

    if (convErr) throw convErr

    // ── 2. Mensajes de esas conversaciones ────────────────────────────────────
    let transcripcion = ""
    if (conversaciones && conversaciones.length > 0) {
      const convIds = conversaciones.map((c: { id: string }) => c.id)

      const { data: mensajes, error: msgErr } = await supabase
        .from("mensajes")
        .select("rol, texto, created_at")
        .in("conversacion_id", convIds)
        .order("created_at")

      if (msgErr) throw msgErr

      transcripcion = (mensajes ?? [])
        .map((m: { rol: string; texto: string }) =>
          `${m.rol === "maria" ? "María" : "Mayor"}: ${m.texto}`
        )
        .join("\n")
    }

    if (!transcripcion) {
      transcripcion = "(No hubo conversaciones este día.)"
    }

    // ── 3. Llamar a Claude para generar el resumen ────────────────────────────
    const systemPrompt = SUMMARY_SYSTEM_PROMPT.replace(
      "{TRANSCRIPCIONES_DEL_DIA}",
      transcripcion
    )

    const claudeRes = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type":      "application/json",
        "x-api-key":         anthropicKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model:      "claude-haiku-4-5-20251001",
        max_tokens: 500,
        system:     systemPrompt,
        messages:   [
          { role: "user", content: "Genera el informe del día." },
        ],
      }),
    })

    if (!claudeRes.ok) {
      console.error("[resumen-diario] Claude API error:", await claudeRes.text())
      return jsonError("No se pudo generar el resumen", 502)
    }

    const claudeData = await claudeRes.json()
    const responseText: string = claudeData.content?.[0]?.text ?? ""

    // ── 4. Parsear respuesta estructurada ─────────────────────────────────────
    const { resumen, destacados, estado_animo } = parseClaudeResponse(responseText)

    // ── 5. Guardar en la base de datos (upsert por mayor_id + fecha) ──────────
    const { data: upserted, error: upsertErr } = await supabase
      .from("resumenes_diarios")
      .upsert(
        { mayor_id, fecha, resumen, estado_animo, destacados },
        { onConflict: "mayor_id,fecha" }
      )
      .select()
      .single()

    if (upsertErr) throw upsertErr

    return new Response(
      JSON.stringify(upserted),
      { headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
    )
  } catch (err) {
    console.error("[resumen-diario] Error inesperado:", err)
    return jsonError("Error interno del servidor", 500)
  }
})

function jsonError(message: string, status: number): Response {
  return new Response(
    JSON.stringify({ error: message }),
    { status, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
  )
}
