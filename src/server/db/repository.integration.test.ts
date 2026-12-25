import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { z } from 'zod'
import { ensureTable } from '../../../scripts/migrate'
import { dbClient } from './client'
import { ConflictError, createRepository } from './repository'

const scope = `integration-${randomUUID()}`
const otherScope = `${scope}-other`
const repository = createRepository({
  collection: 'integration-records',
  schema: z.object({ value: z.string().min(1) }),
})
const created: { scope: string; id: string; version: number }[] = []

beforeAll(async () => {
  if (!process.env.DYNAMODB_ENDPOINT && !process.env.DOCUMENT_API_ENDPOINT)
    throw new Error(
      'Для интеграционных тестов задайте на хосте адрес локальной DynamoDB в DYNAMODB_ENDPOINT или DOCUMENT_API_ENDPOINT.',
    )
  await ensureTable()
})
afterAll(async () => {
  for (const item of created) {
    const current = await repository.get(item.scope, item.id)
    if (current) await repository.remove(item.scope, item.id, current.version)
  }
  dbClient().destroy()
})

describe('репозиторий DynamoDB', () => {
  it('разделяет области, выдаёт записи по страницам, проверяет данные и отклоняет запись с устаревшей версией', async () => {
    const first = await repository.create(scope, { value: 'первая' }, { id: 'a' })
    created.push({ scope, ...first })
    const second = await repository.create(scope, { value: 'вторая' }, { id: 'b' })
    created.push({ scope, ...second })
    const other = await repository.create(otherScope, { value: 'закрытая' }, { id: 'a' })
    created.push({ scope: otherScope, ...other })
    expect((await repository.get(scope, 'a'))?.data.value).toBe('первая')
    expect((await repository.get(otherScope, 'a'))?.data.value).toBe('закрытая')
    const page = await repository.list(scope, { limit: 1 })
    expect(page.items.map((item) => item.id)).toEqual(['a'])
    expect(page.cursor).toBeDefined()
    expect(
      (await repository.list(scope, { limit: 1, cursor: page.cursor })).items.map(
        (item) => item.id,
      ),
    ).toEqual(['b'])
    await expect(
      repository.create(scope, { value: 'дубликат' }, { id: 'a' }),
    ).rejects.toBeInstanceOf(ConflictError)
    await expect(repository.create(scope, { value: '' })).rejects.toThrow()
    const updated = await repository.update(scope, 'a', { value: 'изменённая' }, first.version)
    expect(updated.version).toBe(2)
    await expect(
      repository.update(scope, 'a', { value: 'устаревшая' }, first.version),
    ).rejects.toBeInstanceOf(ConflictError)
    await expect(repository.remove(scope, 'a', first.version)).rejects.toBeInstanceOf(ConflictError)
    await repository.remove(scope, 'a', updated.version)
    expect(await repository.get(scope, 'a')).toBeNull()
  })
})
