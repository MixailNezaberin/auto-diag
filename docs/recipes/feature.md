# Основной сценарий на главной странице

## Интерактивная страница по адресу `/`

Поместите в `src/routes/index.tsx` первую рабочую версию пользовательского сценария. В этом примере сервер отдаёт страницу со списком, а форма добавляет запись в локальное состояние.

```tsx
import { useState, type FormEvent } from 'react'
import { createFileRoute } from '@tanstack/react-router'

type Entry = { id: string; data: { title: string } }
export const Route = createFileRoute('/')({ component: Home })

function useRecords() {
  const [items, setItems] = useState<Entry[]>([])
  function add(title: string) {
    const row = { id: crypto.randomUUID(), data: { title } }
    setItems((rows) => [...rows, row])
  }
  return { items, add }
}

function Home() {
  const { items, add } = useRecords()
  const [status, setStatus] = useState<'idle' | 'saving' | 'error'>('idle')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const title = String(new FormData(form).get('title') ?? '').trim()
    if (!title) return setStatus('error')
    setStatus('saving')
    try {
      await add(title)
      form.reset()
      setStatus('idle')
    } catch {
      setStatus('error')
    }
  }
  return (
    <main>
      <h1>Записи</h1>
      <form onSubmit={submit}>
        <label>
          Название <input name="title" required maxLength={160} />
        </label>
        <button disabled={status === 'saving'}>Добавить</button>
        {status === 'error' && (
          <p role="alert">Не удалось добавить запись. Проверьте название и попробуйте ещё раз.</p>
        )}
      </form>
      {items.length === 0 && <p>Записей пока нет.</p>}
      <ul>
        {items.map((row) => (
          <li key={row.id}>{row.data.title}</li>
        ))}
      </ul>
    </main>
  )
}
```

## Общий список с сохранением в БД

Чтобы разные пользователи видели один список, создайте `src/features/records.server.ts`. В этом примере коллекция общая. Для закрытых записей определяйте разрешённую пользователю область доступа на сервере.

```ts
import '@tanstack/react-start/server-only'
import { z } from 'zod'
import { createRepository } from '@/server/db/repository'

export const inputSchema = z.object({ title: z.string().trim().min(1).max(160) })
export const records = createRepository({ collection: 'records', schema: inputSchema })
```

Создайте HTTP-маршрут в `src/routes/api.records.ts`.

```ts
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/records')({
  server: {
    handlers: {
      GET: async () => {
        const { records } = await import('@/features/records.server')
        return Response.json(await records.list('shared'))
      },
      POST: async ({ request }) => {
        if (!request.headers.get('content-type')?.startsWith('application/json')) {
          return Response.json({ error: 'Ожидается application/json' }, { status: 415 })
        }
        const { records, inputSchema } = await import('@/features/records.server')
        const parsed = inputSchema.safeParse(await request.json().catch(() => null))
        if (!parsed.success)
          return Response.json({ error: 'Некорректное название' }, { status: 400 })
        return Response.json(await records.create('shared', parsed.data), { status: 201 })
      },
    },
  },
})
```

В том же `src/routes/index.tsx` добавьте `useRouter` в импорт из `@tanstack/react-router`. После типа `Entry` замените два соседних объявления, `Route` и `useRecords`, на код ниже. Теперь форма будет сохранять запись в DynamoDB и обновлять список.

```tsx
export const Route = createFileRoute('/')({
  component: Home,
  loader: async () => {
    const url = import.meta.env.SSR
      ? `http://127.0.0.1:${process.env.PORT ?? 8080}/api/records`
      : '/api/records'
    const response = await fetch(url)
    if (!response.ok) throw new Error('Не удалось загрузить записи')
    return (await response.json()) as { items: Entry[] }
  },
})

function useRecords() {
  const { items } = Route.useLoaderData()
  const router = useRouter()
  async function add(title: string) {
    const response = await fetch('/api/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title }),
    })
    if (!response.ok) throw new Error('Не удалось добавить запись')
    await router.invalidate()
  }
  return { items, add }
}
```

После каждого рабочего шага запускайте `npm run check`. По адресу предпросмотра отправьте POST-запрос с JSON-телом `{"title":"Пример"}` на `/api/records`. Затем выполните GET-запрос к `/` и проверьте, что в исходном HTML есть сохранённое название. Завершите проверку командой `npm run verify`. Изменения таблиц описаны в [руководстве по хранению данных](data.md).
