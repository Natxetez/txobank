import { Link } from 'react-router-dom'
import { useFmt } from '../../components/Discreto'
import { Volver } from '../../components/Volver'
import { useControlMes } from '../../data/consultas'
import { useCategorias } from '../../data/hooks'
import { progresoPresupuestos } from '../../lib/control'
import { etiquetaMes } from '../../lib/meses'
import { useMesDeRuta } from './useMesDeRuta'

/** Cómo van los presupuestos por categoría de un mes (desde Inicio). Para cambiarlos, Presupuestos. */
export function PresupuestosMes() {
  const fmt = useFmt()
  const mes = useMesDeRuta()
  const { datos, cargando } = useControlMes(mes)
  const categorias = useCategorias().data ?? []
  const progreso = datos ? progresoPresupuestos(datos.control, datos.presupuestos, categorias) : []

  return (
    <section className="pantalla ancho">
      <Volver />
      <h1>Presupuestos</h1>
      <p className="secundario bajo-titulo">{etiquetaMes(mes)}</p>
      {cargando && <p className="secundario">Cargando…</p>}
      {datos && progreso.length === 0 && <p className="secundario">No hay presupuestos por categoría este mes.</p>}
      {progreso.length > 0 && (
        <div className="barras-cat">
          {progreso.map((p) => (
            <Link key={p.categoria.id} to={`/estadisticas/categoria/${p.categoria.id}`} className={`barra-cat ${p.nivel}`}>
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
              <span className="secundario pequeno">
                {p.gastado <= p.presupuesto
                  ? `Quedan ${fmt(p.presupuesto - p.gastado)}`
                  : `Te pasas ${fmt(p.gastado - p.presupuesto)}`}
              </span>
            </Link>
          ))}
        </div>
      )}
      <Link to="/presupuestos" className="secundario-btn enlace-boton-bloque">
        Cambiar presupuestos
      </Link>
    </section>
  )
}
