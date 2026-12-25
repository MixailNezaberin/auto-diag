import { useState, type FormEvent } from 'react'
import { cn } from '@/lib/utils'
import {
  ENGINE_TYPES,
  QUESTIONS,
  diagnose,
  validateCarInput,
  type CarFormErrors,
  type CarInput,
  type DiagnosisItem,
} from './engine'

type Stage =
  | { name: 'form' }
  | { name: 'questions'; car: CarInput }
  | { name: 'result'; car: CarInput; items: DiagnosisItem[] }

const fieldClass =
  'mt-1.5 w-full min-w-0 rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-3 text-base text-zinc-100 placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/40'

const SEVERITY_STYLES = {
  safe: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  service: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  no_drive: 'bg-red-500/15 text-red-300 border-red-500/50',
} as const

export function DiagnosisApp() {
  const [stage, setStage] = useState<Stage>({ name: 'form' })

  return (
    <main className="min-h-svh overflow-x-hidden bg-zinc-950 px-4 py-6 text-zinc-100">
      <div className="mx-auto w-full max-w-md min-w-0">
        <header className="mb-6">
          <p className="text-xs font-semibold tracking-[0.18em] text-amber-400 uppercase">
            Автодиагностика
          </p>
          <h1 className="mt-1 text-2xl leading-tight font-bold break-words">
            Предварительная оценка по симптомам
          </h1>
        </header>

        {stage.name === 'form' && (
          <CarForm onSubmit={(car) => setStage({ name: 'questions', car })} />
        )}
        {stage.name === 'questions' && (
          <QuestionsForm
            car={stage.car}
            onBack={() => setStage({ name: 'form' })}
            onDone={(items) => setStage({ name: 'result', car: stage.car, items })}
          />
        )}
        {stage.name === 'result' && (
          <Result items={stage.items} onRestart={() => setStage({ name: 'form' })} />
        )}
      </div>
    </main>
  )
}

function CarForm({ onSubmit }: { onSubmit: (car: CarInput) => void }) {
  const [values, setValues] = useState<CarInput>({
    make: '',
    model: '',
    year: '',
    engine: '',
    description: '',
  })
  const [errors, setErrors] = useState<CarFormErrors>({})

  function update<K extends keyof CarInput>(key: K, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found = validateCarInput(values)
    setErrors(found)
    if (Object.keys(found).length > 0) return
    onSubmit({
      ...values,
      make: values.make.trim(),
      model: values.model.trim(),
      description: values.description.trim(),
    })
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <h2 className="text-sm font-semibold text-zinc-300">Автомобиль</h2>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Field label="Марка" error={errors.make}>
            <input
              className={fieldClass}
              value={values.make}
              onChange={(e) => update('make', e.target.value)}
              maxLength={60}
              placeholder="Toyota"
              aria-invalid={!!errors.make}
            />
          </Field>
          <Field label="Модель" error={errors.model}>
            <input
              className={fieldClass}
              value={values.model}
              onChange={(e) => update('model', e.target.value)}
              maxLength={60}
              placeholder="Camry"
              aria-invalid={!!errors.model}
            />
          </Field>
          <Field label="Год выпуска" error={errors.year}>
            <input
              className={fieldClass}
              value={values.year}
              onChange={(e) => update('year', e.target.value.replace(/\D/g, '').slice(0, 4))}
              inputMode="numeric"
              placeholder="2015"
              aria-invalid={!!errors.year}
            />
          </Field>
          <Field label="Двигатель" error={errors.engine}>
            <select
              className={fieldClass}
              value={values.engine}
              onChange={(e) => update('engine', e.target.value)}
              aria-invalid={!!errors.engine}
            >
              <option value="">Выберите</option>
              {ENGINE_TYPES.map((engine) => (
                <option key={engine.value} value={engine.value}>
                  {engine.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </section>

      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <Field label="Опишите проблему" error={errors.description}>
          <textarea
            className={cn(fieldClass, 'min-h-28 resize-y')}
            value={values.description}
            onChange={(e) => update('description', e.target.value)}
            maxLength={500}
            placeholder="Например: стук при торможении, или двигатель перегревается"
            aria-invalid={!!errors.description}
          />
        </Field>
      </section>

      <button
        type="submit"
        className="w-full rounded-xl bg-amber-400 px-4 py-3.5 text-base font-semibold text-zinc-950 transition hover:bg-amber-300 active:scale-[0.99]"
      >
        Найти причину
      </button>
    </form>
  )
}

function QuestionsForm({
  car,
  onBack,
  onDone,
}: {
  car: CarInput
  onBack: () => void
  onDone: (items: DiagnosisItem[]) => void
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const complete = QUESTIONS.every((question) => answers[question.id])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!complete) return
    onDone(diagnose({ description: car.description, engine: car.engine }, answers))
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="rounded-xl border border-zinc-800 bg-zinc-900/60 px-4 py-3 text-sm break-words text-zinc-300">
        {car.make} {car.model}, {car.year}: «{car.description}»
      </p>
      <h2 className="text-lg font-semibold">Уточните детали</h2>
      {QUESTIONS.map((question) => (
        <fieldset
          key={question.id}
          className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4"
        >
          <legend className="px-1 text-base font-medium text-zinc-100">{question.text}</legend>
          <div className="mt-2 grid gap-2">
            {question.options.map((option) => {
              const checked = answers[question.id] === option.id
              return (
                <label
                  key={option.id}
                  className={cn(
                    'flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition',
                    checked
                      ? 'border-amber-400 bg-amber-400/10 text-amber-100'
                      : 'border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-zinc-500',
                  )}
                >
                  <input
                    type="radio"
                    name={question.id}
                    value={option.id}
                    checked={checked}
                    onChange={() => setAnswers((prev) => ({ ...prev, [question.id]: option.id }))}
                    className="size-4 accent-amber-400"
                  />
                  <span className="min-w-0 break-words">{option.label}</span>
                </label>
              )
            })}
          </div>
        </fieldset>
      ))}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onBack}
          className="rounded-xl border border-zinc-700 px-4 py-3 text-sm font-semibold text-zinc-200 hover:border-zinc-500"
        >
          Назад
        </button>
        <button
          type="submit"
          disabled={!complete}
          className="rounded-xl bg-amber-400 px-4 py-3 text-sm font-semibold text-zinc-950 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Показать результат
        </button>
      </div>
    </form>
  )
}

function Result({ items, onRestart }: { items: DiagnosisItem[]; onRestart: () => void }) {
  const hasNoDrive = items.some((item) => item.severity === 'no_drive')
  return (
    <div className="space-y-4">
      {hasNoDrive && (
        <div role="alert" className="rounded-2xl border-2 border-red-500 bg-red-600/20 p-4">
          <p className="text-base font-bold text-red-200">Внимание: опасность для безопасности</p>
          <p className="mt-1 text-sm text-red-100">
            Одна из возможных причин требует остановки. Не продолжайте движение, пока неисправность
            не проверят на СТО.
          </p>
        </div>
      )}

      {items.length === 0 ? (
        <p className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 text-sm text-zinc-300">
          По этим симптомам не нашлось совпадений в базе. Попробуйте уточнить описание или
          обратитесь на СТО.
        </p>
      ) : (
        <ol className="space-y-3">
          {items.map((item, index) => (
            <li key={item.id} className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
              <div className="flex items-start justify-between gap-3">
                <h3 className="min-w-0 text-base font-semibold break-words">
                  {index + 1}. {item.name}
                </h3>
                <span className="shrink-0 text-lg font-bold text-amber-300">
                  {item.probability}%
                </span>
              </div>
              <span
                className={cn(
                  'mt-2 inline-block rounded-full border px-2.5 py-1 text-xs font-medium',
                  SEVERITY_STYLES[item.severity],
                )}
              >
                {item.severityLabel}
              </span>
              <p className="mt-3 text-sm break-words text-zinc-300">{item.explanation}</p>
              <p className="mt-2 text-sm text-zinc-400">
                Примерная стоимость: <span className="text-zinc-200">{item.costRange}</span>
              </p>
            </li>
          ))}
        </ol>
      )}

      <p className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-3 text-xs break-words text-zinc-400">
        Это предварительная оценка по типовым неисправностям. Она не заменяет диагностику на СТО,
        точность не гарантируется. Стоимость указана ориентировочно.
      </p>

      <button
        type="button"
        onClick={onRestart}
        className="w-full rounded-xl border border-zinc-700 px-4 py-3 text-sm font-semibold text-zinc-200 hover:border-zinc-500"
      >
        Новая диагностика
      </button>
    </div>
  )
}

function Field({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <label className="block min-w-0 text-sm font-medium text-zinc-300">
      {label}
      {children}
      {error && <span className="mt-1.5 block text-xs text-red-400">{error}</span>}
    </label>
  )
}
