import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Cliente nullable: la app funciona en modo mock sin variables de entorno.
// Las funciones helpers comprueban supabase antes de usarlo.
export const supabase = (supabaseUrl && supabaseKey)
  ? createClient(supabaseUrl, supabaseKey)
  : null

export const isConfigured = Boolean(supabaseUrl && supabaseKey)

// ─── Mayores ──────────────────────────────────────────────────────────────────

/**
 * Crea un mayor en la base de datos y vincula al cuidador autenticado.
 * Devuelve el UUID del nuevo mayor.
 */
export async function crearMayor(nombre, edad, voz, userId) {
  if (!supabase) {
    await new Promise((r) => setTimeout(r, 500))
    return crypto.randomUUID()
  }

  const { data, error } = await supabase.rpc('onboard_nuevo_mayor', {
    p_nombre:  nombre,
    p_edad:    edad ? parseInt(edad, 10) : null,
    p_voz:     voz || null,
    p_user_id: userId ?? null,
  })
  if (error) throw new Error(error.message)
  return data
}

/**
 * Obtiene el mayor_id vinculado a un usuario autenticado.
 */
export async function obtenerMayorIdDeUsuario(userId) {
  if (!supabase || !userId) return null

  const { data } = await supabase.rpc('leer_circulo_por_usuario', { p_user_id: userId })
  return data?.[0]?.mayor_id ?? null
}

// ─── Círculo ──────────────────────────────────────────────────────────────────

export async function leerCirculo(mayorId) {
  if (!supabase || !mayorId) return []
  const { data, error } = await supabase.rpc('leer_circulo', { p_mayor_id: mayorId })
  if (error) throw new Error(error.message)
  return data ?? []
}

export async function agregarPersonaCirculo(mayorId, persona) {
  if (!supabase) {
    await new Promise((r) => setTimeout(r, 400))
    return { ...persona, id: crypto.randomUUID(), mayor_id: mayorId }
  }
  const { data, error } = await supabase.rpc('agregar_persona_circulo', {
    p_mayor_id:    mayorId,
    p_nombre:      persona.nombre,
    p_rol:         persona.rol ?? '',
    p_email:       persona.email || null,
    p_es_cuidador: persona.es_cuidador ?? false,
  })
  if (error) throw new Error(error.message)
  return { ...persona, id: data, mayor_id: mayorId }
}

export async function eliminarPersonaCirculo(id) {
  if (!supabase) return
  const { error } = await supabase.rpc('eliminar_persona_circulo', { p_id: id })
  if (error) throw new Error(error.message)
}

// ─── Stats del mayor (charlas hoy + días seguidos) ───────────────────────────

export async function leerStatsMayor(mayorId) {
  if (!supabase || !mayorId) return { charlas_hoy: 0, dias_seguidos: 0 }
  const { data, error } = await supabase.rpc('leer_stats_mayor', { p_mayor_id: mayorId })
  if (error) throw new Error(error.message)
  // RETURNS TABLE → data es array, tomamos la primera fila
  return data?.[0] ?? { charlas_hoy: 0, dias_seguidos: 0 }
}

// ─── Resumen diario ───────────────────────────────────────────────────────────

export async function leerResumenDiario(mayorId) {
  if (!supabase || !mayorId) return null
  const hoy = new Date().toISOString().split('T')[0]
  const { data, error } = await supabase.rpc('leer_resumen_diario', {
    p_mayor_id: mayorId,
    p_fecha:    hoy,
  })
  if (error) throw new Error(error.message)
  return data?.[0] ?? null
}

// ─── Alertas ──────────────────────────────────────────────────────────────────

export async function leerAlertas(mayorId) {
  if (!supabase || !mayorId) return []
  const { data, error } = await supabase.rpc('leer_alertas', { p_mayor_id: mayorId })
  if (error) throw new Error(error.message)
  return data ?? []
}

export async function marcarAlertaAtendida(id) {
  if (!supabase) return
  const { error } = await supabase.rpc('marcar_alerta_atendida', { p_id: id })
  if (error) throw new Error(error.message)
}

// ─── Editar / foto del círculo ────────────────────────────────────────────────

export async function actualizarPersonaCirculo(id, { nombre, rol, email, avatar_url, telefono }) {
  if (!supabase) return
  const { error } = await supabase.rpc('actualizar_persona_circulo', {
    p_id:         id,
    p_nombre:     nombre,
    p_rol:        rol || '',
    p_email:      email || '',
    p_avatar_url: avatar_url || null,
    p_telefono:   telefono || '',
  })
  if (error) throw new Error(error.message)
}

export async function subirFotoPersona(mayorId, personaId, file) {
  if (!supabase) return null
  const ext  = (file.name.split('.').pop() || 'jpg').toLowerCase()
  const path = `${mayorId}/${personaId}_${Date.now()}.${ext}`
  const { error } = await supabase.storage
    .from('avatars')
    .upload(path, file, { upsert: false, contentType: file.type })
  if (error) throw new Error(error.message)
  const { data } = supabase.storage.from('avatars').getPublicUrl(path)
  return data.publicUrl
}

// ─── Datos del mayor ─────────────────────────────────────────────────────────

export async function leerDatosMayor(mayorId) {
  if (!supabase || !mayorId) return null
  const { data, error } = await supabase.rpc('leer_datos_mayor', { p_mayor_id: mayorId })
  if (error) return null
  return data?.[0] ?? null
}

// ─── Recuerdos ────────────────────────────────────────────────────────────────

/**
 * Inserta un lote de recuerdos asociados a un mayor.
 * En modo mock (sin Supabase), simula latencia y devuelve sin error.
 */
export async function guardarRecuerdos(mayorId, recuerdos) {
  if (!supabase) {
    await new Promise((r) => setTimeout(r, 900))
    return
  }

  const { error } = await supabase.rpc('guardar_recuerdos_fn', {
    p_mayor_id:  mayorId,
    p_recuerdos: recuerdos.map((r) => ({
      categoria: r.categoria,
      contenido: r.contenido,
    })),
  })
  if (error) throw new Error(error.message)
}

/**
 * Recupera todos los recuerdos de un mayor agrupados por categoría.
 *
 * @returns {{ [categoria: string]: object[] }}
 */
export async function obtenerRecuerdos(mayorId) {
  if (!supabase) return {}
  const { data, error } = await supabase.rpc('leer_recuerdos', { p_mayor_id: mayorId })
  if (error) throw new Error(error.message)
  return (data ?? []).reduce((acc, item) => {
    acc[item.categoria] = [...(acc[item.categoria] ?? []), item]
    return acc
  }, {})
}
