import { useState } from 'react'
import { Cabecera } from '../../components/Cabecera'
import { guardarTema, leerTema } from '../../tema'
import type { Tema } from '../../tema'

export const TEMAS: { valor: Tema; texto: string }[] = [
  { valor: 'sistema', texto: 'Automático' },
  { valor: 'claro', texto: 'Claro' },
  { valor: 'oscuro', texto: 'Oscuro' },
]

/** Tema de la app en este dispositivo: el del sistema, o claro u oscuro siempre. */
export function AjustesApariencia() {
  const [tema, setTema] = useState<Tema>(leerTema)
  return (
    <section className="pantalla ancho">
      <Cabecera titulo="Apariencia" />
      <div className="segmentado" role="radiogroup" aria-label="Tema">
        {TEMAS.map((t) => (
          <button
            key={t.valor}
            type="button"
            role="radio"
            aria-checked={tema === t.valor}
            className={tema === t.valor ? 'activa' : ''}
            onClick={() => {
              guardarTema(t.valor)
              setTema(t.valor)
            }}
          >
            {t.texto}
          </button>
        ))}
      </div>
      <p className="secundario pequeno">
        {tema === 'sistema' ? 'Sigue el modo claro u oscuro del iPhone.' : 'Se guarda en este dispositivo.'}
      </p>
    </section>
  )
}
