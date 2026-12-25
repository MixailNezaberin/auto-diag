import { describe, expect, it } from 'vitest'
import { decodeCursor, encodeCursor, itemKey, partitionKey } from './keys'

describe('ключи записей', () => {
  it('различаются, даже если в области и названии коллекции есть разделители', () => {
    expect(partitionKey('a#COLLECTION#b', 'c')).not.toBe(partitionKey('a', 'b#COLLECTION#c'))
  })
  it('восстанавливает ключ из курсора и отклоняет некорректный курсор', () => {
    expect(decodeCursor(encodeCursor(itemKey('a/b')))).toBe(itemKey('a/b'))
    expect(() => decodeCursor('invalid')).toThrow('Некорректный курсор пагинации')
  })
  it('отклоняет пустые и слишком длинные ключи', () => {
    expect(() => partitionKey('', 'x')).toThrow()
    expect(() => itemKey('x'.repeat(257))).toThrow()
  })
})
