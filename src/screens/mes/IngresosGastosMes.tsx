import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useFmt } from '../../components/Discreto'
import { IngresosGastos } from '../../components/IngresosGastos'
import { Volver } from '../../components/Volver'
import { useControlMes, useTodosMovimientos } from '../../data/consultas'
import { etiquetaMes } from '../../lib/meses'
import { mediaMensual } from '../../lib/presupuestos'
import { useMesDeRuta } from './useMesDeRuta'

/** Ingresos y gastos de un mes (se abre desde la cifra de Inicio): las barras y, con presupuesto, el límite. */
export function IngresosGastosMes() {
  const fmt = useFmt()
  const mes = useMesDeRuta()
  const { datos, cargando, error } = useControlMes(mes)
  const todos = useTodosMovimientos()
  const mediaTres = useMemo(() => (todos.data ? (mediaMensual(todos.data, mes)?.total ?? null) : null), [todos.data, mes])
  const c = datos?.control

  return (
    <section className="pantalla ancho">
      <Volver />
      <h1>Ingresos y gastos</h1>
      <p className="secundario bajo-titulo">{etiquetaMes(mes)}</p>
      {cargando && <p className="secundario">Cargando…</p>}
      {error && (
        <p className="error" role="alert">
          {error.message}
        </p>
      )}
      {c && (
        <>
          <IngresosGastos control={c} sinPresupuesto={!c.limite} mediaTres={mediaTres} />
          {c.limite && c.disponibleSinPendientes !== null && c.disponible !== null && (
            <div className="bloque">
              <h2>Tu límite</h2>
              <ul className="lista">
                <li className="fila">
                  <span className="fila-texto">Límite del mes</span>
                  <span className="cifra">{fmt(c.limite.valor)}</span>
                </li>
                <li className="fila">
                  <span className="fila-texto">
                    <span>Gastado</span>
                    <span className="secundario pequeno">
                      Fijo {fmt(c.resumen.gastoFijo)} · variable {fmt(c.resumen.gastoVariable)}
                    </span>
                  </span>
                  <span className="cifra">{fmt(c.resumen.gastoNeto)}</span>
                </li>
                <li className="fila">
                  <span className="fila-texto">Te quedan</span>
                  <span className={c.disponibleSinPendientes < 0 ? 'cifra negativo-saldo' : 'cifra'}>
                    {fmt(c.disponibleSinPendientes)}
                  </span>
                </li>
                {c.fijosGastoPendiente > 0 && (
                  <>
                    <li className="fila">
                      <span className="fila-texto">Cargos pendientes</span>
                      <span className="cifra">{fmt(c.fijosGastoPendiente)}</span>
                    </li>
                    <li className="fila">
                      <span className="fila-texto">Tras los cargos pendientes</span>
                      <span className={c.disponible < 0 ? 'cifra negativo-saldo' : 'cifra'}>{fmt(c.disponible)}</span>
                    </li>
                  </>
                )}
              </ul>
              <Link to="/presupuestos" className="enlace-texto pequeno">
                Cambiar el presupuesto
              </Link>
            </div>
          )}
        </>
      )}
    </section>
  )
}
