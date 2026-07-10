/**
 * Сохранение пользовательских настроек в localStorage.
 * Всё обёрнуто в try/catch: приложение локальное, но хранилище может быть
 * недоступно (приватный режим, отключённые куки) — тогда просто работаем без памяти.
 */

const THEME_KEY = 'bp:theme';
const FILLS_KEY = 'bp:fills';
const FAVS_KEY = 'bp:favs';

type Theme = 'light' | 'dark';

/** Тема, выбранная пользователем ранее, либо null — если выбора не было */
export function loadTheme(): Theme | null {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === 'light' || v === 'dark' ? v : null;
  } catch {
    return null;
  }
}

export function saveTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* хранилище недоступно — молча пропускаем */
  }
}

type FillsStore = Record<string, Record<string, string>>;

function readFills(): FillsStore {
  try {
    const raw = JSON.parse(localStorage.getItem(FILLS_KEY) || '{}');
    return raw && typeof raw === 'object' ? (raw as FillsStore) : {};
  } catch {
    return {};
  }
}

/** Сохранённые значения слотов для одного промта (пустой объект, если ничего нет) */
export function loadFills(promptId: string): Record<string, string> {
  const all = readFills();
  return all[promptId] ? { ...all[promptId] } : {};
}

/**
 * Сохранить (или удалить, если значение пустое) одно заполненное поле.
 * Пустая строка означает «пользователь очистил поле» — тогда убираем запись,
 * чтобы при перезагрузке вернулся пример-подсказка.
 */
export function saveFill(promptId: string, key: string, value: string): void {
  try {
    const all = readFills();
    const forPrompt = all[promptId] || {};
    if (value === '') {
      delete forPrompt[key];
    } else {
      forPrompt[key] = value;
    }
    if (Object.keys(forPrompt).length === 0) {
      delete all[promptId];
    } else {
      all[promptId] = forPrompt;
    }
    localStorage.setItem(FILLS_KEY, JSON.stringify(all));
  } catch {
    /* хранилище недоступно — молча пропускаем */
  }
}

/**
 * Избранные промты — id в порядке добавления.
 * Чужие записи в хранилище (не массив, не строки) игнорируем: лучше показать
 * пустое избранное, чем уронить приложение на старте.
 */
export function loadFavorites(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(FAVS_KEY) || '[]');
    return Array.isArray(raw) ? raw.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function saveFavorites(ids: string[]): void {
  try {
    localStorage.setItem(FAVS_KEY, JSON.stringify(ids));
  } catch {
    /* хранилище недоступно — молча пропускаем */
  }
}
