import { execFileSync } from 'node:child_process'

console.log(`Node ${process.version}`)
try {
  console.log(execFileSync('docker', ['compose', 'ps'], { encoding: 'utf8' }))
} catch {
  console.error(
    'Docker недоступен. Запустите Docker или выберите нужный DOCKER_CONTEXT, затем выполните docker compose up --build -d.',
  )
  process.exitCode = 1
}
const port = process.env.APP_PORT || '8080'
try {
  const [live, health] = await Promise.all(
    ['/healthz', '/api/health'].map((path) =>
      fetch(`http://127.0.0.1:${port}${path}`, {
        headers: { Origin: 'https://preview.example' },
        signal: AbortSignal.timeout(15_000),
      }),
    ),
  )
  console.log(
    `App http://localhost:${port} — /healthz → ${live.status}, /api/health → ${health.status}`,
  )
  if (!live.ok || !health.ok) process.exitCode = 1
  const cors = 'access-control-allow-origin'
  if (health.headers.get(cors) !== '*' || live.headers.has(cors)) {
    console.error('В превью CORS для любых доменов должен быть включён только для GET /api/health.')
    process.exitCode = 1
  }
} catch {
  console.error(
    `Приложение недоступно на порту ${port}. Посмотрите логи командой docker compose logs --tail=80 app.`,
  )
  process.exitCode = 1
}
