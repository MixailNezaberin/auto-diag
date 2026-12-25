import '@tanstack/react-start/server-only'
import { z } from 'zod'

const schema = z.object({
  AWS_REGION: z.string().min(1),
  DYNAMODB_TABLE: z.string().min(3).default('app-records'),
  DYNAMODB_ENDPOINT: z.url().optional(),
})

export function serverEnv() {
  return schema.parse({
    AWS_REGION:
      process.env.DOCUMENT_API_REGION ||
      process.env.AWS_REGION ||
      (process.env.DOCUMENT_API_ENDPOINT ? 'ru-central1' : 'us-east-1'),
    DYNAMODB_TABLE: process.env.DYNAMODB_TABLE,
    DYNAMODB_ENDPOINT:
      process.env.DOCUMENT_API_ENDPOINT || process.env.DYNAMODB_ENDPOINT || undefined,
  })
}
