import { useMemo } from 'react'
import { useFmt } from '../../components/Discreto'
import { useAjustes } from '../../data/hooks'
import { objetivoAhorro } from '../../lib/control'
import { resumenPeriodo } from '../../lib/estadisticas'
import { hoyISO } from '../../lib/meses'
import { Filtros, PaginaEstadistica, Variacion, useFiltros } from './comun'

/** Las cifras del periodo: ingresos, gasto, ahorro, tasa de ahorro y gasto variable al día. */
export default function Resumen() {
  const fmt = useFmt()
  const filtros = useFiltros()
  const { movs, meses, anteriores, etiquetaPrevio, todos } = filtros
  const ajustes = useAjustes().data
  const hoy = hoyISO()
  const resumen = useMemo(() => resumenPeriodo(movs, meses, hoy), [movs, meses, hoy])
  const previo = useMemo(() => resumenPeriodo(movs, anteriores, hoy), [movs, anteriores, hoy])
  const objetivo = ajustes ? objetivoAhorro(ajustes, resumen.ingresos) : 0

  return (
    <PaginaEstadistica titulo="Resumen" cargando={todos.isPending} error={todos.error}>
      <Filtros filtros={filtros} />
      <div className="tiles">
        <div className="tile">
          <span className="secundario pequeno">Ingresos</span>
          <strong className="cifra">{fmt(resumen.ingresos)}</strong>
          <Variacion actual={resumen.ingresos} anterior={previo.ingresos} buenoSiSube etiqueta={etiquetaPrevio} />
        </div>
        <div className="tile">
          <span className="secundario pequeno">Gasto neto</span>
          <strong className="cifra">{fmt(resumen.gastoNeto)}</strong>
          <span className="secundario pequeno">
            Fijo {fmt(resumen.gastoFijo)} · variable {fmt(resumen.gastoVariable)}
          </span>
          <Variacion actual={resumen.gastoNeto} anterior={previo.gastoNeto} buenoSiSube={false} etiqueta={etiquetaPrevio} />
        </div>
        <div className="tile">
          <span className="secundario pequeno">Ahorro</span>
          <strong className="cifra">{fmt(resumen.ahorro)}</strong>
          <Variacion actual={resumen.ahorro} anterior={previo.ahorro} buenoSiSube etiqueta={etiquetaPrevio} />
        </div>
        <div className="tile">
          <span className="secundario pequeno">Tasa de ahorro</span>
          <strong className="cifra">{resumen.tasaAhorro === null ? '—' : `${Math.round(resumen.tasaAhorro * 100)} %`}</strong>
          {objetivo > 0 && <span className="secundario pequeno">Objetivo {fmt(objetivo)} al mes</span>}
        </div>
        <div className="tile">
          <span className="secundario pequeno">Gasto variable al día</span>
          <strong className="cifra">
            {resumen.variableMedioDiario === null ? '—' : fmt(Math.round(resumen.variableMedioDiario))}
          </strong>
          {resumen.variableMedioDiario !== null && previo.variableMedioDiario !== null && (
            <Variacion
              actual={resumen.variableMedioDiario}
              anterior={previo.variableMedioDiario}
              buenoSiSube={false}
              etiqueta={etiquetaPrevio}
            />
          )}
        </div>
      </div>
    </PaginaEstadistica>
  )
}
