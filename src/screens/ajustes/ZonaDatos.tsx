import { useState } from 'react'
import type { FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useAviso } from '../../components/Avisos'
import { descargarCopia } from '../../components/descargarCopia'
import { useFmt } from '../../components/Discreto'
import { Hoja } from '../../components/Hoja'
import { Icono } from '../../components/Icono'
import { dataSource } from '../../data'
import { useEconomia } from '../../data/EconomiaContext'
import {
  opcCuentasDeTodas,
  opcHistorialDeTodas,
  opcOtrosSaldosDeTodas,
  opcSaldosDeTodas,
} from '../../data/consultas'
import { mensajeError } from '../../data/hooks'
import { aTextoEditable, parseImporte } from '../../lib/dinero'
import { mesActual, nombreMes, sumarMeses } from '../../lib/meses'
import { ultimaActualizacion } from '../../lib/patrimonio'

const PALABRA = 'BORRAR'

/** Ajustes › Datos: empezar de cero (manteniendo la configuración) o borrar todo. Valen para todas las economías. */
export function ZonaDatos() {
  const [hoja, setHoja] = useState<'empezar' | 'borrar' | null>(null)
  return (
    <>
      <p className="secundario pequeno ajustes-de">Borrar datos</p>
      <nav className="lista" aria-label="Borrar datos">
        <button type="button" className="fila" onClick={() => setHoja('empezar')}>
          <span className="fila-texto">
            <span>Empezar de cero</span>
            <span className="secundario pequeno">Borra los movimientos y mantiene cuentas, categorías y fijos</span>
          </span>
          <Icono nombre="derecha" className="chevron" />
        </button>
        <button type="button" className="fila" onClick={() => setHoja('borrar')}>
          <span className="fila-texto">
            <span className="texto-peligro">Borrar todo</span>
            <span className="secundario pequeno">Todas tus economías con todos sus datos</span>
          </span>
          <Icono nombre="derecha" className="chevron" />
        </button>
      </nav>
      {hoja === 'empezar' && <HojaEmpezarDeCero onCerrar={() => setHoja(null)} />}
      {hoja === 'borrar' && <HojaBorrarTodo onCerrar={() => setHoja(null)} />}
    </>
  )
}

/** Recomienda descargar la copia antes de borrar nada, con el botón a mano. */
function CopiaAntes() {
  const [estado, setEstado] = useState<'nada' | 'descargando' | 'hecha' | 'error'>('nada')
  async function descargar() {
    setEstado('descargando')
    try {
      setEstado((await descargarCopia()) ? 'hecha' : 'nada')
    } catch {
      setEstado('error')
    }
  }
  return (
    <div className="copia-antes">
      <p className="secundario">Antes, descarga una copia de seguridad: si te arrepientes, podrás restaurarla.</p>
      {estado === 'hecha' ? (
        <p className="ok">Copia descargada.</p>
      ) : (
        <button type="button" className="secundario-btn" disabled={estado === 'descargando'} onClick={() => void descargar()}>
          {estado === 'descargando' ? 'Preparando…' : 'Descargar copia'}
        </button>
      )}
      {estado === 'error' && <p className="error">No se ha podido preparar la copia. Inténtalo de nuevo.</p>}
    </div>
  )
}

function Confirmacion({ valor, onChange }: { valor: string; onChange: (v: string) => void }) {
  return (
    <label className="campo">
      Escribe {PALABRA} para confirmar
      <input
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        placeholder={PALABRA}
      />
    </label>
  )
}

/** Borra la actividad de todas las economías y deja cada cuenta y cada otro saldo con el saldo que se elija. */
function HojaEmpezarDeCero({ onCerrar }: { onCerrar: () => void }) {
  const fmt = useFmt()
  const qc = useQueryClient()
  const navigate = useNavigate()
  const aviso = useAviso()
  const { economias } = useEconomia()
  const cuentas = useQuery(opcCuentasDeTodas()).data
  const saldos = useQuery(opcSaldosDeTodas()).data
  const otros = useQuery(opcOtrosSaldosDeTodas()).data
  const historial = useQuery(opcHistorialDeTodas()).data

  const mes = mesActual()
  const [inicio, setInicio] = useState(mes)
  // Importes editados a mano; lo demás arranca con el saldo de hoy.
  const [editados, setEditados] = useState<Record<string, string>>({})
  const [texto, setTexto] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  if (!cuentas || !saldos || !otros || !historial) {
    return (
      <Hoja titulo="Empezar de cero" onCerrar={onCerrar}>
        <p className="secundario">Cargando…</p>
      </Hoja>
    )
  }

  const activas = cuentas.filter((c) => !c.archivada)
  const otrosActivos = otros.filter((o) => !o.archivado)
  const saldoCuenta = (id: string) => saldos.find((s) => s.cuentaId === id)?.saldo ?? 0
  const saldoOtro = (id: string) => ultimaActualizacion(historial, id)?.saldo ?? 0
  const valor = (id: string, actual: number) => editados[id] ?? aTextoEditable(actual)
  const confirmado = texto.trim().toUpperCase() === PALABRA

  async function empezar(e: FormEvent) {
    e.preventDefault()
    if (!confirmado || enviando || !cuentas || !otros) return
    setError(null)
    const leer = (id: string, actual: number) => parseImporte(valor(id, actual), { permitirNegativo: true })
    const nuevasCuentas = cuentas.map((c) => ({
      id: c.id,
      // Las archivadas se quedan a 0.
      saldoInicial: c.archivada ? 0 : leer(c.id, saldoCuenta(c.id)),
    }))
    const nuevosOtros = otrosActivos.map((o) => ({ id: o.id, economiaId: o.economiaId, saldo: leer(o.id, saldoOtro(o.id)) }))
    if ([...nuevasCuentas.map((c) => c.saldoInicial), ...nuevosOtros.map((o) => o.saldo)].some((v) => v === null)) {
      return setError('Revisa los saldos: alguno no es un importe válido.')
    }
    setEnviando(true)
    try {
      await dataSource.mantenimiento.empezarDeCero({
        mes: inicio,
        cuentas: nuevasCuentas.map((c) => ({ id: c.id, saldoInicial: c.saldoInicial! })),
        otrosSaldos: nuevosOtros.map((o) => ({ ...o, saldo: o.saldo! })),
      })
      await qc.invalidateQueries()
      onCerrar()
      navigate('/')
      aviso.mostrar('Listo: empiezas de cero')
    } catch (err) {
      setError(mensajeError(err))
      setEnviando(false)
    }
  }

  const campo = (id: string, nombre: string, actual: number) => (
    <label key={id} className="campo fila-saldo">
      <span>{nombre}</span>
      <input
        inputMode="decimal"
        aria-label={`Saldo inicial de ${nombre}`}
        value={valor(id, actual)}
        onChange={(e) => setEditados({ ...editados, [id]: e.target.value })}
      />
    </label>
  )

  return (
    <Hoja titulo="Empezar de cero" onCerrar={onCerrar}>
      <form className="formulario" onSubmit={empezar}>
        <p>
          Se borran, en todas tus economías, los <strong>movimientos</strong>, los pagos de fijos y el historial de los
          otros saldos. Se mantienen las economías, cuentas, categorías, fijos, presupuestos, grupos y ajustes.
        </p>
        <CopiaAntes />
        <label className="campo">
          Empiezas en
          <select value={inicio} onChange={(e) => setInicio(e.target.value)}>
            <option value={mes}>{nombreMes(mes)}</option>
            <option value={sumarMeses(mes, 1)}>{nombreMes(sumarMeses(mes, 1))}</option>
          </select>
        </label>
        <p className="ayuda">Los fijos empezarán a contar desde ese mes.</p>
        {economias.map((eco) => {
          const suyas = activas.filter((c) => c.economiaId === eco.id)
          const suyos = otrosActivos.filter((o) => o.economiaId === eco.id)
          if (suyas.length === 0 && suyos.length === 0) return null
          return (
            <fieldset key={eco.id} className="saldos-iniciales">
              <legend>
                Saldos con los que empiezas{economias.length > 1 ? ` · ${eco.nombre}` : ''}
              </legend>
              {suyas.map((c) => campo(c.id, c.nombre, saldoCuenta(c.id)))}
              {suyos.map((o) => campo(o.id, o.nombre, saldoOtro(o.id)))}
            </fieldset>
          )
        })}
        <p className="ayuda">Vienen con el saldo de hoy ({fmt(saldos.reduce((t, s) => t + s.saldo, 0))} en cuentas); cámbialos si hace falta.</p>
        <Confirmacion valor={texto} onChange={setTexto} />
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="peligro" disabled={!confirmado || enviando}>
          {enviando ? 'Borrando…' : 'Empezar de cero'}
        </button>
      </form>
    </Hoja>
  )
}

/** Borra todas las economías propias con todos sus datos; la app vuelve a empezar por la primera economía. */
function HojaBorrarTodo({ onCerrar }: { onCerrar: () => void }) {
  const qc = useQueryClient()
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const confirmado = texto.trim().toUpperCase() === PALABRA

  async function borrar(e: FormEvent) {
    e.preventDefault()
    if (!confirmado || enviando) return
    setError(null)
    setEnviando(true)
    try {
      await dataSource.mantenimiento.borrarTodo()
      qc.clear()
      window.location.reload()
    } catch (err) {
      setError(mensajeError(err))
      setEnviando(false)
    }
  }

  return (
    <Hoja titulo="Borrar todo" onCerrar={() => !enviando && onCerrar()}>
      <form className="formulario" onSubmit={borrar}>
        <p className="aviso-suma">
          Se borran todas tus economías con todos sus datos: cuentas, movimientos, fijos, presupuestos, grupos, otros
          saldos, categorías y ajustes. Tu usuario se mantiene. No se puede deshacer.
        </p>
        <CopiaAntes />
        <Confirmacion valor={texto} onChange={setTexto} />
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="peligro" disabled={!confirmado || enviando}>
          {enviando ? 'Borrando…' : 'Borrar todo'}
        </button>
      </form>
    </Hoja>
  )
}
