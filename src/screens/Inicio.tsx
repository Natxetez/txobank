import { SelectorMes } from '../components/SelectorMes'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BotonDiscreto, useFmt } from '../components/Discreto'
import { Icono, IconoCategoria } from '../components/Icono'
import { ProximosCargos } from '../components/ProximosCargos'
import { useControlMes, useTodosMovimientos } from '../data/consultas'
import { useCategorias } from '../data/hooks'
import type { Movimiento } from '../data/types'
import { ingresosFrenteAGastos, progresoPresupuestos, resumenPresupuestos } from '../lib/control'
import type { Control } from '../lib/control'
import { resumenFijos } from '../lib/fijos'
import { hoyISO, mesActual, mesDeFecha, nombreMes } from '../lib/meses'
import { useHojaMovimiento } from '../components/ContextoMovimiento'
import { SelectorEconomia } from '../components/SelectorEconomia'

const TEXTO_ESTADO = { bien: 'Vas bien', ajustado: 'Vas ajustado', pasado: 'Te pasas' } as const

/** Últimos movimientos que se ven en Inicio; el resto, en Movimientos. */
const ULTIMOS = 3

/**
 * La cifra del mes. Con presupuesto total, "Te quedan"; sin él, lo que se ahorra (ingresos menos gastos).
 * Toda la cifra abre el detalle de ingresos y gastos.
 */
function Protagonista({ control }: { control: Control }) {
  const fmt = useFmt()
  const { limite, disponible, disponibleSinPendientes, estado, disponiblePorDia, diasQueQuedan, resumen, fijosGastoPendiente, mes } =
    control
  const enlace = `/mes/ingresos-gastos?mes=${mes}`

  if (!limite || disponible === null || disponibleSinPendientes === null || estado === null) {
    const r = ingresosFrenteAGastos(control)
    const gastos = r.gastoFijo + r.gastoVariable
    return (
      <Link to={enlace} className="protagonista sin-limite">
        <p className="etiqueta-grande">{r.ahorro >= 0 ? 'Ahorras' : 'Gastas más de lo que entra'}</p>
        <p className={r.ahorro >= 0 ? 'cifra-enorme' : 'cifra-enorme negativo-saldo'}>{fmt(Math.abs(r.ahorro))}</p>
        <p className="por-dia">
          Entran {fmt(r.ingresos)} · salen {fmt(gastos)}
        </p>
      </Link>
    )
  }

  // La cifra grande no cuenta los fijos pendientes (no cuentan hasta que se cobran); el estado y el
  // "al día" sí, para no llevarse sorpresas.
  const pasado = disponibleSinPendientes < 0
  const fraccionFijo = limite.valor > 0 ? Math.min(1, resumen.gastoFijo / limite.valor) : 0
  const fraccionVariable = limite.valor > 0 ? Math.min(1 - fraccionFijo, Math.max(0, resumen.gastoVariable) / limite.valor) : 0

  return (
    <Link to={enlace} className={`protagonista ${estado}`}>
      <p className="estado-texto">{TEXTO_ESTADO[estado]}</p>
      <p className="etiqueta-grande">{pasado ? 'Te has pasado' : 'Te quedan'}</p>
      <p className="cifra-enorme">{fmt(Math.abs(disponibleSinPendientes))}</p>
      {disponible >= 0 && disponiblePorDia !== null && diasQueQuedan > 0 && (
        <p className="por-dia">
          {fmt(Math.round(disponiblePorDia))} al día durante {diasQueQuedan} {diasQueQuedan === 1 ? 'día' : 'días'}
        </p>
      )}
      {fijosGastoPendiente > 0 && disponible < 0 && (
        <p className="tras-pendientes">Con los cargos pendientes te pasarás {fmt(-disponible)}</p>
      )}
      <div className="barra-gasto" role="img" aria-label={`Gastado ${fmt(resumen.gastoNeto)} de ${fmt(limite.valor)}`}>
        <span className="tramo fijo" style={{ width: `${fraccionFijo * 100}%` }} />
        <span className="tramo variable" style={{ width: `${fraccionVariable * 100}%` }} />
      </div>
    </Link>
  )
}

/**
 * Inicio (SPEC.md, sección 8): solo lo del día a día. La cifra del mes, los cargos que llegan, tres filas que
 * abren el detalle (ingresos y gastos, presupuestos, fijos) y los últimos movimientos.
 */
export function Inicio() {
  const fmt = useFmt()
  const hoja = useHojaMovimiento()
  const [mes, setMes] = useState(mesActual())
  const { datos, cargando, error } = useControlMes(mes)
  const todos = useTodosMovimientos()
  const categorias = useCategorias().data ?? []

  const hoy = hoyISO()
  const esMesActual = mes === mesActual()

  const ultimos: Movimiento[] = useMemo(
    () => (todos.data ?? []).filter((m) => m.fecha <= hoy).slice(0, ULTIMOS),
    [todos.data, hoy],
  )
  const hayMovimientosEnElMes = (datos?.movimientos ?? []).some((m) => mesDeFecha(m.fecha) === mes)

  const progreso = datos ? progresoPresupuestos(datos.control, datos.presupuestos, categorias) : []
  const presupuestos = resumenPresupuestos(progreso)
  const resumenF = resumenFijos(datos?.control.fijosMes ?? [])
  const ig = datos ? ingresosFrenteAGastos(datos.control) : null
  const cat = (id: string | null) => categorias.find((c) => c.id === id)

  return (
    <section className="pantalla ancho inicio">
      <div className="cabecera-inicio">
        <SelectorEconomia />
        <BotonDiscreto />
      </div>
      <SelectorMes mes={mes} onCambiar={setMes} />

      {cargando && <p className="secundario">Cargando…</p>}
      {error && (
        <p className="error" role="alert">
          {error.message}
        </p>
      )}

      {datos && (
        <>
          <Protagonista control={datos.control} />

          {!hayMovimientosEnElMes && (
            <p className="vacio">
              Aún no hay gastos en {nombreMes(mes)}.{' '}
              <button className="enlace-boton" onClick={() => hoja.abrirNuevo()}>
                Añade el primero con +
              </button>
            </p>
          )}

          {esMesActual && <ProximosCargos />}

          <nav className="lista" aria-label="Detalle del mes">
            {datos.control.limite && ig && (
              <Link to={`/mes/ingresos-gastos?mes=${mes}`} className="fila">
                <span className="fila-texto">
                  <span>Ingresos y gastos</span>
                  <span className="secundario pequeno">
                    {ig.ahorro >= 0 ? `Ahorras ${fmt(ig.ahorro)}` : `Gastas ${fmt(-ig.ahorro)} más de lo que entra`}
                  </span>
                </span>
                <Icono nombre="derecha" className="chevron" />
              </Link>
            )}
            <Link to={presupuestos ? `/mes/presupuestos?mes=${mes}` : '/presupuestos'} className="fila">
              <span className="fila-texto">
                <span>Presupuestos</span>
                <span className={`pequeno ${presupuestos ? `nivel-${presupuestos.nivel}` : 'secundario'}`}>
                  {presupuestos?.texto ?? 'Sin presupuestos por categoría'}
                </span>
              </span>
              <Icono nombre="derecha" className="chevron" />
            </Link>
            <Link to="/fijos" className="fila">
              <span className="fila-texto">
                <span>Fijos del mes</span>
                <span className="secundario pequeno">
                  {resumenF.total > 0
                    ? `${resumenF.pagados} de ${resumenF.total} pagados · ${fmt(resumenF.importePagado)} de ${fmt(resumenF.importeTotal)}`
                    : 'Ninguno este mes'}
                </span>
              </span>
              <Icono nombre="derecha" className="chevron" />
            </Link>
          </nav>
        </>
      )}

      <div className="bloque">
        <div className="bloque-cab">
          <h2>Últimos movimientos</h2>
          <Link to="/movimientos" className="enlace">
            Ver todos
          </Link>
        </div>
        {ultimos.length === 0 ? (
          <p className="secundario">Todavía no hay movimientos.</p>
        ) : (
          <ul className="lista">
            {ultimos.map((m) => {
              const c = cat(m.categoriaId)
              const positivo = m.tipo === 'ingreso' || m.tipo === 'devolucion'
              return (
                <li key={m.id}>
                  <button className="fila" onClick={() => hoja.abrirEditar(m)}>
                    <IconoCategoria color={c?.color}>
                      {c?.icono ?? <Icono nombre={m.tipo === 'traspaso' ? 'traspaso' : 'etiqueta'} />}
                    </IconoCategoria>
                    <span className="fila-texto">
                      <span>{m.nota || c?.nombre || 'Traspaso'}</span>
                      <span className="secundario pequeno">
                        {m.fecha.slice(8)}/{m.fecha.slice(5, 7)}
                        {m.inversion ? ' · Inversión' : ''}
                      </span>
                    </span>
                    <span className={positivo ? 'cifra positivo' : 'cifra'}>
                      {m.tipo === 'gasto' ? '−' : positivo ? '+' : ''}
                      {fmt(m.importe)}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}
