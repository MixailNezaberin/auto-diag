export const ENGINE_TYPES = [
  { value: 'petrol', label: 'Бензиновый' },
  { value: 'diesel', label: 'Дизельный' },
  { value: 'hybrid', label: 'Гибрид' },
  { value: 'electric', label: 'Электрический' },
] as const

export type EngineType = (typeof ENGINE_TYPES)[number]['value']

export type Severity = 'safe' | 'service' | 'no_drive'

export const SEVERITY_LABELS: Record<Severity, string> = {
  safe: 'Можно ехать безопасно',
  service: 'Нужно доехать до сервиса',
  no_drive: 'Эксплуатировать нельзя',
}

export type CarInput = {
  make: string
  model: string
  year: string
  engine: string
  description: string
}

export type CarFormErrors = Partial<
  Record<'make' | 'model' | 'year' | 'engine' | 'description', string>
>

export type QuestionOption = { id: string; label: string }
export type Question = { id: string; text: string; options: QuestionOption[] }

export const QUESTIONS: Question[] = [
  {
    id: 'when',
    text: 'Когда появляется проблема?',
    options: [
      { id: 'cold', label: 'На холодном двигателе' },
      { id: 'warm', label: 'На прогретом двигателе' },
      { id: 'braking', label: 'При торможении' },
      { id: 'driving', label: 'На ходу, особенно при нагрузке' },
    ],
  },
  {
    id: 'light',
    text: 'Горит ли контрольная лампа на панели?',
    options: [
      { id: 'steady', label: 'Горит постоянно' },
      { id: 'blink', label: 'Мигает' },
      { id: 'none', label: 'Не горит' },
      { id: 'unknown', label: 'Не знаю / не смотрел' },
    ],
  },
  {
    id: 'more',
    text: 'Что ещё вы замечаете?',
    options: [
      { id: 'smoke', label: 'Дым или необычный запах' },
      { id: 'temp', label: 'Температура растёт' },
      { id: 'power', label: 'Падает мощность' },
      { id: 'nothing', label: 'Ничего из этого' },
    ],
  },
]

type Fault = {
  id: string
  name: string
  severity: Severity
  costMin: number
  costMax: number
  explanation: string
  keywords: string[]
  answers?: Record<string, Record<string, number>>
  excludeEngines?: EngineType[]
}

// Встроенная база типовых неисправностей. Ключевые слова — нормализованные (нижний регистр, ё→е).
export const FAULTS: Fault[] = [
  {
    id: 'brake-pads',
    name: 'Износ тормозных колодок или дисков',
    severity: 'service',
    costMin: 2000,
    costMax: 12000,
    explanation:
      'Скрежет или скрип при торможении обычно означает, что накладки или диски изношены.',
    keywords: ['тормоз', 'торможен', 'скрежет', 'колодк'],
    answers: { when: { braking: 3 } },
  },
  {
    id: 'belt',
    name: 'Изношенный ремень привода навесного оборудования',
    severity: 'service',
    costMin: 1000,
    costMax: 5000,
    explanation:
      'Визг или свист из-под капота, особенно на холодную и при включении потребителей, часто связан с ремнём или натяжителем.',
    keywords: ['визг', 'свист', 'пищит', 'ремень'],
    answers: { when: { cold: 2 } },
  },
  {
    id: 'battery',
    name: 'Разряженный или неисправный аккумулятор / генератор',
    severity: 'service',
    costMin: 2000,
    costMax: 15000,
    explanation:
      'Трудный запуск, медленные стеклоподъёмники и горящая лампа АКБ говорят о проблеме с зарядом.',
    keywords: ['аккумулятор', 'акб', 'садится', 'разряж', 'генератор', 'не заводится'],
    answers: { light: { steady: 2 }, when: { cold: 1 } },
  },
  {
    id: 'spark',
    name: 'Неисправность свечей зажигания или катушек',
    severity: 'service',
    costMin: 1500,
    costMax: 8000,
    explanation:
      'Пропуски воспламенения дают рывки, дерганье и троение на холодном или на нагрузке.',
    keywords: ['троит', 'пропуск', 'дергается', 'дергает', 'рывки двигателя'],
    answers: { when: { cold: 2 }, light: { blink: 3 } },
    excludeEngines: ['electric', 'diesel'],
  },
  {
    id: 'coolant',
    name: 'Перегрев двигателя или низкий уровень охлаждающей жидкости',
    severity: 'no_drive',
    costMin: 1500,
    costMax: 25000,
    explanation:
      'Перегрев может повредить головку блока цилиндров. Движение нельзя продолжать до выяснения причины.',
    keywords: ['перегре', 'кипит', 'температур', 'охлажд', 'пар из', 'антифриз'],
    answers: { more: { temp: 4 }, light: { steady: 2 } },
  },
  {
    id: 'oil',
    name: 'Низкий уровень или утечка моторного масла',
    severity: 'no_drive',
    costMin: 1000,
    costMax: 20000,
    explanation:
      'Недостаток масла ведёт к масляному голоданию и заклиниванию двигателя. Проверьте уровень щупом.',
    keywords: ['масл', 'давлени', 'капает', 'течет'],
    answers: { light: { steady: 2 }, more: { smoke: 1 } },
    excludeEngines: ['electric'],
  },
  {
    id: 'suspension',
    name: 'Износ шаровых опор или стоек стабилизатора',
    severity: 'service',
    costMin: 3000,
    costMax: 25000,
    explanation: 'Стуки на неровностях и при поворотах указывают на люфты в подвеске.',
    keywords: ['стук', 'подвеск', 'кочк', 'люфт', 'яма'],
    answers: { when: { braking: 1, driving: 1 } },
  },
  {
    id: 'bearing',
    name: 'Износ ступичного подшипника',
    severity: 'service',
    costMin: 4000,
    costMax: 15000,
    explanation:
      'Гул или гудение, которое растёт со скоростью и меняется при повороте руля, характерно для подшипника.',
    keywords: ['гул', 'гудит', 'подшипник', 'ступиц'],
    answers: { when: { driving: 2 } },
  },
  {
    id: 'clutch',
    name: 'Износ сцепления',
    severity: 'service',
    costMin: 15000,
    costMax: 60000,
    explanation: 'Пробуксовка и рывки при переключении передач говорят о неисправности сцепления.',
    keywords: ['рывк', 'пробукс', 'сцеплен', 'буксует', 'выжим'],
    answers: { when: { driving: 2 }, more: { power: 1 } },
    excludeEngines: ['electric'],
  },
  {
    id: 'fuel',
    name: 'Неисправность топливной системы (насос, форсунки, фильтр)',
    severity: 'service',
    costMin: 3000,
    costMax: 35000,
    explanation: 'Провалы мощности и плохой запуск часто связаны с подачей топлива.',
    keywords: ['провал', 'мощност', 'топлив', 'форсун', 'заводится плохо'],
    answers: { more: { power: 3 }, when: { cold: 1 }, light: { blink: 1 } },
  },
  {
    id: 'timing',
    name: 'Износ ремня или цепи ГРМ',
    severity: 'no_drive',
    costMin: 10000,
    costMax: 45000,
    explanation:
      'Щелчки или стук из глубины двигателя и потеря мощности могут означать риск обрыва ГРМ. Движение опасно.',
    keywords: ['грм', 'цепь', 'щелк', 'стук в двигател', 'стук мотора'],
    answers: { when: { cold: 1 }, more: { power: 1 } },
    excludeEngines: ['electric'],
  },
  {
    id: 'lambda',
    name: 'Неисправность датчика кислорода (лямбда-зонда)',
    severity: 'safe',
    costMin: 2000,
    costMax: 8000,
    explanation:
      'Повышенный расход топлива и горящая лампа «Check» без заметных проблем с ездой чаще связаны с датчиком.',
    keywords: ['расход', 'лямбд', 'датчик кислорода', 'check'],
    answers: { light: { steady: 2 }, more: { smoke: 1 } },
    excludeEngines: ['electric'],
  },
]

export function normalize(text: string): string {
  return text.toLowerCase().replaceAll('ё', 'е').replace(/\s+/g, ' ').trim()
}

function matchedKeywords(fault: Fault, text: string): number {
  return fault.keywords.filter((keyword) => text.includes(keyword)).length
}

export type DescriptionStatus = 'empty' | 'unrecognized' | 'ok'

export function checkDescription(description: string): DescriptionStatus {
  const text = normalize(description)
  if (!text) return 'empty'
  const letters = text.replace(/[^а-яa-z]/g, '')
  if (letters.length < 3) return 'unrecognized'
  const known = FAULTS.some((fault) => matchedKeywords(fault, text) > 0)
  return known ? 'ok' : 'unrecognized'
}

export const DESCRIPTION_MESSAGES: Record<Exclude<DescriptionStatus, 'ok'>, string> = {
  empty: 'Опишите проблему: что происходит и когда это появляется.',
  unrecognized:
    'Не удалось распознать симптомы. Опишите проблему подробнее, например: «стук при торможении», «перегрев», «троит на холодном двигателе».',
}

export function validateCarInput(input: CarInput): CarFormErrors {
  const errors: CarFormErrors = {}
  if (!input.make.trim()) errors.make = 'Укажите марку'
  if (!input.model.trim()) errors.model = 'Укажите модель'
  const year = Number(input.year)
  if (!input.year.trim() || !Number.isInteger(year) || year < 1950 || year > 2027) {
    errors.year = 'Укажите год от 1950 до 2027'
  }
  if (!ENGINE_TYPES.some((engine) => engine.value === input.engine)) {
    errors.engine = 'Выберите тип двигателя'
  }
  const status = checkDescription(input.description)
  if (status !== 'ok') errors.description = DESCRIPTION_MESSAGES[status]
  return errors
}

export type DiagnosisItem = {
  id: string
  name: string
  probability: number
  severity: Severity
  severityLabel: string
  explanation: string
  costRange: string
}

export function diagnose(
  input: { description: string; engine: string },
  answers: Record<string, string>,
): DiagnosisItem[] {
  const text = normalize(input.description)
  const engine = input.engine as EngineType
  const scored = FAULTS.filter((fault) => !fault.excludeEngines?.includes(engine))
    .map((fault) => {
      const hits = matchedKeywords(fault, text)
      let score = hits * 2
      for (const [questionId, answerId] of Object.entries(answers)) {
        score += fault.answers?.[questionId]?.[answerId] ?? 0
      }
      return { fault, hits, score }
    })
    .filter((entry) => entry.hits > 0 && entry.score > 0)
    .sort((a, b) => b.score - a.score)

  const total = scored.reduce((sum, entry) => sum + entry.score, 0)
  return scored.slice(0, 3).map(({ fault, score }) => ({
    id: fault.id,
    name: fault.name,
    probability: Math.round((score / total) * 100),
    severity: fault.severity,
    severityLabel: SEVERITY_LABELS[fault.severity],
    explanation: fault.explanation,
    costRange: `от ${fault.costMin.toLocaleString('ru-RU')} до ${fault.costMax.toLocaleString('ru-RU')} ₽`,
  }))
}
