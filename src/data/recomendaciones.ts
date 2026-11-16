import { useCallback, useMemo, useState } from 'react'
import { useFmt } from '../components/Discreto'
import { generarRecomendaciones } from '../lib/recomendaciones'
import type { Recomendacion } from '../lib/recomendaciones'
import { mesDeCuenta } from '../lib/control'
import { hoyISO, mesActual, sumarMeses } from '../lib/meses'
import { useFijos, useOmitidos, usePresupuestos, useTodosMovimientos } from './consultas'
import { useAjustes, useCategorias } from './hooks'

const CLAVE_DESCARTADAS = 'txobank.recomendaciones.descartadas'

function leerDescartadas(): string[] {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_DESCARTADAS) ?? '[]') as string[]
  } catch {
    return []
  }
}

export interface EstadoRecomendaciones {
  cargando: boolean
  /** Las que no se han cerrado: las únicas que salen en Inicio. */
  pendientes: Recomendacion[]
  /** Todas, con si ya se cerraron (vistas): la lista completa de Estadísticas → Recomendaciones. */
  todas: { recomendacion: Recomendacion; vista: boolean }[]
  faltanDatos: boolean
  /** La cierra: deja de salir en Inicio, pero sigue en la lista de recomendaciones como vista. */
  descartar: (id: string) => void
}

/**
 * Recomendaciones de hoy. Al cerrar una, ya no vuelve a Inicio; en la lista completa sigue, como vista.
 * El id lleva el mes, así que si el mes siguiente se repite (con datos nuevos) es otra y sí sale.
 * Las cerradas se guardan en el dispositivo.
 */
export function useRecomendaciones(): EstadoRecomendaciones {
  const fmt = useFmt()
  const todos = useTodosMovimientos()
  const categorias = useCategorias()
  const presupuestos = usePresupuestos()
  const ajustes = useAjustes()
  const fijos = useFijos()
  const omitidos = useOmitidos()
  const [descartadas, setDescartadas] = useState(leerDescartadas)

  const resultado = useMemo(() => {
    if (!todos.data || !categorias.data || !presupuestos.data || !ajustes.data || !fijos.data || !omitidos.data) return null
    return generarRecomendaciones(
      {
        hoy: hoyISO(),
        movimientos: todos.data,
        categorias: categorias.data,
        presupuestos: presupuestos.data,
        ajustes: ajustes.data,
        fijos: fijos.data,
        omitidos: omitidos.data,
      },
      fmt,
    )
  }, [todos.data, categorias.data, presupuestos.data, ajustes.data, fijos.data, omitidos.data, fmt])

  const descartar = useCallback((id: string) => {
    setDescartadas((actuales) => {
      // Solo se guardan las del mes en curso: las anteriores ya no vuelven a salir.
      const mes = hoyISO().slice(0, 7)
      const nuevas = [...actuales.filter((d) => d.endsWith(mes)), id]
      try {
        localStorage.setItem(CLAVE_DESCARTADAS, JSON.stringify(nuevas))
      } catch {
        /* sin almacenamiento: se descarta hasta cerrar la app */
      }
      return nuevas
    })
  }, [])

  const todas = (resultado?.recomendaciones ?? []).map((r) => ({ recomendacion: r, vista: descartadas.includes(r.id) }))
  return {
    cargando: !resultado,
    pendientes: todas.filter((t) => !t.vista).map((t) => t.recomendacion),
    todas,
    faltanDatos: resultado?.faltanDatos ?? false,
    descartar,
  }
}

/** El mes anterior, si su resumen está pendiente (tuvo movimientos y aún no se ha visto); si no, null. */
export function useRevisionPendiente(): string | null {
  const todos = useTodosMovimientos()
  const anterior = sumarMeses(mesActual(), -1)
  if (revisionVista(anterior)) return null
  return (todos.data ?? []).some((m) => mesDeCuenta(m) === anterior) ? anterior : null
}

const claveRevision = (mes: string) => `txobank.revision.${mes.slice(0, 7)}`

export function revisionVista(mes: string): boolean {
  try {
    return localStorage.getItem(claveRevision(mes)) === '1'
  } catch {
    return false
  }
}

export function marcarRevisionVista(mes: string): void {
  try {
    localStorage.setItem(claveRevision(mes), '1')
  } catch {
    /* no pasa nada: la tarjeta seguirá saliendo */
  }
}
