import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useFmt } from '../components/Discreto'
import { Volver } from '../components/Volver'
import { useEconomia } from '../data/EconomiaContext'
import {
  opcCuentasDeTodas,
  opcHistorialDeTodas,
  opcMovimientosDeTodas,
  opcOtrosSaldosDeTodas,
  opcSaldosDeTodas,
} from '../data/consultas'
import { patrimonioPorEconomia, primerMesConDatos, totalesPatrimonio } from '../lib/economias'
import { patrimonioPorMes } from '../lib/estadisticas'
import { etiquetaMes, hoyISO, mesActual, mesesEntre, sumarMeses } from '../lib/meses'

type Rango = '12' | 'todo'

const ABREV = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const EJE = { fill: 'var(--secundario)', fontSize: 11 }
/** Eje en euros: "12 k" a partir de mil, si no el importe redondeado. */
const eje = (c: number) => (Math.abs(c) >= 100000 ? `${Math.round(c / 100000)} k` : `${Math.round(c / 100)}`)

/**
 * Patrimonio (SPEC.md, sección 10): el total de todo lo que se tiene, de todas las economías (cuentas y otros
 * saldos activos), sus subtotales y su evolución a fin de cada mes.
 */
export default function Patrimonio() {
  const fmt = useFmt()
  const { economias } = useEconomia()
  const hoy = hoyISO()
  const mesHoy = mesActual()
  const [rango, setRango] = useState<Rango>('12')

  const cuentas = useQuery(opcCuentasDeTodas()).data
  const saldos = useQuery(opcSaldosDeTodas()).data
  const otros = useQuery(opcOtrosSaldosDeTodas()).data
  const historial = useQuery(opcHistorialDeTodas()).data
  const movs = useQuery(opcMovimientosDeTodas(hoy)).data

  const datos = useMemo(() => {
    if (!cuentas || !saldos || !otros || !historial || !movs) return null
    const totales = totalesPatrimonio(saldos, otros, historial)
    const primero = primerMesConDatos(movs, historial) ?? mesHoy
    // "Desde el principio": al menos 2 meses (para que haya línea) y como mucho 10 años.
    const tope = sumarMeses(mesHoy, -1)
    const minimo = sumarMeses(mesHoy, -119)
    const desdeTodo = primero < tope ? primero : tope
    const desde = rango === '12' ? sumarMeses(mesHoy, -11) : desdeTodo < minimo ? minimo : desdeTodo
    const serie = patrimonioPorMes(cuentas, movs, mesesEntre(desde, mesHoy), hoy, undefined, { otros, historial })
    const inicio = serie[0]?.saldo ?? 0
    return {
      totales,
      serie,
      cambio: totales.total - inicio,
      desde: serie[0]?.mes ?? mesHoy,
      porEconomia: economias.length > 1 ? patrimonioPorEconomia(economias, saldos, otros, historial).economias : [],
    }
  }, [cuentas, saldos, otros, historial, movs, rango, mesHoy, hoy, economias])

  return (
    <section className="pantalla ancho patrimonio">
      <Volver />
      <h1>Patrimonio</h1>

      {!datos ? (
        <p className="secundario">Cargando…</p>
      ) : (
        <>
          <div className="patrimonio-total">
            <p className="etiqueta-grande">Todo lo que tienes</p>
            <p className="cifra-enorme">{fmt(datos.totales.total)}</p>
            <p className={datos.cambio >= 0 ? 'positivo cifra' : 'negativo-saldo cifra'}>
              {datos.cambio >= 0 ? '+' : '−'}
              {fmt(Math.abs(datos.cambio))}{' '}
              <span className="secundario">desde {etiquetaMes(datos.desde)}</span>
            </p>
          </div>

          <ul className="lista">
            <li className="fila">
              <span className="fila-texto">Cuentas</span>
              <span className="cifra">{fmt(datos.totales.cuentas)}</span>
            </li>
            <li className="fila">
              <span className="fila-texto">Otros saldos</span>
              <span className="cifra">{fmt(datos.totales.otros)}</span>
            </li>
          </ul>

          {datos.porEconomia.length > 0 && (
            <div className="bloque">
              <h2>Por economía</h2>
              <ul className="lista">
                {datos.porEconomia.map(({ economia, total }) => (
                  <li key={economia.id} className="fila">
                    <span className="punto" style={{ background: economia.color }} aria-hidden="true" />
                    <span className="fila-texto">{economia.nombre}</span>
                    <span className={total < 0 ? 'cifra negativo-saldo' : 'cifra'}>{fmt(total)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="bloque">
            <div className="bloque-cab">
              <h2>Evolución</h2>
            </div>
            <div className="segmentado" role="radiogroup" aria-label="Periodo">
              {(
                [
                  ['12', 'Último año'],
                  ['todo', 'Desde el principio'],
                ] as const
              ).map(([valor, texto]) => (
                <button
                  key={valor}
                  type="button"
                  role="radio"
                  aria-checked={rango === valor}
                  className={rango === valor ? 'activa' : ''}
                  onClick={() => setRango(valor)}
                >
                  {texto}
                </button>
              ))}
            </div>
            <div className="alto-grafico">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={datos.serie} margin={{ top: 8, right: 4, bottom: 0, left: -8 }}>
                  <CartesianGrid stroke="var(--borde)" vertical={false} />
                  <XAxis
                    dataKey="mes"
                    tickFormatter={(m: string) => ABREV[Number(m.slice(5, 7)) - 1]}
                    tick={EJE}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={12}
                  />
                  <YAxis
                    tick={EJE}
                    tickLine={false}
                    axisLine={false}
                    width={48}
                    domain={['auto', 'auto']}
                    tickFormatter={eje}
                  />
                  <Tooltip
                    formatter={(v) => [fmt(Number(v)), 'Patrimonio']}
                    labelFormatter={(m) => `Fin de ${etiquetaMes(String(m))}`}
                    contentStyle={{ background: 'var(--superficie)', border: '1px solid var(--borde)', borderRadius: 10 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="saldo"
                    name="Patrimonio"
                    stroke="var(--principal)"
                    fill="var(--principal)"
                    fillOpacity={0.12}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <p className="secundario pequeno">
              Saldo de todas tus cuentas más tus otros saldos a fin de cada mes (el mes actual, hasta hoy).
            </p>
          </div>
        </>
      )}
    </section>
  )
}
