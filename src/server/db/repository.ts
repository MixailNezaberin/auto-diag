import '@tanstack/react-start/server-only'
import { randomUUID } from 'node:crypto'
import {
  DeleteCommand,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
  type DynamoDBDocumentClient,
} from '@aws-sdk/lib-dynamodb'
import { z } from 'zod'
import { dbClient } from './client'
import { decodeCursor, encodeCursor, itemKey, partitionKey } from './keys'
import { TABLE_SCHEMAS } from './schema'

export interface Stored<T> {
  id: string
  data: T
  version: number
  createdAt: string
  updatedAt: string
}

export class ConflictError extends Error {
  constructor() {
    super('Запись уже существует или была изменена. Обновите данные и повторите попытку.')
    this.name = 'ConflictError'
  }
}

const metadata = z.object({
  id: z.string(),
  version: z.number().int().positive(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

/** Серверный репозиторий разделяет записи по областям. Схема задаётся один раз для всех операций с объектами коллекции. */
export function createRepository<T>({
  collection,
  schema,
  client,
  table = 'records',
}: {
  collection: string
  schema: z.ZodType<T>
  client?: DynamoDBDocumentClient
  table?: keyof typeof TABLE_SCHEMAS
}) {
  partitionKey('validate', collection)
  const connection = () => client ?? dbClient()
  const tableName = () => TABLE_SCHEMAS[table].TableName
  const key = (scope: string, id: string) => ({
    pk: partitionKey(scope, collection),
    sk: itemKey(id),
  })
  const parse = (value: Record<string, unknown>): Stored<T> => ({
    ...metadata.parse(value),
    data: schema.parse(value.data),
  })
  const conflict = (error: unknown): never => {
    if (error instanceof Error && error.name === 'ConditionalCheckFailedException')
      throw new ConflictError()
    throw error
  }

  return {
    async get(scope: string, id: string): Promise<Stored<T> | null> {
      const result = await connection().send(
        new GetCommand({ TableName: tableName(), Key: key(scope, id), ConsistentRead: true }),
      )
      return result.Item ? parse(result.Item) : null
    },
    async list(
      scope: string,
      options: { limit?: number; cursor?: string } = {},
    ): Promise<{ items: Stored<T>[]; cursor?: string }> {
      const limit = z
        .number()
        .int()
        .min(1)
        .max(100)
        .parse(options.limit ?? 50)
      const pk = partitionKey(scope, collection)
      const result = await connection().send(
        new QueryCommand({
          TableName: tableName(),
          KeyConditionExpression: 'pk = :pk AND begins_with(sk, :prefix)',
          ExpressionAttributeValues: { ':pk': pk, ':prefix': 'ITEM#' },
          Limit: limit,
          ConsistentRead: true,
          ...(options.cursor
            ? { ExclusiveStartKey: { pk, sk: decodeCursor(options.cursor) } }
            : {}),
        }),
      )
      return {
        items: (result.Items ?? []).map(parse),
        ...(result.LastEvaluatedKey
          ? { cursor: encodeCursor(String(result.LastEvaluatedKey.sk)) }
          : {}),
      }
    },
    async create(scope: string, value: T, options: { id?: string } = {}): Promise<Stored<T>> {
      const now = new Date().toISOString()
      const record = {
        id: options.id ?? randomUUID(),
        data: schema.parse(value),
        version: 1,
        createdAt: now,
        updatedAt: now,
      }
      try {
        await connection().send(
          new PutCommand({
            TableName: tableName(),
            Item: { ...key(scope, record.id), ...record },
            ConditionExpression: 'attribute_not_exists(pk)',
          }),
        )
      } catch (error) {
        conflict(error)
      }
      return record
    },
    async update(scope: string, id: string, value: T, expectedVersion: number): Promise<Stored<T>> {
      z.number().int().positive().parse(expectedVersion)
      try {
        const result = await connection().send(
          new UpdateCommand({
            TableName: tableName(),
            Key: key(scope, id),
            UpdateExpression: 'SET #data = :data, updatedAt = :now, #version = :next',
            ConditionExpression: 'attribute_exists(pk) AND #version = :expected',
            ExpressionAttributeNames: { '#data': 'data', '#version': 'version' },
            ExpressionAttributeValues: {
              ':data': schema.parse(value),
              ':now': new Date().toISOString(),
              ':next': expectedVersion + 1,
              ':expected': expectedVersion,
            },
            ReturnValues: 'ALL_NEW',
          }),
        )
        return parse(result.Attributes!)
      } catch (error) {
        return conflict(error)
      }
    },
    async remove(scope: string, id: string, expectedVersion: number): Promise<void> {
      z.number().int().positive().parse(expectedVersion)
      try {
        await connection().send(
          new DeleteCommand({
            TableName: tableName(),
            Key: key(scope, id),
            ConditionExpression: '#version = :expected',
            ExpressionAttributeNames: { '#version': 'version' },
            ExpressionAttributeValues: { ':expected': expectedVersion },
          }),
        )
      } catch (error) {
        conflict(error)
      }
    },
  }
}
