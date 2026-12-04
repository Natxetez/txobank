import { Icono, IconoCategoria } from '../../components/Icono'
import type { NombreIcono } from '../../components/Icono'
import { Link } from 'react-router-dom'
import { dataSource } from '../../data'
import { useSesion } from '../../data/SesionContext'
import { useEconomia } from '../../data/EconomiaContext'
import { VERSION } from '../../version'
import { leerTema } from '../../tema'
import { TEMAS } from './AjustesApariencia'

interface Enlace {
  a: string
  t: string
  icono: NombreIcono
  color: string
  detalle?: string
}

/** Lo que es de la economía activa. */
const DE_LA_ECONOMIA: Enlace[] = [
  { a: '/presupuestos', t: 'Presupuestos', icono: 'presupuesto', color: '#12B886' },
  { a: '/ajustes/ahorro', t: 'Objetivo de ahorro', icono: 'hucha', color: '#F59F00' },
  { a: '/ajustes/fijos', t: 'Fijos', icono: 'repetir', color: '#4C6EF5' },
  { a: '/ajustes/cuentas', t: 'Cuentas', icono: 'cartera', color: '#15AABF' },
  { a: '/ajustes/categorias', t: 'Categorías', icono: 'etiqueta', color: '#E64980' },
  { a: '/ajustes/reglas', t: 'Reglas de categoría', icono: 'check', color: '#0F9F74', detalle: 'Qué categoría poner según el concepto' },
  { a: '/ajustes/grupos', t: 'Grupos de gastos', icono: 'movimientos', color: '#F76707' },
  { a: '/ajustes/otros-saldos', t: 'Otros saldos', icono: 'hucha', color: '#7950F2' },
]

function FilaEnlace({ e, valor }: { e: Enlace; valor?: string }) {
  return (
    <Link to={e.a} className="fila">
      <IconoCategoria color={e.color}>
        <Icono nombre={e.icono} />
      </IconoCategoria>
      <span className="fila-texto">
        <span>{e.t}</span>
        {e.detalle && <span className="secundario pequeno">{e.detalle}</span>}
      </span>
      {valor && <span className="secundario fila-valor">{valor}</span>}
      <Icono nombre="derecha" className="chevron" />
    </Link>
  )
}

/**
 * Ajustes (SPEC.md, sección 8): la economía, lo de la economía activa y lo general (apariencia, seguridad,
 * datos, acerca de). Cada cosa en su pantalla.
 */
export function Ajustes() {
  const sesion = useSesion()
  const { activa, economias } = useEconomia()
  const tema = TEMAS.find((t) => t.valor === leerTema())?.texto

  return (
    <section className="pantalla ancho">
      <h1>Ajustes</h1>
      <nav className="lista" aria-label="Economía">
        <Link to="/ajustes/economias" className="fila">
          <IconoCategoria color={activa.color}>
            <Icono nombre="capas" />
          </IconoCategoria>
          <span className="fila-texto">
            <span>Economías</span>
            <span className="secundario pequeno">
              {economias.length > 1 ? `Estás en ${activa.nombre} · ${economias.length} economías` : `Estás en ${activa.nombre}`}
            </span>
          </span>
          <Icono nombre="derecha" className="chevron" />
        </Link>
      </nav>

      <p className="secundario pequeno ajustes-de">De {activa.nombre}</p>
      <nav className="lista" aria-label={`Ajustes de ${activa.nombre}`}>
        {DE_LA_ECONOMIA.map((e) => (
          <FilaEnlace key={e.a} e={e} />
        ))}
      </nav>

      <p className="secundario pequeno ajustes-de">General</p>
      <nav className="lista" aria-label="General">
        <FilaEnlace e={{ a: '/ajustes/apariencia', t: 'Apariencia', icono: 'ojo', color: '#5E6E66' }} valor={tema} />
        <FilaEnlace e={{ a: '/ajustes/seguridad', t: 'Seguridad', icono: 'candado', color: '#495057' }} />
        <FilaEnlace
          e={{
            a: '/ajustes/datos',
            t: 'Datos',
            icono: 'exportar',
            color: '#15AABF',
            detalle: 'Copia de seguridad, exportar, empezar de cero',
          }}
        />
        <FilaEnlace e={{ a: '/ajustes/acerca-de', t: 'Acerca de', icono: 'resumen', color: '#5E6E66' }} valor={`v${VERSION}`} />
      </nav>

      <ul className="lista">
        <li>
          <button className="fila" onClick={() => dataSource.sesion.cerrar()}>
            <IconoCategoria color="#E03131">
              <Icono nombre="salir" />
            </IconoCategoria>
            <span className="fila-texto">
              <span>Cerrar sesión</span>
              <span className="secundario pequeno">{sesion?.email}</span>
            </span>
          </button>
        </li>
      </ul>
    </section>
  )
}
