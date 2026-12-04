// Piezas compartidas por las páginas de Estadísticas.
import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { useFmt } from '../../components/Discreto'
import { Volver } from '../../components/Volver'
import { useTodosMovimientos } from '../../data/consultas'
import { useCuentas } from '../../data/hooks'
import type { Movimiento } from '../../data/types'
import { PERIODOS, deCuenta, mesesDelPeriodo, mesesPeriodoAnterior, variacion } from '../../lib/estadisticas'
import type { Periodo } from '../../lib/estadisticas'
import { mesActual, nombreMes } from '../../lib/meses'

export const EJE = { fill: 'var(--secundario)', fontSize: 11 }
export const ESTILO_TOOLTIP = { background: 'var(--superficie)', border: '1px solid var(--borde)', borderRadius: 10 }
const ABREV = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
export const abreviaturaMes = (mes: string) => ABREV[Number(mes.slice(5, 7)) - 1]

/** Formateadores de ejes y tooltips (en modo discreto, el eje queda vacío). */
export function useFormatos() {
  const fmt = useFmt()
  return {
    eje: (v: number) => (fmt(1) === '•••' ? '' : `${Math.round(v / 100)}`),
    tip: (v: unknown) => fmt(Number(v)),
  }
}

// El periodo y la cuenta se recuerdan al pasar de una página de Estadísticas a otra.
let periodoGuardado: Periodo = 'mes'
let cuentaGuardada = ''

/** Periodo y cuenta elegidos, con los movimientos ya filtrados por cuenta. */
export function useFiltros() {
  const [periodo, setPeriodoEstado] = useState<Periodo>(periodoGuardado)
  const [cuentaId, setCuentaEstado] = useState(cuentaGuardada)
  const todos = useTodosMovimientos()
  const mesHoy = mesActual()
  const movs: Movimiento[] = useMemo(() => deCuenta(todos.data ?? [], cuentaId || undefined), [todos.data, cuentaId])
  const meses = mesesDelPeriodo(periodo, mesHoy)
  const anteriores = mesesPeriodoAnterior(periodo, mesHoy)
  return {
    todos,
    movs,
    periodo,
    cuentaId,
    meses,
    anteriores,
    etiquetaPrevio: periodo === 'mes' ? `frente a ${nombreMes(anteriores[0])}` : 'frente al periodo anterior',
    setPeriodo: (p: Periodo) => {
      periodoGuardado = p
      setPeriodoEstado(p)
    },
    setCuentaId: (id: string) => {
      cuentaGuardada = id
      setCuentaEstado(id)
    },
  }
}

/** Periodo (Este mes, 3 meses…) y, si hay más de una cuenta, la cuenta. */
export function Filtros({ filtros, conPeriodo = true }: { filtros: ReturnType<typeof useFiltros>; conPeriodo?: boolean }) {
  const cuentas = (useCuentas().data ?? []).filter((c) => !c.archivada || c.id === filtros.cuentaId)
  return (
    <div className="filtros-estadisticas">
      {conPeriodo && (
        <div className="pestanas" role="tablist" aria-label="Periodo">
          {PERIODOS.map((p) => (
            <button
              key={p.id}
              role="tab"
              aria-selected={filtros.periodo === p.id}
              className={filtros.periodo === p.id ? 'activa' : ''}
              onClick={() => filtros.setPeriodo(p.id)}
            >
              {p.etiqueta}
            </button>
          ))}
        </div>
      )}
      {cuentas.length > 1 && (
        <select aria-label="Cuenta" value={filtros.cuentaId} onChange={(e) => filtros.setCuentaId(e.target.value)}>
          <option value="">Todas las cuentas</option>
          {cuentas.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </select>
      )}
    </div>
  )
}

/** Página de Estadísticas: volver, título y el contenido (con "Cargando…" mientras llegan los movimientos). */
export function PaginaEstadistica({
  titulo,
  cargando,
  error,
  children,
}: {
  titulo: string
  cargando: boolean
  error?: Error | null
  children: ReactNode
}) {
  return (
    <section className="pantalla ancho estadisticas">
      <Volver />
      <h1>{titulo}</h1>
      {cargando ? (
        <p className="secundario">Cargando…</p>
      ) : error ? (
        <p className="error" role="alert">
          {error.message}
        </p>
      ) : (
        children
      )}
    </section>
  )
}

export function Variacion({
  actual,
  anterior,
  buenoSiSube,
  etiqueta,
}: {
  actual: number
  anterior: number
  buenoSiSube: boolean
  etiqueta: string
}) {
  const v = variacion(actual, anterior)
  if (v === null || Math.abs(v) < 0.005) return null
  const sube = v > 0
  const bueno = sube === buenoSiSube
  return (
    <span className={bueno ? 'variacion buena' : 'variacion mala'}>
      {sube ? '↑' : '↓'} {Math.round(Math.abs(v) * 100)} % {etiqueta}
    </span>
  )
}

export function Barras({
  filas,
  onTocar,
}: {
  filas: { id: string; etiqueta: string; valor: number; detalle?: ReactNode; color: string }[]
  onTocar?: (id: string) => void
}) {
  const fmt = useFmt()
  const max = Math.max(1, ...filas.map((f) => f.valor))
  return (
    <ul className="barras-h">
      {filas.map((f) => (
        <li key={f.id}>
          <button type="button" className="barra-h" disabled={!onTocar} onClick={() => onTocar?.(f.id)}>
            <span className="barra-h-cab">
              <span>{f.etiqueta}</span>
              <span className="cifra">{fmt(f.valor)}</span>
            </span>
            <span className="barra-fondo">
              <span style={{ width: `${(Math.max(0, f.valor) / max) * 100}%`, background: f.color }} />
            </span>
            {f.detalle && <span className="secundario pequeno">{f.detalle}</span>}
          </button>
        </li>
      ))}
    </ul>
  )
}
