import { useSearchParams } from 'react-router-dom'
import type { Mes } from '../../data/types'
import { mesActual } from '../../lib/meses'

/** Mes de la dirección (`?mes=2026-10-01`); si falta o no vale, el actual. */
export function useMesDeRuta(): Mes {
  const [params] = useSearchParams()
  const mes = params.get('mes')
  return mes && /^\d{4}-\d{2}-01$/.test(mes) ? mes : mesActual()
}
