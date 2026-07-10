import { describe, expect, it } from 'vitest';
import rawPrompts from '../data/prompts.ru.json';
import type { Prompt } from './types';
import { PHASES, CATS, CAT_TAG, TAGS, TAG_LABELS, plural, promptWord } from './labels.ru';

const prompts = rawPrompts as Prompt[];

// Guardrail: при заливе новых промтов из апстрима новые роли/категории/теги
// не должны остаться без осмысленного русского ярлыка. Тест падает ГРОМКО,
// если ярлык забыли — чтобы «Дежурство»/пустая подпись не доехали до UI.
describe('ярлыки интерфейса', () => {
  const nonEmpty = (v: string | undefined) => typeof v === 'string' && v.trim().length > 0;

  it('у каждого тега из TAGS есть непустой ярлык', () => {
    for (const tag of TAGS) {
      expect(nonEmpty(TAG_LABELS[tag]), `нет ярлыка для тега ${tag}`).toBe(true);
    }
  });

  it('нет пустых значений в PHASES / CATS / TAG_LABELS', () => {
    for (const [k, v] of Object.entries(PHASES)) expect(nonEmpty(v), `PHASES.${k}`).toBe(true);
    for (const [k, v] of Object.entries(CATS)) expect(nonEmpty(v), `CATS.${k}`).toBe(true);
    for (const [k, v] of Object.entries(TAG_LABELS)) expect(nonEmpty(v), `TAG_LABELS.${k}`).toBe(true);
  });

  it('каждая роль, используемая промтами, есть в TAGS и имеет ярлык', () => {
    const usedRoles = new Set(prompts.flatMap((p) => p.roles ?? []));
    for (const role of usedRoles) {
      expect(TAGS.includes(role as (typeof TAGS)[number]), `роль ${role} не в TAGS — чип не отрисуется`).toBe(true);
      expect(nonEmpty(TAG_LABELS[role]), `роль ${role} без ярлыка`).toBe(true);
    }
  });

  it('каждая категория, используемая промтами, имеет тег-действие в TAGS', () => {
    const usedCats = new Set(prompts.map((p) => p.cat));
    for (const cat of usedCats) {
      const tag = CAT_TAG[cat];
      expect(nonEmpty(tag), `категория ${cat} без CAT_TAG`).toBe(true);
      expect(TAGS.includes(tag as (typeof TAGS)[number]), `тег ${tag} категории ${cat} не в TAGS`).toBe(true);
    }
  });

  // Заголовок группы карточек берёт имя из CATS, кнопка-фильтр — из TAG_LABELS.
  // Когда у тега ровно одна категория, это одна и та же сущность, и назвать её
  // двумя разными словами — значит показать пользователю два имени на одном
  // экране (было: «Направить Claude» в заголовке против «Управление Claude»
  // на кнопке). Теги с несколькими категориями (understand ← Onboard+Understand,
  // debug ← Debug+Incident) исключены: там имена законно различаются.
  it('категория и её тег названы одинаково, если тег принадлежит одной категории', () => {
    const catsByTag = new Map<string, string[]>();
    for (const [cat, tag] of Object.entries(CAT_TAG)) {
      catsByTag.set(tag, [...(catsByTag.get(tag) ?? []), cat]);
    }

    for (const [tag, cats] of catsByTag) {
      if (cats.length !== 1) continue;
      const [cat] = cats;
      expect(
        CATS[cat],
        `CATS.${cat} и TAG_LABELS.${tag} — одна категория, но названы по-разному`,
      ).toBe(TAG_LABELS[tag]);
    }
  });
});

// Guardrail: числительные + существительные склоняются (1 промт / 2 промта / 5 промтов).
// Ловит регресс к наивному «n === 1 ? один : много», из-за которого было «52 промтов».
describe('склонение', () => {
  it('promptWord даёт верную форму для типичных чисел', () => {
    const cases: [number, string][] = [
      [1, 'промт'],
      [2, 'промта'],
      [4, 'промта'],
      [5, 'промтов'],
      [11, 'промтов'],
      [12, 'промтов'],
      [14, 'промтов'],
      [21, 'промт'],
      [22, 'промта'],
      [25, 'промтов'],
      [52, 'промта'],
      [100, 'промтов'],
      [101, 'промт'],
      [111, 'промтов'],
      [0, 'промтов'],
    ];
    for (const [n, want] of cases) {
      expect(promptWord(n), `${n} промт*`).toBe(want);
    }
  });

  it('plural работает с любыми тремя формами', () => {
    expect(plural(1, 'файл', 'файла', 'файлов')).toBe('файл');
    expect(plural(3, 'файл', 'файла', 'файлов')).toBe('файла');
    expect(plural(5, 'файл', 'файла', 'файлов')).toBe('файлов');
  });
});
