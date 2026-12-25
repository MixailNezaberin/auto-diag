import '@tanstack/react-start/server-only'
import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb'
import { serverEnv } from '../env'

let cached: DynamoDBDocumentClient | undefined

export function dbClient() {
  if (cached) return cached
  const env = serverEnv()
  const client = new DynamoDBClient({
    region: env.AWS_REGION,
    endpoint: env.DYNAMODB_ENDPOINT,
  })
  cached = DynamoDBDocumentClient.from(client, { marshallOptions: { removeUndefinedValues: true } })
  return cached
}
