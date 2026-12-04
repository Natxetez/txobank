import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useFmt } from '../components/Discreto'
import { Icono } from '../components/Icono'
import { Volver } from '../components/Volver'
import { useTodosMovimientos } from '../data/consultas'
import { periodoDeEtiqueta, resumenEtiquetas } from '../lib/etiquetas'

/** Etiquetas usadas, de la más reciente a la más antigua, con lo que suman. */
export default function Etiquetas() {
  const fmt = useFmt()
  const todos = useTodosMovimientos()
  const etiquetas = useMemo(() => resumenEtiquetas(todos.data ?? []), [todos.data])

  return (
    <section className="pantalla ancho">
      <Volver />
      <h1>Etiquetas</h1>
      {todos.isPending ? (
        <p className="secundario">Cargando…</p>
      ) : etiquetas.length === 0 ? (
        <p className="vacio">
          Con una etiqueta ("viaje a roma", "reforma") sumas gastos de varias categorías y ves cuánto costó algo de verdad.
          Ponla al apuntar un movimiento, en Más opciones.
        </p>
      ) : (
        <ul className="lista">
          {etiquetas.map((e) => (
            <li key={e.etiqueta}>
              <Link to={`/etiquetas/${encodeURIComponent(e.etiqueta)}`} className="fila">
                <span className="fila-texto">
                  <span>#{e.etiqueta}</span>
                  <span className="secundario pequeno">
                    {e.movimientos} {e.movimientos === 1 ? 'movimiento' : 'movimientos'} · {periodoDeEtiqueta(e.desde, e.hasta)}
                  </span>
                </span>
                <span className="cifra">{fmt(e.gasto)}</span>
                <Icono nombre="derecha" className="chevron" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
