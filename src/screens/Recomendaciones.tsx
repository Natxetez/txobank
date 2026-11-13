import { Link } from 'react-router-dom'
import { TarjetaRecomendacion } from '../components/TarjetaRecomendacion'
import { useRecomendaciones } from '../data/recomendaciones'

export function Recomendaciones() {
  const { cargando, todas, faltanDatos, descartar } = useRecomendaciones()
  const pendientes = todas.filter((t) => !t.vista)
  const vistas = todas.filter((t) => t.vista)
  return (
    <section className="pantalla ancho">
      <h1>Recomendaciones</h1>
      {cargando ? (
        <p className="secundario">Calculando…</p>
      ) : (
        <>
          {todas.length === 0 && (
            <p className="vacio">
              {faltanDatos
                ? 'Cuando tengas 2 meses de movimientos, aquí aparecerán más recomendaciones sobre tus gastos.'
                : 'Ahora mismo no hay nada que recomendarte. ¡Buen trabajo!'}
            </p>
          )}
          {pendientes.map(({ recomendacion: r }) => (
            <TarjetaRecomendacion key={r.id} recomendacion={r} onDescartar={() => descartar(r.id)} />
          ))}
          {vistas.length > 0 && (
            <>
              <h2 className="subtitulo">Ya vistas</h2>
              <p className="secundario pequeno">Las cerraste en Inicio: ya no salen allí.</p>
              {vistas.map(({ recomendacion: r }) => (
                <TarjetaRecomendacion key={r.id} recomendacion={r} vista />
              ))}
            </>
          )}
          {todas.length > 0 && faltanDatos && (
            <p className="secundario pequeno">Cuando tengas 2 meses de movimientos, aquí aparecerán más recomendaciones sobre tus gastos.</p>
          )}
        </>
      )}
      <Link to="/estadisticas" className="enlace">
        Ir a Estadísticas
      </Link>
    </section>
  )
}
