import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { entregarCsv } from '../../components/exportarCsv'
import { Icono, IconoCategoria } from '../../components/Icono'
import { Cabecera } from '../../components/Cabecera'
import { dataSource } from '../../data'
import { opcFijos } from '../../data/consultas'
import { useEconomia } from '../../data/EconomiaContext'
import { mensajeError } from '../../data/hooks'
import { textoUltimaCopia } from './ultimaCopia'
import { ZonaDatos } from './ZonaDatos'

/** Datos: copia de seguridad, exportar a CSV, empezar de cero y borrar todo. */
export function AjustesDatos() {
  const { activa } = useEconomia()
  const qc = useQueryClient()
  const [exportando, setExportando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function exportar() {
    setError(null)
    setExportando(true)
    try {
      const [movs, cuentas, categorias, fijos, grupos] = await Promise.all([
        dataSource.movimientos.listar('2000-01-01', '2100-12-31'),
        dataSource.cuentas.listar(),
        dataSource.categorias.listar(),
        qc.fetchQuery(opcFijos()),
        dataSource.grupos.listar(),
      ])
      await entregarCsv(movs, cuentas, categorias, fijos, grupos)
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setExportando(false)
    }
  }

  return (
    <section className="pantalla ancho">
      <Cabecera titulo="Datos" />
      <nav className="lista" aria-label="Guardar tus datos">
        <Link to="/ajustes/copia" className="fila">
          <IconoCategoria color="#15AABF">
            <Icono nombre="exportar" />
          </IconoCategoria>
          <span className="fila-texto">
            <span>Copia de seguridad</span>
            <span className="secundario pequeno">{textoUltimaCopia()}</span>
          </span>
          <Icono nombre="derecha" className="chevron" />
        </Link>
        <button className="fila" onClick={() => void exportar()} disabled={exportando}>
          <IconoCategoria color="#7950F2">
            <Icono nombre="exportar" />
          </IconoCategoria>
          <span className="fila-texto">
            <span>{exportando ? 'Preparando…' : 'Exportar a CSV'}</span>
            <span className="secundario pequeno">Los movimientos de {activa.nombre}, para Excel o Numbers</span>
          </span>
        </button>
      </nav>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <ZonaDatos />
    </section>
  )
}
