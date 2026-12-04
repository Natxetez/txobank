import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Icono } from '../../components/Icono'
import { useTodosMovimientos } from '../../data/consultas'
import { etiquetaMes, mesActual, mesesEntre, sumarMeses } from '../../lib/meses'
import { PaginaEstadistica } from './comun'

/** Los resúmenes de los últimos 12 meses con movimientos. */
export default function Revisiones() {
  const todos = useTodosMovimientos()
  const mesHoy = mesActual()
  const meses = useMemo(() => {
    const con = new Set((todos.data ?? []).map((m) => `${m.fecha.slice(0, 7)}-01`))
    return mesesEntre(sumarMeses(mesHoy, -11), mesHoy).filter((m) => con.has(m)).reverse()
  }, [todos.data, mesHoy])

  return (
    <PaginaEstadistica titulo="Resúmenes de cada mes" cargando={todos.isPending} error={todos.error}>
      {meses.length === 0 ? (
        <p className="secundario">Cuando termine un mes con movimientos, podrás repasarlo aquí.</p>
      ) : (
        <ul className="lista">
          {meses.map((m) => (
            <li key={m}>
              <Link className="fila" to={`/revision/${m.slice(0, 7)}`}>
                <span className="fila-texto">{etiquetaMes(m)}</span>
                <Icono nombre="derecha" className="chevron" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PaginaEstadistica>
  )
}
