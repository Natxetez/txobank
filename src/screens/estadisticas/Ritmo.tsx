import { useMemo } from 'react'
import { CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useFmt } from '../../components/Discreto'
import { useControlMes } from '../../data/consultas'
import { serieRitmo } from '../../lib/estadisticas'
import { hoyISO, mesActual, nombreMes } from '../../lib/meses'
import { EJE, ESTILO_TOOLTIP, Filtros, PaginaEstadistica, useFiltros, useFormatos } from './comun'

/** Gasto acumulado del mes día a día frente a la media de 3 meses, con la proyección a fin de mes. */
export default function Ritmo() {
  const fmt = useFmt()
  const { eje, tip } = useFormatos()
  const filtros = useFiltros()
  const { movs, cuentaId, todos } = filtros
  const hoy = hoyISO()
  const mesHoy = mesActual()
  const { datos: control } = useControlMes(mesHoy)
  const fijosPendientes = control
    ? control.control.fijosMes
        .filter(
          (i) =>
            i.fijo.tipo === 'gasto' &&
            (i.estado === 'pendiente' || i.estado === 'esperado') &&
            (!cuentaId || i.fijo.cuentaId === cuentaId),
        )
        .reduce((t, i) => t + i.fijo.importe, 0)
    : 0
  const ritmo = useMemo(() => serieRitmo(movs, mesHoy, hoy, fijosPendientes), [movs, mesHoy, hoy, fijosPendientes])
  const limite = !cuentaId ? (control?.control.limite?.valor ?? null) : null

  return (
    <PaginaEstadistica titulo={`Ritmo de ${nombreMes(mesHoy)}`} cargando={todos.isPending} error={todos.error}>
      <Filtros filtros={filtros} conPeriodo={false} />
      <p className="cifra-grande">{fmt(Math.round(ritmo.proyectadoFinMes))}</p>
      <p className="secundario sin-margen">Lo que gastarás este mes si sigues a este ritmo (con los fijos pendientes).</p>
      <div className="alto-grafico">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={ritmo.puntos} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
            <CartesianGrid stroke="var(--borde)" vertical={false} />
            <XAxis dataKey="dia" tick={EJE} tickLine={false} axisLine={false} interval={4} />
            <YAxis tick={EJE} tickLine={false} axisLine={false} tickFormatter={eje} width={44} />
            <Tooltip formatter={tip} labelFormatter={(d) => `Día ${d}`} contentStyle={ESTILO_TOOLTIP} />
            {limite !== null && <ReferenceLine y={limite} stroke="var(--peligro)" strokeDasharray="4 4" />}
            <Line type="monotone" dataKey="media" name="Media 3 meses" stroke="var(--secundario)" strokeWidth={1.5} dot={false} connectNulls />
            <Line type="stepAfter" dataKey="real" name="Este mes" stroke="var(--principal)" strokeWidth={2.5} dot={false} connectNulls={false} />
            <Line type="linear" dataKey="proyeccion" name="Proyección" stroke="var(--principal)" strokeWidth={2} strokeDasharray="4 4" dot={false} connectNulls />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <p className="leyenda">
        <span className="l l-real">Este mes</span>
        <span className="l l-media">Media 3 meses</span>
        <span className="l l-proy">Proyección</span>
        {limite !== null && <span className="l l-limite">Límite {fmt(limite)}</span>}
      </p>
    </PaginaEstadistica>
  )
}
