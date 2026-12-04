// Etiquetas (SPEC.md, sección 8): texto libre en los movimientos ("viaje roma") para sumar gastos de varias
// categorías y ver cuánto costó algo de verdad. Funciones puras.
import type { Fecha, Movimiento } from '../data/types'
import { esGasto, normalizarConcepto } from './movimientos'

export const MAX_ETIQUETA = 40

/** Etiqueta tal como se guarda: sin "#" delante, en minúsculas, sin tildes ni espacios de más. */
export const normalizarEtiqueta = (s: string) => normalizarConcepto(s.trim().replace(/^#+/, '')).slice(0, MAX_ETIQUETA).trim()

/** Añade una etiqueta a la lista (normalizada y sin repetir). */
export function anadirEtiqueta(lista: string[], nueva: string): string[] {
  const e = normalizarEtiqueta(nueva)
  if (!e || lista.includes(e)) return lista
  return [...lista, e]
}

/** Lo que suma un movimiento al gasto de una etiqueta: gastos (no inversiones) suman, devoluciones restan. */
export function gastoDeEtiqueta(m: Movimiento): number {
  if (esGasto(m)) return m.importe
  if (m.tipo === 'devolucion') return -m.importe
  return 0
}

export interface ResumenEtiqueta {
  etiqueta: string
  /** Gasto neto: gastos menos devoluciones. */
  gasto: number
  ingresos: number
  movimientos: number
  desde: Fecha
  hasta: Fecha
}

/** Todas las etiquetas usadas, de la más reciente a la más antigua. */
export function resumenEtiquetas(movs: Movimiento[]): ResumenEtiqueta[] {
  const mapa = new Map<string, ResumenEtiqueta>()
  for (const m of movs) {
    for (const etiqueta of m.etiquetas) {
      const r = mapa.get(etiqueta) ?? { etiqueta, gasto: 0, ingresos: 0, movimientos: 0, desde: m.fecha, hasta: m.fecha }
      r.gasto += gastoDeEtiqueta(m)
      if (m.tipo === 'ingreso') r.ingresos += m.importe
      r.movimientos += 1
      if (m.fecha < r.desde) r.desde = m.fecha
      if (m.fecha > r.hasta) r.hasta = m.fecha
      mapa.set(etiqueta, r)
    }
  }
  return [...mapa.values()].sort((a, b) => (a.hasta < b.hasta ? 1 : a.hasta > b.hasta ? -1 : a.etiqueta.localeCompare(b.etiqueta)))
}

export interface DetalleEtiqueta {
  gasto: number
  ingresos: number
  /** Gasto neto por categoría, de mayor a menor (sin las que quedan a 0). */
  porCategoria: { categoriaId: string; importe: number }[]
  /** Del más reciente al más antiguo. */
  movimientos: Movimiento[]
}

export function detalleEtiqueta(movs: Movimiento[], etiqueta: string): DetalleEtiqueta {
  const suyos = movs
    .filter((m) => m.etiquetas.includes(etiqueta))
    .sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : (b.hora ?? '').localeCompare(a.hora ?? '')))
  const porCategoria = new Map<string, number>()
  let gasto = 0
  let ingresos = 0
  for (const m of suyos) {
    const g = gastoDeEtiqueta(m)
    gasto += g
    if (m.tipo === 'ingreso') ingresos += m.importe
    if (g !== 0 && m.categoriaId) porCategoria.set(m.categoriaId, (porCategoria.get(m.categoriaId) ?? 0) + g)
  }
  return {
    gasto,
    ingresos,
    porCategoria: [...porCategoria.entries()]
      .filter(([, importe]) => importe !== 0)
      .map(([categoriaId, importe]) => ({ categoriaId, importe }))
      .sort((a, b) => b.importe - a.importe),
    movimientos: suyos,
  }
}

/** Etiquetas usadas que contienen lo escrito (las más usadas primero), sin las ya puestas. */
export function sugerirEtiquetas(texto: string, movs: Movimiento[], puestas: string[], max = 6): string[] {
  const q = normalizarEtiqueta(texto)
  const uso = new Map<string, number>()
  for (const m of movs) for (const e of m.etiquetas) uso.set(e, (uso.get(e) ?? 0) + 1)
  return [...uso.entries()]
    .filter(([e]) => !puestas.includes(e) && (!q || e.includes(q)))
    .sort(([a, na], [b, nb]) => {
      const pa = q && a.startsWith(q) ? 0 : 1
      const pb = q && b.startsWith(q) ? 0 : 1
      return pa - pb || nb - na || a.localeCompare(b)
    })
    .slice(0, max)
    .map(([e]) => e)
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/** Cuándo se usó una etiqueta: "6 de mayo de 2026", "del 6 al 8 de mayo de 2026"… */
export function periodoDeEtiqueta(desde: Fecha, hasta: Fecha): string {
  const [a1, m1, d1] = desde.split('-').map(Number)
  const [a2, m2, d2] = hasta.split('-').map(Number)
  const mes = (m: number) => MESES[m - 1]
  if (desde === hasta) return `${d1} de ${mes(m1)} de ${a1}`
  if (a1 === a2 && m1 === m2) return `del ${d1} al ${d2} de ${mes(m1)} de ${a1}`
  if (a1 === a2) return `del ${d1} de ${mes(m1)} al ${d2} de ${mes(m2)} de ${a1}`
  return `de ${mes(m1)} de ${a1} a ${mes(m2)} de ${a2}`
}
