import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadTheme, saveTheme, loadFills, saveFill, loadFavorites, saveFavorites } from './storage';

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('тема', () => {
  it('сохранённая тема возвращается как есть', () => {
    saveTheme('dark');
    expect(loadTheme()).toBe('dark');
    saveTheme('light');
    expect(loadTheme()).toBe('light');
  });

  it('без сохранения возвращается null (пусть решает системная тема)', () => {
    expect(loadTheme()).toBeNull();
  });

  it('мусор в хранилище трактуется как отсутствие выбора', () => {
    localStorage.setItem('bp:theme', 'neon');
    expect(loadTheme()).toBeNull();
  });
});

describe('слоты', () => {
  it('значения слотов переживают roundtrip и разложены по промтам', () => {
    saveFill('find-where-something-happens', 'behavior', 'валидируются картинки');
    saveFill('port-code-between-languages', 'target', 'Go');
    expect(loadFills('find-where-something-happens')).toEqual({ behavior: 'валидируются картинки' });
    expect(loadFills('port-code-between-languages')).toEqual({ target: 'Go' });
  });

  it('несколько слотов одного промта копятся вместе', () => {
    saveFill('port-code-between-languages', 'source', 'модуль на Python');
    saveFill('port-code-between-languages', 'target', 'Rust');
    expect(loadFills('port-code-between-languages')).toEqual({
      source: 'модуль на Python',
      target: 'Rust',
    });
  });

  it('пустое значение удаляет запись (вернётся пример-подсказка)', () => {
    saveFill('p', 'a', 'x');
    saveFill('p', 'b', 'y');
    saveFill('p', 'a', '');
    expect(loadFills('p')).toEqual({ b: 'y' });
  });

  it('удаление последнего слота убирает промт целиком из хранилища', () => {
    saveFill('p', 'a', 'x');
    saveFill('p', 'a', '');
    expect(loadFills('p')).toEqual({});
    expect(localStorage.getItem('bp:fills')).toBe('{}');
  });

  it('неизвестный промт даёт пустой объект', () => {
    expect(loadFills('нет-такого')).toEqual({});
  });

  it('битый JSON в хранилище не роняет loadFills', () => {
    localStorage.setItem('bp:fills', '{не-json');
    expect(loadFills('p')).toEqual({});
  });
});

describe('недоступное хранилище', () => {
  it('save/load не бросают и возвращают безопасные значения', () => {
    const throwing = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
      removeItem: () => {
        throw new Error('denied');
      },
      clear: () => {
        throw new Error('denied');
      },
    };
    vi.stubGlobal('localStorage', throwing);

    expect(() => saveTheme('dark')).not.toThrow();
    expect(loadTheme()).toBeNull();
    expect(() => saveFill('p', 'a', 'x')).not.toThrow();
    expect(loadFills('p')).toEqual({});
    expect(() => saveFavorites(['a'])).not.toThrow();
    expect(loadFavorites()).toEqual([]);
  });
});

describe('избранное', () => {
  it('пустое, если ничего не сохранено', () => {
    expect(loadFavorites()).toEqual([]);
  });

  it('сохраняет id в порядке добавления', () => {
    saveFavorites(['b', 'a']);
    expect(loadFavorites()).toEqual(['b', 'a']);
  });

  it('игнорирует мусор в хранилище вместо падения', () => {
    localStorage.setItem('bp:favs', '{"не":"массив"}');
    expect(loadFavorites()).toEqual([]);

    localStorage.setItem('bp:favs', '[1, "ok", null]');
    expect(loadFavorites()).toEqual(['ok']);

    localStorage.setItem('bp:favs', 'не json вовсе');
    expect(loadFavorites()).toEqual([]);
  });
});

