import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { useHojaMovimiento } from '../components/ContextoMovimiento'
import { useFmt } from '../components/Discreto'
import { Icono, IconoCategoria } from '../components/Icono'
import { Volver } from '../components/Volver'
import { useTodosMovimientos } from '../data/consultas'
import { useCategorias } from '../data/hooks'
import { detalleEtiqueta, periodoDeEtiqueta } from '../lib/etiquetas'

/** Lo que suma una etiqueta: el total, por categoría y sus movimientos. */
export default function EtiquetaDetalle() {
  const { etiqueta = '' } = useParams()
  const fmt = useFmt()
  const hoja = useHojaMovimiento()
  const todos = useTodosMovimientos()
  const categorias = useCategorias().data ?? []
  const cat = (id: string | null) => categorias.find((c) => c.id === id)
  const d = useMemo(() => detalleEtiqueta(todos.data ?? [], etiqueta), [todos.data, etiqueta])
  const movs = d.movimientos
  const max = Math.max(1, ...d.porCategoria.map((f) => f.importe))

  return (
    <section className="pantalla ancho">
      <Volver />
      <h1>#{etiqueta}</h1>
      {todos.isPending ? (
        <p className="secundario">Cargando…</p>
      ) : movs.length === 0 ? (
        <p className="secundario">Ningún movimiento lleva esta etiqueta.</p>
      ) : (
        <>
          <div className="patrimonio-total">
            <p className="etiqueta-grande">Has gastado</p>
            <p className="cifra-enorme">{fmt(d.gasto)}</p>
            <p className="secundario">
              {periodoDeEtiqueta(movs[movs.length - 1].fecha, movs[0].fecha)}
              {d.ingresos > 0 ? ` · ingresos ${fmt(d.ingresos)}` : ''}
            </p>
          </div>

          {d.porCategoria.length > 1 && (
            <div className="bloque">
              <h2>Por categoría</h2>
              <ul className="barras-h">
                {d.porCategoria.map((f) => {
                  const c = cat(f.categoriaId)
                  return (
                    <li key={f.categoriaId}>
                      <div className="barra-h">
                        <span className="barra-h-cab">
                          <span>
                            {c?.icono ? `${c.icono} ` : ''}
                            {c?.nombre ?? 'Sin categoría'}
                          </span>
                          <span className="cifra">{fmt(f.importe)}</span>
                        </span>
                        <span className="barra-fondo">
                          <span style={{ width: `${(Math.max(0, f.importe) / max) * 100}%`, background: c?.color ?? 'var(--principal)' }} />
                        </span>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          <div className="bloque">
            <h2>Movimientos</h2>
            <ul className="lista">
              {movs.map((m) => {
                const c = cat(m.categoriaId)
                const positivo = m.tipo === 'ingreso' || m.tipo === 'devolucion'
                return (
                  <li key={m.id}>
                    <button className="fila" onClick={() => hoja.abrirEditar(m)}>
                      <IconoCategoria color={c?.color}>{c?.icono ?? <Icono nombre="etiqueta" />}</IconoCategoria>
                      <span className="fila-texto">
                        <span>{m.nota || c?.nombre || 'Movimiento'}</span>
                        <span className="secundario pequeno">
                          {m.fecha.slice(8)}/{m.fecha.slice(5, 7)}/{m.fecha.slice(0, 4)}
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
          </div>
        </>
      )}
    </section>
  )
}
