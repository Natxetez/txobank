import { useMemo, useState } from 'react'
import { Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { serieMensual } from '../../lib/estadisticas'
import { etiquetaMes, mesActual, mesesEntre, sumarMeses } from '../../lib/meses'
import { EJE, ESTILO_TOOLTIP, Filtros, PaginaEstadistica, abreviaturaMes, useFiltros, useFormatos } from './comun'

/** Evolución por meses: ingresos, gasto y ahorro, y el gasto fijo frente al variable. */
export default function MesAMes() {
  const { eje, tip } = useFormatos()
  const filtros = useFiltros()
  const { movs, todos } = filtros
  const [n, setN] = useState<6 | 12>(6)
  const mesHoy = mesActual()
  const mensual = useMemo(() => serieMensual(movs, mesesEntre(sumarMeses(mesHoy, -(n - 1)), mesHoy)), [movs, mesHoy, n])

  return (
    <PaginaEstadistica titulo="Mes a mes" cargando={todos.isPending} error={todos.error}>
      <div className="segmentado" role="tablist" aria-label="Meses">
        {([6, 12] as const).map((v) => (
          <button key={v} role="tab" aria-selected={n === v} className={n === v ? 'activa' : ''} onClick={() => setN(v)}>
            {v} meses
          </button>
        ))}
      </div>
      <Filtros filtros={filtros} conPeriodo={false} />

      <section className="bloque grafico">
        <h2>Ingresos, gasto y ahorro</h2>
        <div className="alto-grafico corto">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={mensual} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
              <CartesianGrid stroke="var(--borde)" vertical={false} />
              <XAxis dataKey="mes" tickFormatter={abreviaturaMes} tick={EJE} tickLine={false} axisLine={false} />
              <YAxis tick={EJE} tickLine={false} axisLine={false} tickFormatter={eje} width={44} />
              <Tooltip formatter={tip} labelFormatter={(m) => etiquetaMes(String(m))} contentStyle={ESTILO_TOOLTIP} />
              <ReferenceLine y={0} stroke="var(--borde)" />
              <Bar dataKey="ingresos" name="Ingresos" fill="var(--principal)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="gastoNeto" name="Gasto neto" fill="var(--acento)" radius={[4, 4, 0, 0]} />
              <Line type="monotone" dataKey="ahorro" name="Ahorro" stroke="var(--texto)" strokeWidth={2} dot={{ r: 3 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <p className="leyenda">
          <span className="l l-fijo">Ingresos</span>
          <span className="l l-variable">Gasto neto</span>
          <span className="l l-ahorro">Ahorro</span>
        </p>
      </section>

      <section className="bloque grafico">
        <h2>Fijo frente a variable</h2>
        <div className="alto-grafico corto">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={mensual} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
              <CartesianGrid stroke="var(--borde)" vertical={false} />
              <XAxis dataKey="mes" tickFormatter={abreviaturaMes} tick={EJE} tickLine={false} axisLine={false} />
              <YAxis tick={EJE} tickLine={false} axisLine={false} tickFormatter={eje} width={44} />
              <Tooltip formatter={tip} labelFormatter={(m) => etiquetaMes(String(m))} contentStyle={ESTILO_TOOLTIP} />
              <Bar dataKey="gastoFijo" name="Fijo" stackId="g" fill="var(--principal)" />
              <Bar dataKey="gastoVariable" name="Variable" stackId="g" fill="var(--acento)" radius={[4, 4, 0, 0]} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <p className="leyenda">
          <span className="l l-fijo">Fijo</span>
          <span className="l l-variable">Variable</span>
        </p>
      </section>
    </PaginaEstadistica>
  )
}
