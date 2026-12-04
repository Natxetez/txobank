import { useState } from 'react'
import type { FormEvent } from 'react'
import { Cabecera } from '../../components/Cabecera'
import { Hoja } from '../../components/Hoja'
import { Icono, IconoCategoria } from '../../components/Icono'
import { useAccionesReglas, useReglas } from '../../data/consultas'
import { mensajeError, useCategorias } from '../../data/hooks'
import type { Regla, TipoCategoria } from '../../data/types'
import { MAX_TEXTO_REGLA, ordenarReglas, textoDeRegla } from '../../lib/reglas'

type Edicion = { modo: 'nueva' } | { modo: 'editar'; regla: Regla } | null

/**
 * Reglas de categoría: "si el concepto contiene «mercadona», la categoría es Comida". La app las aprende
 * al guardar movimientos; aquí se ven, se cambian y se borran.
 */
export function AjustesReglas() {
  const reglas = useReglas()
  const categorias = useCategorias().data ?? []
  const [tipo, setTipo] = useState<TipoCategoria>('gasto')
  const [edicion, setEdicion] = useState<Edicion>(null)
  const delTipo = ordenarReglas((reglas.data ?? []).filter((r) => r.tipo === tipo))
  const cat = (id: string) => categorias.find((c) => c.id === id)

  return (
    <section className="pantalla ancho">
      <Cabecera titulo="Reglas de categoría" />
      <p className="secundario">
        Si el concepto de un movimiento contiene el texto de una regla, la categoría se pone sola. Las reglas se aprenden
        al guardar movimientos con concepto.
      </p>
      <div className="pestanas" role="tablist">
        {(['gasto', 'ingreso'] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tipo === t} className={tipo === t ? 'activa' : ''} onClick={() => setTipo(t)}>
            {t === 'gasto' ? 'Gasto' : 'Ingreso'}
          </button>
        ))}
      </div>

      {reglas.isPending ? (
        <p className="secundario">Cargando…</p>
      ) : reglas.error ? (
        <p className="error" role="alert">
          {mensajeError(reglas.error)}
        </p>
      ) : delTipo.length === 0 ? (
        <p className="vacio">Aún no hay reglas. Se crean solas al apuntar movimientos con concepto, o añade una.</p>
      ) : (
        <ul className="lista">
          {delTipo.map((r) => {
            const c = cat(r.categoriaId)
            return (
              <li key={r.id}>
                <button className="fila" onClick={() => setEdicion({ modo: 'editar', regla: r })}>
                  <IconoCategoria color={c?.color}>{c?.icono || <Icono nombre="etiqueta" />}</IconoCategoria>
                  <span className="fila-texto">
                    <span>«{r.texto}»</span>
                    <span className="secundario pequeno">{c?.nombre ?? 'Sin categoría'}</span>
                  </span>
                  <Icono nombre="derecha" className="chevron" />
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <button type="button" className="secundario-btn" onClick={() => setEdicion({ modo: 'nueva' })} disabled={!!reglas.error}>
        Añadir regla
      </button>

      {edicion && (
        <HojaRegla
          tipo={tipo}
          regla={edicion.modo === 'editar' ? edicion.regla : null}
          existentes={reglas.data ?? []}
          onCerrar={() => setEdicion(null)}
        />
      )}
    </section>
  )
}

function HojaRegla({
  tipo,
  regla,
  existentes,
  onCerrar,
}: {
  tipo: TipoCategoria
  regla: Regla | null
  existentes: Regla[]
  onCerrar: () => void
}) {
  const acciones = useAccionesReglas()
  const categorias = (useCategorias().data ?? []).filter(
    (c) => c.tipo === tipo && (!c.archivada || c.id === regla?.categoriaId),
  )
  const [texto, setTexto] = useState(regla?.texto ?? '')
  const [categoriaId, setCategoriaId] = useState(regla?.categoriaId ?? '')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function guardar(e: FormEvent) {
    e.preventDefault()
    const limpio = textoDeRegla(texto)
    if (!limpio) return setError('Escribe el texto que debe contener el concepto.')
    if (!categoriaId) return setError('Elige una categoría.')
    if (existentes.some((r) => r.tipo === tipo && r.texto === limpio && r.id !== regla?.id)) {
      return setError(`Ya hay una regla para «${limpio}».`)
    }
    setEnviando(true)
    try {
      if (regla) await acciones.actualizar(regla.id, { texto: limpio, categoriaId })
      else await acciones.crear({ tipo, texto: limpio, categoriaId })
      onCerrar()
    } catch (err) {
      setError(mensajeError(err))
      setEnviando(false)
    }
  }

  async function borrar() {
    if (!regla) return
    setEnviando(true)
    try {
      await acciones.borrar(regla.id)
      onCerrar()
    } catch (err) {
      setError(mensajeError(err))
      setEnviando(false)
    }
  }

  return (
    <Hoja titulo={regla ? 'Editar regla' : 'Nueva regla'} onCerrar={onCerrar}>
      <form className="formulario" onSubmit={guardar}>
        <label className="campo">
          Si el concepto contiene
          <input
            autoFocus={!regla}
            value={texto}
            maxLength={MAX_TEXTO_REGLA}
            placeholder="mercadona"
            autoComplete="off"
            onChange={(e) => setTexto(e.target.value)}
          />
        </label>
        <label className="campo">
          La categoría es
          <select value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
            <option value="" disabled>
              Elige…
            </option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.icono ? `${c.icono} ` : ''}
                {c.nombre}
              </option>
            ))}
          </select>
        </label>
        <p className="secundario pequeno">
          No importan mayúsculas ni tildes. Si varias reglas encajan, gana la más larga.
        </p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="primario" disabled={enviando}>
          {enviando ? 'Guardando…' : 'Guardar regla'}
        </button>
        {regla && (
          <button type="button" className="secundario-btn borrar" disabled={enviando} onClick={() => void borrar()}>
            Eliminar regla
          </button>
        )}
      </form>
    </Hoja>
  )
}
