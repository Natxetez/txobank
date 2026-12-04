import { describe, expect, it } from 'vitest'
import type { Regla } from '../data/types'
import { aprenderRegla, ordenarReglas, reglaQueAplica, textoDeRegla } from './reglas'

const regla = (id: string, texto: string, categoriaId: string, tipo: Regla['tipo'] = 'gasto'): Regla => ({ id, texto, categoriaId, tipo })

const REGLAS = [
  regla('r1', 'mercadona', 'comida'),
  regla('r2', 'mercadona online', 'casa'),
  regla('r3', 'nomina', 'sueldo', 'ingreso'),
]

describe('textoDeRegla', () => {
  it('quita mayúsculas, tildes y espacios de más', () => {
    expect(textoDeRegla('  Café   Bar  ')).toBe('cafe bar')
  })
  it('se corta en 80 caracteres', () => {
    expect(textoDeRegla('a'.repeat(100))).toHaveLength(80)
  })
})

describe('reglaQueAplica', () => {
  it('aplica la regla cuyo texto contiene el concepto', () => {
    expect(reglaQueAplica('MERCADONA Bilbao', REGLAS, 'gasto')?.id).toBe('r1')
  })
  it('con varias, gana la más larga', () => {
    expect(reglaQueAplica('Mercadona online', REGLAS, 'gasto')?.id).toBe('r2')
  })
  it('solo las de su tipo', () => {
    expect(reglaQueAplica('Nómina', REGLAS, 'gasto')).toBeNull()
    expect(reglaQueAplica('Nómina octubre', REGLAS, 'ingreso')?.id).toBe('r3')
  })
  it('sin concepto, ninguna', () => {
    expect(reglaQueAplica('   ', REGLAS, 'gasto')).toBeNull()
  })
})

describe('aprenderRegla', () => {
  it('no hace nada si ya se aplica una regla con esa categoría', () => {
    expect(aprenderRegla('Mercadona Bilbao', 'comida', 'gasto', REGLAS)).toEqual({ accion: 'nada' })
  })
  it('crea una regla con el concepto si no se aplica ninguna', () => {
    expect(aprenderRegla('Café Bar', 'ocio', 'gasto', REGLAS)).toEqual({
      accion: 'crear',
      regla: { tipo: 'gasto', texto: 'cafe bar', categoriaId: 'ocio' },
    })
  })
  it('crea una más concreta si la que se aplica tiene otra categoría', () => {
    expect(aprenderRegla('Mercadona gasolinera', 'transporte', 'gasto', REGLAS)).toEqual({
      accion: 'crear',
      regla: { tipo: 'gasto', texto: 'mercadona gasolinera', categoriaId: 'transporte' },
    })
  })
  it('cambia la regla con ese mismo concepto si se elige otra categoría', () => {
    expect(aprenderRegla('mercadona', 'ocio', 'gasto', REGLAS)).toEqual({ accion: 'cambiar', id: 'r1', categoriaId: 'ocio' })
  })
  it('sin concepto, nada', () => {
    expect(aprenderRegla('', 'ocio', 'gasto', REGLAS)).toEqual({ accion: 'nada' })
  })
})

describe('ordenarReglas', () => {
  it('por texto', () => {
    expect(ordenarReglas(REGLAS).map((r) => r.id)).toEqual(['r1', 'r2', 'r3'])
    expect(ordenarReglas([REGLAS[2], REGLAS[0]]).map((r) => r.id)).toEqual(['r1', 'r3'])
  })
})
