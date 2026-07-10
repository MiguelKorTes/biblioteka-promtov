/** Фаза жизненного цикла разработки (SDLC) — верхний уровень навигации */
export type Phase = 'discover' | 'design' | 'build' | 'ship' | 'operate';

/** Категория внутри фазы — второй уровень группировки карточек */
export type Category =
  | 'Onboard'
  | 'Understand'
  | 'Plan'
  | 'Prototype'
  | 'Implement'
  | 'Test'
  | 'Refactor'
  | 'Review'
  | 'Steer'
  | 'Git'
  | 'Release'
  | 'Debug'
  | 'Incident'
  | 'Data'
  | 'Automate';

/** Роль пользователя — дополнительный фильтр (продакт, дизайнер, ...) */
export type Role = 'pm' | 'design' | 'docs' | 'marketing' | 'security' | 'ops' | 'data';

/** Что нужно подключить, чтобы промт работал */
export type Needs = 'tracker' | 'gh' | 'browser' | 'db';

/** Что нужно вставить в промт перед отправкой */
export type Paste = 'mockup' | 'design' | 'screenshot' | 'plan' | 'error' | 'csv';

export interface Prompt {
  /** Стабильный идентификатор — совпадает с id из библиотеки Anthropic */
  id: string;
  sdlc: Phase;
  cat: Category;
  /** Номер в подборке «Начни здесь» (1–5) */
  startN?: number;
  roles: Role[];
  /** Заголовок карточки на русском */
  title: string;
  /** Текст промта; {слоты} — заполняемые поля */
  prompt: string;
  /** Примеры-подсказки для слотов */
  slots?: Record<string, string>;
  /** «Почему это работает» — обучающее пояснение для новичков */
  teaches: string;
  needs?: Needs;
  paste?: Paste;
  /** Источник в документации Anthropic */
  src: string;
}
