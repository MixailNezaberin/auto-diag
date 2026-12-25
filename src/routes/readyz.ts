import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/readyz')({
  server: {
    handlers: {
      GET: async () => {
        try {
          const { DescribeTableCommand } = await import('@aws-sdk/client-dynamodb')
          const { dbClient } = await import('@/server/db/client')
          const { serverEnv } = await import('@/server/env')
          const table = serverEnv().DYNAMODB_TABLE
          const result = await dbClient().send(new DescribeTableCommand({ TableName: table }), {
            abortSignal: AbortSignal.timeout(2_000),
          })
          const ready = result.Table?.TableStatus === 'ACTIVE'
          return Response.json(
            { status: ready ? 'ready' : 'starting', database: result.Table?.TableStatus },
            { status: ready ? 200 : 503 },
          )
        } catch {
          return Response.json({ status: 'unavailable', database: 'unavailable' }, { status: 503 })
        }
      },
    },
  },
})
