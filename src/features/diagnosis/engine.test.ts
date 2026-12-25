import { describe, expect, it } from 'vitest'
import { checkDescription, diagnose, QUESTIONS, validateCarInput, type CarInput } from './engine'

const car: CarInput = {
  make: 'Lada',
  model: 'Vesta',
  year: '2018',
  engine: 'petrol',
  description: '',
}

describe('checkDescription', () => {
  it('detects empty and meaningless text', () => {
    expect(checkDescription('   ')).toBe('empty')
    expect(checkDescription('ъ')).toBe('unrecognized')
    expect(checkDescription('asdfgh qwerty')).toBe('unrecognized')
  })

  it('accepts text with known symptoms, ignoring case and ё', () => {
    expect(checkDescription('Сильный СТУК при торможении')).toBe('ok')
    expect(checkDescription('Двигатель перегрёлся')).toBe('ok')
  })
})

describe('validateCarInput', () => {
  it('returns no errors for a valid input', () => {
    expect(validateCarInput({ ...car, description: 'стук при торможении' })).toEqual({})
  })

  it('reports missing fields and meaningless description', () => {
    const errors = validateCarInput({
      make: '',
      model: ' ',
      year: '1800',
      engine: 'x',
      description: 'qq',
    })
    expect(Object.keys(errors).sort()).toEqual(['description', 'engine', 'make', 'model', 'year'])
  })
})

describe('diagnose', () => {
  it('returns at most three items with percentages and severity', () => {
    const items = diagnose(
      { description: 'стук и перегрев, пропуски, рывки, визг', engine: 'petrol' },
      { when: 'cold', light: 'steady', more: 'temp' },
    )
    expect(items.length).toBeGreaterThan(0)
    expect(items.length).toBeLessThanOrEqual(3)
    expect(items[0].id).toBe('coolant')
    expect(items[0].severity).toBe('no_drive')
    expect(items[0].costRange).toContain('₽')
    for (const item of items) {
      expect(item.probability).toBeGreaterThan(0)
      expect(item.probability).toBeLessThanOrEqual(100)
    }
  })

  it('excludes faults not applicable to the engine type', () => {
    const items = diagnose({ description: 'троит и стук', engine: 'electric' }, {})
    expect(items.find((item) => item.id === 'spark')).toBeUndefined()
    expect(items.find((item) => item.id === 'timing')).toBeUndefined()
  })

  it('uses answers to shift the ranking', () => {
    const description = 'стук при торможении и гул'
    const braking = diagnose({ description, engine: 'petrol' }, { when: 'braking' })
    const driving = diagnose({ description, engine: 'petrol' }, { when: 'driving' })
    expect(braking[0].id).toBe('brake-pads')
    expect(driving[0].id).toBe('bearing')
  })
})

describe('QUESTIONS', () => {
  it('has 2–3 questions with options', () => {
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(2)
    expect(QUESTIONS.length).toBeLessThanOrEqual(3)
    for (const question of QUESTIONS) expect(question.options.length).toBeGreaterThan(1)
  })
})
