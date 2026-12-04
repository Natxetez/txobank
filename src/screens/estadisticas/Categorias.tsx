import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCategorias } from '../../data/hooks'
import { gastoPorCategoria, ingresosPorCategoria } from '../../lib/estadisticas'
import { Barras, Filtros, PaginaEstadistica, useFiltros } from './comun'

/** En qué se va el dinero (o de dónde viene): una barra por categoría. Tocar un gasto abre su detalle. */
export default function Categorias() {
  const nav = useNavigate()
  const filtros = useFiltros()
  const { movs, meses, anteriores, etiquetaPrevio, todos } = filtros
  const [vista, setVista] = useState<'gastos' | 'ingresos'>('gastos')
  const categorias = useCategorias().data ?? []
  const cat = (id: string) => categorias.find((c) => c.id === id)
  const gastos = useMemo(() => gastoPorCategoria(movs, meses, anteriores), [movs, meses, anteriores])
  const ingresos = useMemo(() => ingresosPorCategoria(movs, meses), [movs, meses])
  const nombre = (id: string) => `${cat(id)?.icono ?? ''} ${cat(id)?.nombre ?? 'Sin categoría'}`

  return (
    <PaginaEstadistica titulo="Por categoría" cargando={todos.isPending} error={todos.error}>
      <Filtros filtros={filtros} />
      <div className="segmentado" role="tablist" aria-label="Gastos o ingresos">
        {(['gastos', 'ingresos'] as const).map((v) => (
          <button key={v} role="tab" aria-selected={vista === v} className={vista === v ? 'activa' : ''} onClick={() => setVista(v)}>
            {v === 'gastos' ? 'Gastos' : 'Ingresos'}
          </button>
        ))}
      </div>
      {vista === 'gastos' ? (
        gastos.length === 0 ? (
          <p className="secundario">Sin gastos en este periodo.</p>
        ) : (
          <Barras
            filas={gastos.map((f) => ({
              id: f.categoriaId,
              etiqueta: nombre(f.categoriaId),
              valor: f.importe,
              color: cat(f.categoriaId)?.color ?? 'var(--principal)',
              detalle: (
                <>
                  {Math.round(f.fraccion * 100)} % del total
                  {f.variacion !== null &&
                    ` · ${f.variacion > 0 ? '↑' : '↓'} ${Math.round(Math.abs(f.variacion) * 100)} % ${etiquetaPrevio}`}
                </>
              ),
            }))}
            onTocar={(id) => nav(`/estadisticas/categoria/${id}`)}
          />
        )
      ) : ingresos.length === 0 ? (
        <p className="secundario">Sin ingresos en este periodo.</p>
      ) : (
        <Barras
          filas={ingresos.map((f) => ({
            id: f.categoriaId,
            etiqueta: nombre(f.categoriaId),
            valor: f.importe,
            color: cat(f.categoriaId)?.color ?? 'var(--principal)',
          }))}
        />
      )}
    </PaginaEstadistica>
  )
}
