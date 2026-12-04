import { useMemo, useState } from 'react'
import { useHojaMovimiento } from '../../components/ContextoMovimiento'
import { useFmt } from '../../components/Discreto'
import { useCategorias } from '../../data/hooks'
import { calendarioGasto, rachaSinGasto } from '../../lib/estadisticas'
import { hoyISO, mesActual, nombreMes } from '../../lib/meses'
import { Filtros, PaginaEstadistica, useFiltros } from './comun'

/** Gasto variable de cada día del mes, con los días sin gasto y la racha actual. */
export default function Calendario() {
  const fmt = useFmt()
  const hoja = useHojaMovimiento()
  const filtros = useFiltros()
  const { movs, todos } = filtros
  const categorias = useCategorias().data ?? []
  const [diaElegido, setDiaElegido] = useState<string | null>(null)
  const hoy = hoyISO()
  const mesHoy = mesActual()
  const calendario = useMemo(() => calendarioGasto(movs, mesHoy, hoy), [movs, mesHoy, hoy])
  const racha = useMemo(() => rachaSinGasto(movs, hoy), [movs, hoy])
  const delDia = diaElegido ? movs.filter((m) => m.fecha === diaElegido) : []

  return (
    <PaginaEstadistica titulo={`Calendario de ${nombreMes(mesHoy)}`} cargando={todos.isPending} error={todos.error}>
      <Filtros filtros={filtros} conPeriodo={false} />
      <p className="secundario sin-margen">
        {calendario.diasSinGasto} días sin gasto variable · racha actual: {racha} {racha === 1 ? 'día' : 'días'}
      </p>
      <div className="calendario" role="grid" aria-label="Gasto variable por día">
        {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => (
          <span key={d} className="cal-cabecera" aria-hidden="true">
            {d}
          </span>
        ))}
        {Array.from({ length: calendario.huecoInicial }, (_, i) => (
          <span key={`hueco-${i}`} aria-hidden="true" />
        ))}
        {calendario.dias.map((d) => (
          <button
            key={d.dia}
            type="button"
            role="gridcell"
            className={`dia-cal n${d.nivel}${d.futuro ? ' futuro' : ''}${diaElegido === d.fecha ? ' elegido' : ''}`}
            aria-label={`Día ${d.dia}: ${fmt(d.gastoVariable)}`}
            onClick={() => setDiaElegido(diaElegido === d.fecha ? null : d.fecha)}
          >
            {d.dia}
          </button>
        ))}
      </div>
      {diaElegido ? (
        <div className="bloque">
          <h2>Día {Number(diaElegido.slice(8))}</h2>
          {delDia.length === 0 ? (
            <p className="secundario">Sin movimientos.</p>
          ) : (
            <ul className="lista">
              {delDia.map((m) => (
                <li key={m.id}>
                  <button className="fila" onClick={() => hoja.abrirEditar(m)}>
                    <span className="fila-texto">{m.nota || categorias.find((c) => c.id === m.categoriaId)?.nombre || 'Traspaso'}</span>
                    <span className="cifra">{fmt(m.importe)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <p className="secundario pequeno">Toca un día para ver sus movimientos.</p>
      )}
    </PaginaEstadistica>
  )
}
