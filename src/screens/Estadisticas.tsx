import { useMemo } from 'react'
import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useFmt } from '../components/Discreto'
import { Icono } from '../components/Icono'
import {
  opcHistorialDeTodas,
  opcOtrosSaldosDeTodas,
  opcSaldosDeTodas,
  useTodosMovimientos,
} from '../data/consultas'
import { useCategorias } from '../data/hooks'
import { useRecomendaciones, useRevisionPendiente } from '../data/recomendaciones'
import { totalesPatrimonio } from '../lib/economias'
import { resumenEtiquetas } from '../lib/etiquetas'
import { calendarioGasto, gastoPorCategoria, resumenPeriodo } from '../lib/estadisticas'
import { hoyISO, mesActual, nombreMes } from '../lib/meses'

function Fila({ to, titulo, detalle, valor, aviso }: { to: string; titulo: string; detalle: ReactNode; valor?: ReactNode; aviso?: boolean }) {
  return (
    <Link to={to} className="fila">
      <span className="fila-texto">
        <span>{titulo}</span>
        <span className="secundario pequeno">{detalle}</span>
      </span>
      {valor}
      {aviso && <span className="punto" style={{ background: 'var(--principal)' }} aria-label="Nuevo" />}
      <Icono nombre="derecha" className="chevron" />
    </Link>
  )
}

/**
 * Estadísticas (SPEC.md, sección 10): un índice. Arriba, lo que es para ti (resumen del mes, recomendaciones,
 * patrimonio); debajo, cada gráfico o lista en su propia página, con una línea de lo que se va a ver.
 */
export default function Estadisticas() {
  const fmt = useFmt()
  const todos = useTodosMovimientos()
  const categorias = useCategorias().data ?? []
  const reco = useRecomendaciones()
  const revisionPendiente = useRevisionPendiente()
  const saldos = useQuery(opcSaldosDeTodas()).data
  const otros = useQuery(opcOtrosSaldosDeTodas()).data
  const historial = useQuery(opcHistorialDeTodas()).data
  const patrimonio = saldos && otros && historial ? totalesPatrimonio(saldos, otros, historial).total : null

  const hoy = hoyISO()
  const mesHoy = mesActual()
  const datos = useMemo(() => {
    const movs = todos.data ?? []
    const resumen = resumenPeriodo(movs, [mesHoy], hoy)
    const [mayor] = gastoPorCategoria(movs, [mesHoy], [])
    return {
      resumen,
      mayor,
      calendario: calendarioGasto(movs, mesHoy, hoy),
      etiquetas: resumenEtiquetas(movs).length,
    }
  }, [todos.data, mesHoy, hoy])
  const mayor = datos.mayor ? categorias.find((c) => c.id === datos.mayor.categoriaId) : undefined

  if (todos.isPending) return <p className="secundario">Cargando…</p>
  if (todos.error) {
    return (
      <p className="error" role="alert">
        {todos.error.message}
      </p>
    )
  }

  return (
    <section className="pantalla ancho estadisticas">
      <h1>Estadísticas</h1>

      <nav className="lista" aria-label="Para ti">
        {revisionPendiente && (
          <Fila
            to={`/revision/${revisionPendiente.slice(0, 7)}`}
            titulo={`Tu resumen de ${nombreMes(revisionPendiente)}`}
            detalle="Cómo fue el mes, qué ajustar y qué revisar"
            aviso
          />
        )}
        <Fila
          to="/recomendaciones"
          titulo="Recomendaciones"
          detalle={
            reco.pendientes.length > 0
              ? `${reco.pendientes.length} ${reco.pendientes.length === 1 ? 'nueva' : 'nuevas'}`
              : 'Nada nuevo'
          }
          aviso={reco.pendientes.length > 0}
        />
        <Fila
          to="/patrimonio"
          titulo="Patrimonio"
          detalle="Todo lo que tienes y cómo evoluciona"
          valor={patrimonio !== null ? <span className="cifra">{fmt(patrimonio)}</span> : undefined}
        />
      </nav>

      {(todos.data ?? []).length === 0 ? (
        <p className="vacio">Aún no hay datos. Cuando apuntes tus primeros movimientos, aquí verás cómo evolucionan tus gastos.</p>
      ) : (
        <div className="bloque">
          <h2>Tus números</h2>
          <nav className="lista" aria-label="Tus números">
            <Fila
              to="/estadisticas/resumen"
              titulo="Resumen"
              detalle={`En ${nombreMes(mesHoy)}: entran ${fmt(datos.resumen.ingresos)} · gastas ${fmt(datos.resumen.gastoNeto)}`}
            />
            <Fila
              to="/estadisticas/categorias"
              titulo="Por categoría"
              detalle={
                mayor && datos.mayor
                  ? `Lo que más: ${mayor.icono ? `${mayor.icono} ` : ''}${mayor.nombre} ${fmt(datos.mayor.importe)}`
                  : 'En qué se va el dinero'
              }
            />
            <Fila to="/estadisticas/ritmo" titulo="Ritmo del mes" detalle="Cómo vas frente a otros meses y cómo acabarás" />
            <Fila
              to="/estadisticas/calendario"
              titulo="Calendario"
              detalle={`${datos.calendario.diasSinGasto} ${datos.calendario.diasSinGasto === 1 ? 'día' : 'días'} sin gasto variable`}
            />
            <Fila to="/estadisticas/mes-a-mes" titulo="Mes a mes" detalle="Ingresos, gasto y ahorro de cada mes" />
            <Fila
              to="/etiquetas"
              titulo="Etiquetas"
              detalle={
                datos.etiquetas > 0
                  ? `${datos.etiquetas} ${datos.etiquetas === 1 ? 'etiqueta' : 'etiquetas'}`
                  : 'Suma gastos de varias categorías (un viaje, una reforma…)'
              }
            />
            <Fila to="/estadisticas/revisiones" titulo="Resúmenes de cada mes" detalle="Repasa los meses anteriores" />
          </nav>
        </div>
      )}
    </section>
  )
}
