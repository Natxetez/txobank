import { dataSource } from '../data'
import { crearCopia, nombreArchivoCopia } from '../lib/copia'
import { hoyISO } from '../lib/meses'
import { guardarUltimaCopia } from '../screens/ajustes/ultimaCopia'
import { VERSION } from '../version'
import { entregarArchivo } from './exportarCsv'

/**
 * Descarga la copia de seguridad completa (todas las economías) y apunta en el dispositivo cuándo se hizo.
 * Devuelve false si la persona cancela el menú de compartir.
 */
export async function descargarCopia(): Promise<boolean> {
  const creada = new Date().toISOString()
  const datos = crearCopia(await dataSource.copia.exportar(), VERSION, creada)
  const archivo = new File([JSON.stringify(datos)], nombreArchivoCopia(hoyISO()), { type: 'application/json' })
  const entregada = await entregarArchivo(archivo)
  if (entregada) guardarUltimaCopia(creada)
  return entregada
}
