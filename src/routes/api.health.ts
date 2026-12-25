import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/health')({
  server: {
    handlers: {
      GET: async () => {
        let connected = false
        if (process.env.USE_DATABASE !== 'false') {
          try {
            const { DescribeTableCommand } = await import('@aws-sdk/client-dynamodb')
            const { dbClient } = await import('@/server/db/client')
            const { serverEnv } = await import('@/server/env')
            const result = await dbClient().send(
              new DescribeTableCommand({ TableName: serverEnv().DYNAMODB_TABLE }),
              { abortSignal: AbortSignal.timeout(2_000) },
            )
            connected = result.Table?.TableStatus === 'ACTIVE'
          } catch {
            /* Проверка состояния приложения работает и без подключения к базе. */
          }
        }
        return Response.json({
          status: 'ok',
          database: connected ? 'connected' : 'disconnected',
          mode: connected ? 'fullstack' : 'static',
          timestamp: new Date().toISOString(),
        })
      },
    },
  },
})
