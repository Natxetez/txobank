import { lazy, Suspense, useEffect } from 'react'
import { NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { AvisosProvider } from '../components/Avisos'
import { MovimientoProvider, useHojaMovimiento } from '../components/ContextoMovimiento'
import { Icono } from '../components/Icono'
import { useMovimientos } from '../data/hooks'
import { useRecomendaciones, useRevisionPendiente } from '../data/recomendaciones'
import { hoyISO, sumarDias } from '../lib/meses'
import { Ajustes } from './ajustes/Ajustes'
import { AjustesAhorro } from './ajustes/AjustesAhorro'
import { AjustesCategorias } from './ajustes/AjustesCategorias'
import { AjustesCopia } from './ajustes/AjustesCopia'
import { AjustesCuentas } from './ajustes/AjustesCuentas'
import { AjustesApariencia } from './ajustes/AjustesApariencia'
import { AjustesDatos } from './ajustes/AjustesDatos'
import { AjustesReglas } from './ajustes/AjustesReglas'
import { AjustesEconomias } from './ajustes/AjustesEconomias'
import { AcercaDe } from './ajustes/AcercaDe'
import { AjustesFijos } from './ajustes/AjustesFijos'
import { AjustesGrupos } from './ajustes/AjustesGrupos'
import { AjustesOtrosSaldos } from './ajustes/AjustesOtrosSaldos'
import { AjustesSeguridad } from './ajustes/AjustesSeguridad'
import { FijosMes } from './FijosMes'
import { Inicio } from './Inicio'
import { Movimientos } from './Movimientos'
import { Presupuestos } from './Presupuestos'
import { Recomendaciones } from './Recomendaciones'
import { Revision } from './Revision'
import { IngresosGastosMes } from './mes/IngresosGastosMes'
import { PresupuestosMes } from './mes/PresupuestosMes'

// Los gráficos (Recharts) pesan bastante: se cargan solo al entrar en Estadísticas.
const Estadisticas = lazy(() => import('./Estadisticas'))
const CategoriaDetalle = lazy(() => import('./CategoriaDetalle'))
const Patrimonio = lazy(() => import('./Patrimonio'))
const Etiquetas = lazy(() => import('./Etiquetas'))
const EtiquetaDetalle = lazy(() => import('./EtiquetaDetalle'))
const EstResumen = lazy(() => import('./estadisticas/Resumen'))
const EstCategorias = lazy(() => import('./estadisticas/Categorias'))
const EstRitmo = lazy(() => import('./estadisticas/Ritmo'))
const EstCalendario = lazy(() => import('./estadisticas/Calendario'))
const EstMesAMes = lazy(() => import('./estadisticas/MesAMes'))
const EstRevisiones = lazy(() => import('./estadisticas/Revisiones'))

function NoEncontrado() {
  return (
    <section className="pantalla">
      <h1>No encontrado</h1>
      <p className="secundario">Esta pantalla no existe.</p>
    </section>
  )
}

function Estructura() {
  const hoja = useHojaMovimiento()
  const { pathname } = useLocation()
  // Cada pantalla empieza arriba del todo.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  // Se cargan ya los últimos 90 días para que la hoja de nuevo movimiento abra con frecuentes y sugerencias.
  const hoy = hoyISO()
  useMovimientos(sumarDias(hoy, -90), hoy)
  // Un punto en Estadísticas cuando hay recomendaciones nuevas o el resumen del mes pasado está pendiente.
  const reco = useRecomendaciones()
  const revision = useRevisionPendiente()
  const avisoEstadisticas = reco.pendientes.length > 0 || revision !== null

  return (
    <div className="shell">
      <div className="contenido">
        <Suspense fallback={<p className="secundario">Cargando…</p>}>
          <Routes>
            <Route path="/" element={<Inicio />} />
            <Route path="/movimientos" element={<Movimientos />} />
            <Route path="/fijos" element={<FijosMes />} />
            <Route path="/mes/ingresos-gastos" element={<IngresosGastosMes />} />
            <Route path="/mes/presupuestos" element={<PresupuestosMes />} />
            <Route path="/presupuestos" element={<Presupuestos />} />
            <Route path="/recomendaciones" element={<Recomendaciones />} />
            <Route path="/revision/:mes" element={<Revision />} />
            <Route path="/estadisticas" element={<Estadisticas />} />
            <Route path="/estadisticas/categoria/:id" element={<CategoriaDetalle />} />
            <Route path="/estadisticas/resumen" element={<EstResumen />} />
            <Route path="/estadisticas/categorias" element={<EstCategorias />} />
            <Route path="/estadisticas/ritmo" element={<EstRitmo />} />
            <Route path="/estadisticas/calendario" element={<EstCalendario />} />
            <Route path="/estadisticas/mes-a-mes" element={<EstMesAMes />} />
            <Route path="/estadisticas/revisiones" element={<EstRevisiones />} />
            <Route path="/etiquetas" element={<Etiquetas />} />
            <Route path="/etiquetas/:etiqueta" element={<EtiquetaDetalle />} />
            <Route path="/patrimonio" element={<Patrimonio />} />
            <Route path="/ajustes" element={<Ajustes />} />
            <Route path="/ajustes/economias" element={<AjustesEconomias />} />
            <Route path="/ajustes/copia" element={<AjustesCopia />} />
            <Route path="/ajustes/cuentas" element={<AjustesCuentas />} />
            <Route path="/ajustes/categorias" element={<AjustesCategorias />} />
            <Route path="/ajustes/fijos" element={<AjustesFijos />} />
            <Route path="/ajustes/ahorro" element={<AjustesAhorro />} />
            <Route path="/ajustes/grupos" element={<AjustesGrupos />} />
            <Route path="/ajustes/otros-saldos" element={<AjustesOtrosSaldos />} />
            <Route path="/ajustes/acerca-de" element={<AcercaDe />} />
            <Route path="/ajustes/seguridad" element={<AjustesSeguridad />} />
            <Route path="/ajustes/reglas" element={<AjustesReglas />} />
            <Route path="/ajustes/datos" element={<AjustesDatos />} />
            <Route path="/ajustes/apariencia" element={<AjustesApariencia />} />
            <Route path="*" element={<NoEncontrado />} />
          </Routes>
        </Suspense>
      </div>
      <nav className="barra" aria-label="Principal">
        <NavLink to="/" end>
          <Icono nombre="inicio" />
          Inicio
        </NavLink>
        <NavLink to="/movimientos">
          <Icono nombre="movimientos" />
          Movimientos
        </NavLink>
        <button className="mas" aria-label="Nuevo movimiento" onClick={() => hoja.abrirNuevo()}>
          <Icono nombre="mas" />
        </button>
        <NavLink to="/estadisticas" aria-label={avisoEstadisticas ? 'Estadísticas (hay novedades)' : undefined}>
          <Icono nombre="estadisticas" />
          Estadísticas
          {avisoEstadisticas && <span className="punto-aviso" aria-hidden="true" />}
        </NavLink>
        <NavLink to="/ajustes">
          <Icono nombre="ajustes" />
          Ajustes
        </NavLink>
      </nav>
    </div>
  )
}

export function Shell() {
  return (
    <AvisosProvider>
      <MovimientoProvider>
        <Estructura />
      </MovimientoProvider>
    </AvisosProvider>
  )
}
