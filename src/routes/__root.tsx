import { HeadContent, Outlet, Scripts, createRootRoute } from '@tanstack/react-router'
import { BridgeProvider } from '@/components/bridge-provider'
import styles from '@/styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Ваше новое приложение' },
      { name: 'description', content: 'Всё готово для разработки вашего приложения.' },
    ],
    links: [
      { rel: 'icon', type: 'image/svg+xml', href: `${import.meta.env.BASE_URL}assets/favicon.svg` },
      { rel: 'stylesheet', href: styles },
    ],
  }),
  component: Root,
  notFoundComponent: () => (
    <main className="mx-auto max-w-3xl px-6 py-24">
      <h1 className="text-3xl font-semibold">Страница не найдена</h1>
      <a href="/" className="mt-4 inline-block underline">
        На главную
      </a>
    </main>
  ),
})

function Root() {
  return (
    <html lang="ru">
      <head>
        <HeadContent />
      </head>
      <body>
        <Outlet />
        {import.meta.env.PROD && (
          <a
            href="https://vibe.sourcecraft.dev"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Навайбкрафчено — открыть VibeCraft в новой вкладке"
            className="fixed bottom-3 left-3 z-50 flex items-center gap-1.5
              mb-[env(safe-area-inset-bottom)] ml-[env(safe-area-inset-left)] select-none
              rounded-full bg-background p-2 text-xs font-medium text-foreground shadow-sm
              ring-1 ring-border hover:bg-accent hover:text-accent-foreground md:px-3
              focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <img className="size-4" src="/assets/vibecraft-mark.svg" alt="" />
            <span className="hidden md:inline">Навайбкрафчено</span>
          </a>
        )}
        <BridgeProvider />
        <Scripts />
      </body>
    </html>
  )
}
