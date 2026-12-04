import { describe, expect, it } from 'vitest'
import type { Movimiento } from '../data/types'
import {
  anadirEtiqueta,
  detalleEtiqueta,
  normalizarEtiqueta,
  periodoDeEtiqueta,
  resumenEtiquetas,
  sugerirEtiquetas,
} from './etiquetas'

let contador = 0
function mov(parcial: Partial<Movimiento>): Movimiento {
  contador += 1
  return {
    id: `m${contador}`,
    tipo: 'gasto',
    importe: 1000,
    fecha: '2026-09-10',
    cuentaId: 'c1',
    cuentaDestinoId: null,
    categoriaId: 'ocio',
    nota: '',
    descripcion: '',
    fijoId: null,
    fijoMes: null,
    mesImputado: null,
    grupoId: null,
    hora: null,
    traspasoId: null,
    inversion: false,
    etiquetas: [],
    ...parcial,
  }
}

describe('normalizarEtiqueta', () => {
  it('quita la almohadilla, mayúsculas, tildes y espacios de más', () => {
    expect(normalizarEtiqueta(' #Viaje   a Roma ')).toBe('viaje a roma')
  })
  it('vacía si no hay texto', () => {
    expect(normalizarEtiqueta(' # ')).toBe('')
  })
})

describe('anadirEtiqueta', () => {
  it('añade normalizada y sin repetir', () => {
    expect(anadirEtiqueta(['roma'], 'Navidad')).toEqual(['roma', 'navidad'])
    expect(anadirEtiqueta(['roma'], '#ROMA')).toEqual(['roma'])
    expect(anadirEtiqueta(['roma'], '  ')).toEqual(['roma'])
  })
})

const MOVS = [
  mov({ etiquetas: ['roma'], importe: 30000, categoriaId: 'transporte', fecha: '2026-05-01' }),
  mov({ etiquetas: ['roma'], importe: 12000, categoriaId: 'ocio', fecha: '2026-05-03' }),
  mov({ etiquetas: ['roma'], tipo: 'devolucion', importe: 2000, categoriaId: 'ocio', fecha: '2026-05-10' }),
  mov({ etiquetas: ['roma', 'regalos'], importe: 5000, categoriaId: 'compras', fecha: '2026-05-04' }),
  mov({ etiquetas: ['navidad'], importe: 8000, categoriaId: 'compras', fecha: '2026-12-20' }),
  mov({ etiquetas: ['navidad'], tipo: 'ingreso', importe: 10000, categoriaId: 'extra', fecha: '2026-12-22' }),
  mov({ etiquetas: ['navidad'], inversion: true, importe: 50000, fecha: '2026-12-23' }),
  mov({ importe: 999 }),
]

describe('resumenEtiquetas', () => {
  it('suma el gasto neto (sin inversiones) y los ingresos, de la más reciente a la más antigua', () => {
    expect(resumenEtiquetas(MOVS)).toEqual([
      { etiqueta: 'navidad', gasto: 8000, ingresos: 10000, movimientos: 3, desde: '2026-12-20', hasta: '2026-12-23' },
      { etiqueta: 'roma', gasto: 45000, ingresos: 0, movimientos: 4, desde: '2026-05-01', hasta: '2026-05-10' },
      { etiqueta: 'regalos', gasto: 5000, ingresos: 0, movimientos: 1, desde: '2026-05-04', hasta: '2026-05-04' },
    ])
  })
})

describe('detalleEtiqueta', () => {
  it('total y gasto por categoría, con los movimientos del más reciente al más antiguo', () => {
    const d = detalleEtiqueta(MOVS, 'roma')
    expect(d.gasto).toBe(45000)
    expect(d.porCategoria).toEqual([
      { categoriaId: 'transporte', importe: 30000 },
      { categoriaId: 'ocio', importe: 10000 },
      { categoriaId: 'compras', importe: 5000 },
    ])
    expect(d.movimientos.map((m) => m.fecha)).toEqual(['2026-05-10', '2026-05-04', '2026-05-03', '2026-05-01'])
  })
})

describe('sugerirEtiquetas', () => {
  it('las más usadas que contienen lo escrito, sin las puestas', () => {
    expect(sugerirEtiquetas('', MOVS, [])).toEqual(['roma', 'navidad', 'regalos'])
    expect(sugerirEtiquetas('r', MOVS, ['roma'])).toEqual(['regalos'])
    expect(sugerirEtiquetas('ma', MOVS, [])).toEqual(['roma'])
  })
})

describe('periodoDeEtiqueta', () => {
  it('un día, varios días, varios meses y varios años', () => {
    expect(periodoDeEtiqueta('2026-05-06', '2026-05-06')).toBe('6 de mayo de 2026')
    expect(periodoDeEtiqueta('2026-05-06', '2026-05-08')).toBe('del 6 al 8 de mayo de 2026')
    expect(periodoDeEtiqueta('2026-05-30', '2026-06-02')).toBe('del 30 de mayo al 2 de junio de 2026')
    expect(periodoDeEtiqueta('2025-12-20', '2026-01-06')).toBe('de diciembre de 2025 a enero de 2026')
  })
})
