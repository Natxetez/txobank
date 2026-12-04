// Reglas de categoría (SPEC.md, sección 8 → Nuevo movimiento): "si el concepto contiene «mercadona», la
// categoría es Comida". Se aprenden al guardar y se editan en Ajustes → Reglas. Funciones puras.
import type { Regla, TipoCategoria } from '../data/types'
import { normalizarConcepto } from './movimientos'

/** Largo máximo del texto de una regla (igual que en la base de datos). */
export const MAX_TEXTO_REGLA = 80

/** Texto de una regla tal como se guarda: sin mayúsculas, tildes ni espacios de más. */
export const textoDeRegla = (s: string) => normalizarConcepto(s).slice(0, MAX_TEXTO_REGLA)

/**
 * La regla que se aplica a un concepto: la de su tipo cuyo texto contiene el concepto. Si hay varias,
 * la más larga, que es la más concreta ("mercadona online" gana a "mercadona").
 */
export function reglaQueAplica(nota: string, reglas: Regla[], tipo: TipoCategoria): Regla | null {
  const concepto = normalizarConcepto(nota)
  if (!concepto) return null
  let mejor: Regla | null = null
  for (const r of reglas) {
    if (r.tipo !== tipo || !r.texto || !concepto.includes(r.texto)) continue
    if (!mejor || r.texto.length > mejor.texto.length) mejor = r
  }
  return mejor
}

export type Aprendizaje =
  | { accion: 'nada' }
  | { accion: 'crear'; regla: Omit<Regla, 'id'> }
  | { accion: 'cambiar'; id: string; categoriaId: string }

/**
 * Qué aprender al guardar un movimiento con concepto y categoría:
 * - si ya se aplica una regla con esa categoría, nada;
 * - si hay una regla con exactamente ese concepto pero otra categoría, se cambia (manda lo último elegido);
 * - si no, se crea una regla con el concepto entero (más concreta que cualquier otra que se aplique).
 */
export function aprenderRegla(nota: string, categoriaId: string, tipo: TipoCategoria, reglas: Regla[]): Aprendizaje {
  const texto = textoDeRegla(nota)
  if (!texto) return { accion: 'nada' }
  const aplica = reglaQueAplica(nota, reglas, tipo)
  if (aplica?.categoriaId === categoriaId) return { accion: 'nada' }
  const exacta = reglas.find((r) => r.tipo === tipo && r.texto === texto)
  if (exacta) return { accion: 'cambiar', id: exacta.id, categoriaId }
  return { accion: 'crear', regla: { tipo, texto, categoriaId } }
}

/** Reglas ordenadas para la lista de Ajustes: por texto. */
export const ordenarReglas = (reglas: Regla[]) => [...reglas].sort((a, b) => a.texto.localeCompare(b.texto, 'es'))
