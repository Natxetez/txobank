import { SelectorMes } from '../components/SelectorMes'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BotonDiscreto, useFmt } from '../components/Discreto'
import { Icono, IconoCategoria } from '../components/Icono'
import { ProximosCargos } from '../components/ProximosCargos'
import { useControlMes, useTodosMovimientos } from '../data/consultas'
import { useCategorias } from '../data/hooks'
import type { Movimiento } from '../data/types'
import { progresoPresupuestos } from '../lib/control'
import type { Control } from '../lib/control'
import { resumenFijos } from '../lib/fijos'
import { hoyISO, mesActual, mesDeFecha, nombreMes } from '../lib/meses'
import { mediaMensual } from '../lib/presupuestos'
import { useHojaMovimiento } from '../components/ContextoMovimiento'
import { SelectorEconomia } from '../components/SelectorEconomia'
import { IngresosGastos } from '../components/IngresosGastos'

const TEXTO_ESTADO = { bien: 'Vas bien', ajustado: 'Vas ajustado', pasado: 'Te pasas' } as const

/** "Te quedan": solo cuando el mes tiene presupuesto total (sin él, Inicio muestra ingresos frente a gastos). */
function Protagonista({ control }: { control: Control }) {
  const fmt = useFmt()
  const { limite, disponible, disponibleSinPendientes, estado, disponiblePorDia, diasQueQuedan, resumen, fijosGastoPendiente } =
    control

  if (!limite || disponible === null || disponibleSinPendientes === null || estado === null) return null

  // La cifra grande no cuenta los fijos pendientes (no cuentan hasta que se cobran); el estado y el
  // "al día" sí, para no llevarse sorpresas.
  const pasado = disponibleSinPendientes < 0
  const fraccionFijo = limite.valor > 0 ? Math.min(1, resumen.gastoFijo / limite.valor) : 0
  const fraccionVariable = limite.valor > 0 ? Math.min(1 - fraccionFijo, Math.max(0, resumen.gastoVariable) / limite.valor) : 0

  return (
    <div className={`protagonista ${estado}`}>
      <p className="estado-texto">{TEXTO_ESTADO[estado]}</p>
      <p className="etiqueta-grande">{pasado ? 'Te has pasado' : 'Te quedan'}</p>
      <p className="cifra-enorme">{fmt(Math.abs(disponibleSinPendientes))}</p>
      {disponible >= 0 && disponiblePorDia !== null && diasQueQuedan > 0 && (
        <p className="por-dia">
          {fmt(Math.round(disponiblePorDia))} al día durante {diasQueQuedan} {diasQueQuedan === 1 ? 'día' : 'días'}
        </p>
      )}
      {fijosGastoPendiente > 0 && (
        <p className="tras-pendientes">
          {disponible >= 0
            ? `Tras los cargos pendientes: ${fmt(disponible)}`
            : `Con los cargos pendientes te pasarás ${fmt(-disponible)}`}
        </p>
      )}
      <div className="barra-gasto" role="img" aria-label={`Gastado ${fmt(resumen.gastoNeto)} de ${fmt(limite.valor)}`}>
        <span className="tramo fijo" style={{ width: `${fraccionFijo * 100}%` }} />
        <span className="tramo variable" style={{ width: `${fraccionVariable * 100}%` }} />
      </div>
      <div className="leyenda-barra">
        <span>
          <i className="punto fijo" /> Fijo {fmt(resumen.gastoFijo)}
        </span>
        <span>
          <i className="punto variable" /> Variable {fmt(resumen.gastoVariable)}
        </span>
        <span>Límite {fmt(limite.valor)}</span>
      </div>
    </div>
  )
}

/**
 * Inicio (SPEC.md, sección 8): la cifra del mes, ingresos frente a gastos, próximos cargos, presupuestos y
 * últimos movimientos. Lo demás (fijos completos, patrimonio, recomendaciones, revisión) tiene su pantalla.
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
  const mediaTres = useMemo(() => (todos.data ? (mediaMensual(todos.data, mes)?.total ?? null) : null), [todos.data, mes])

  const ultimos: Movimiento[] = useMemo(
    () => (todos.data ?? []).filter((m) => m.fecha <= hoy).slice(0, 5),
    [todos.data, hoy],
  )
  const hayMovimientosEnElMes = (datos?.movimientos ?? []).some((m) => mesDeFecha(m.fecha) === mes)

  const progreso = datos ? progresoPresupuestos(datos.control, datos.presupuestos, categorias) : []
  const resumenF = resumenFijos(datos?.control.fijosMes ?? [])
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
          {datos.control.limite ? (
            <>
              <Protagonista control={datos.control} />
              <IngresosGastos control={datos.control} />
            </>
          ) : (
            <IngresosGastos control={datos.control} sinPresupuesto mediaTres={mediaTres} />
          )}

          {!hayMovimientosEnElMes && (
            <p className="vacio">
              Aún no hay gastos en {nombreMes(mes)}.{' '}
              <button className="enlace-boton" onClick={() => hoja.abrirNuevo()}>
                Añade el primero con +
              </button>
            </p>
          )}

          {esMesActual && <ProximosCargos />}

          {progreso.length > 0 && (
            <div className="bloque">
              <div className="bloque-cab">
                <h2>Presupuestos</h2>
                <Link to="/presupuestos" className="enlace">
                  Ajustar
                </Link>
              </div>
              <Link to="/presupuestos" className="barras-cat">
                {progreso.map((p) => (
                  <div key={p.categoria.id} className={`barra-cat ${p.nivel}`}>
                    <div className="barra-cat-cab">
                      <span>
                        {p.categoria.icono ? `${p.categoria.icono} ` : ''}
                        {p.categoria.nombre}
                      </span>
                      <span className="cifra secundario">
                        {fmt(p.gastado)} de {fmt(p.presupuesto)}
                      </span>
                    </div>
                    <div className="barra-fondo">
                      <span style={{ width: `${Math.min(100, Math.max(0, p.fraccion * 100))}%` }} />
                    </div>
                  </div>
                ))}
              </Link>
            </div>
          )}

          <nav className="lista" aria-label="Más del mes">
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
            {progreso.length === 0 && (
              <Link to="/presupuestos" className="fila">
                <span className="fila-texto">
                  <span>Presupuestos</span>
                  <span className="secundario pequeno">Sin presupuestos por categoría este mes</span>
                </span>
                <Icono nombre="derecha" className="chevron" />
              </Link>
            )}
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
