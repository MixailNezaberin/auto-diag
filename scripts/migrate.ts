import {
  CreateTableCommand,
  DescribeTableCommand,
  DynamoDBClient,
  type KeySchemaElement,
  type TableDescription,
  waitUntilTableExists,
} from '@aws-sdk/client-dynamodb'
import { setTimeout } from 'node:timers/promises'
import { TABLE_SCHEMAS, type TableSchema } from '../src/server/db/schema'
import { serverEnv } from '../src/server/env'

async function describeTable(client: DynamoDBClient, TableName: string) {
  for (let attempt = 1; ; attempt++) {
    try {
      const { Table } = await client.send(new DescribeTableCommand({ TableName }))
      return Table
    } catch (error) {
      if (error instanceof Error && error.name === 'ResourceNotFoundException') return undefined
      if (attempt === 60)
        throw new Error(
          `Не удалось дождаться ответа DynamoDB для таблицы ${TableName}. Проверьте адрес сервиса и учётные данные.`,
          { cause: error },
        )
      await setTimeout(1_000)
    }
  }
}

function keysMatch(expected: KeySchemaElement[] = [], actual: KeySchemaElement[] = []) {
  return (
    expected.length === actual.length &&
    expected.every((key) =>
      actual.some(
        (value) => value.AttributeName === key.AttributeName && value.KeyType === key.KeyType,
      ),
    )
  )
}

function assertCompatible(schema: TableSchema, table: TableDescription) {
  if (!keysMatch(schema.KeySchema, table.KeySchema)) {
    throw new Error(`У таблицы ${schema.TableName} в DynamoDB несовместимые первичные ключи.`)
  }
  for (const index of schema.GlobalSecondaryIndexes ?? []) {
    const actual = table.GlobalSecondaryIndexes?.find((item) => item.IndexName === index.IndexName)
    const columns = index.Projection?.NonKeyAttributes ?? []
    const actualColumns = actual?.Projection?.NonKeyAttributes ?? []
    if (
      !actual ||
      !keysMatch(index.KeySchema, actual.KeySchema) ||
      index.Projection?.ProjectionType !== actual.Projection?.ProjectionType ||
      columns.length !== actualColumns.length ||
      !columns.every((column) => actualColumns.includes(column))
    ) {
      throw new Error(
        `В таблице ${schema.TableName} индекс ${index.IndexName} отсутствует или несовместим со схемой.`,
      )
    }
    if (actual.IndexStatus && actual.IndexStatus !== 'ACTIVE') {
      throw new Error(
        `Индекс ${schema.TableName}/${index.IndexName} в DynamoDB находится в состоянии ${actual.IndexStatus}.`,
      )
    }
  }
  for (const attribute of schema.AttributeDefinitions) {
    if (
      !table.AttributeDefinitions?.some(
        (actual) =>
          actual.AttributeName === attribute.AttributeName &&
          actual.AttributeType === attribute.AttributeType,
      )
    ) {
      throw new Error(
        `В таблице ${schema.TableName} ключевой атрибут ${attribute.AttributeName} должен иметь тип ${attribute.AttributeType}.`,
      )
    }
  }
}

async function ensureRegisteredTable(client: DynamoDBClient, schema: TableSchema) {
  const { TableName } = schema
  let table = await describeTable(client, TableName)
  if (!table) {
    try {
      await client.send(new CreateTableCommand({ ...schema, BillingMode: 'PAY_PER_REQUEST' }))
    } catch (error) {
      if (!(error instanceof Error && error.name === 'ResourceInUseException')) throw error
    }
  }
  if (table?.TableStatus !== 'ACTIVE') {
    await waitUntilTableExists({ client, maxWaitTime: 60, minDelay: 1, maxDelay: 2 }, { TableName })
    const result = await client.send(new DescribeTableCommand({ TableName }))
    table = result.Table
  }
  if (table?.TableStatus !== 'ACTIVE')
    throw new Error(`Таблица ${TableName} в DynamoDB не перешла в состояние ACTIVE.`)
  assertCompatible(schema, table)
  console.log(`Таблица ${TableName} в DynamoDB готова.`)
}

export async function ensureTable() {
  const env = serverEnv()
  const client = new DynamoDBClient({
    region: env.AWS_REGION,
    endpoint: env.DYNAMODB_ENDPOINT,
    maxAttempts: 1,
  })
  try {
    for (const schema of Object.values(TABLE_SCHEMAS)) {
      await ensureRegisteredTable(client, schema)
    }
  } finally {
    client.destroy()
  }
}

if (import.meta.url === `file://${process.argv[1]}`) await ensureTable()
