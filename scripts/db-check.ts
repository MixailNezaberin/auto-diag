import { DescribeTableCommand } from '@aws-sdk/client-dynamodb'
import { dbClient } from '../src/server/db/client'
import { serverEnv } from '../src/server/env'

const env = serverEnv()
const response = await dbClient().send(new DescribeTableCommand({ TableName: env.DYNAMODB_TABLE }))
console.log(
  JSON.stringify(
    {
      table: env.DYNAMODB_TABLE,
      status: response.Table?.TableStatus,
      endpoint: env.DYNAMODB_ENDPOINT ?? 'AWS',
    },
    null,
    2,
  ),
)
dbClient().destroy()
