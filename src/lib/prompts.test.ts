import { describe, expect, it } from 'vitest';
import rawPrompts from '../data/prompts.ru.json';
import type { Prompt } from './types';
import { CATS, CAT_TAG, PHASES, SOURCE_LABELS } from './labels.ru';

const prompts = rawPrompts as Prompt[];

// Контент правится руками — тесты ловят опечатки в JSON до того, как их увидит пользователь
describe('prompts.ru.json', () => {
  it('id уникальны', () => {
    const ids = prompts.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('каждый {слот} в тексте промта имеет пример в slots', () => {
    for (const p of prompts) {
      const used = [...p.prompt.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
      for (const k of used) {
        expect(p.slots?.[k], `${p.id}: нет примера для слота {${k}}`).toBeTruthy();
      }
      for (const k of Object.keys(p.slots ?? {})) {
        expect(used, `${p.id}: слот ${k} не используется в тексте`).toContain(k);
      }
    }
  });

  it('фазы, категории и источники известны словарям', () => {
    for (const p of prompts) {
      expect(PHASES[p.sdlc], `${p.id}: фаза ${p.sdlc}`).toBeTruthy();
      expect(CATS[p.cat], `${p.id}: категория ${p.cat}`).toBeTruthy();
      expect(CAT_TAG[p.cat], `${p.id}: нет тега для ${p.cat}`).toBeTruthy();
      expect(SOURCE_LABELS[p.src], `${p.id}: источник ${p.src}`).toBeTruthy();
    }
  });

  it('стартовая пятёрка: номера 1–5 без дублей', () => {
    const starts = prompts.filter((p) => p.startN).map((p) => p.startN);
    expect([...starts].sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it('у каждого промта есть объяснение teaches', () => {
    for (const p of prompts) {
      expect(p.teaches.length, p.id).toBeGreaterThan(20);
    }
  });
});

// Guardrail: правило «промты пишем строчными» относится только к полю prompt —
// так они выглядят в терминале. Субагент на прогоне (бид 33k) переобобщил его
// на teaches и написал «claude»/«sql» с маленькой буквы; все тесты остались
// зелёными, и дефектный текст доехал бы до карточки. Регистр детерминирован,
// поэтому его сторожит тест, а не ревью.
describe('регистр текстов', () => {
  const first = (s: string) => s.trim()[0];
  const isLower = (c: string) => c === c.toLowerCase() && c !== c.toUpperCase();
  const isUpper = (c: string) => c === c.toUpperCase() && c !== c.toLowerCase();

  // Промт может начинаться со слота (`{element} вылезает за…`) — там первую
  // букву пишет пользователь, и требовать от неё регистра бессмысленно.
  it('prompt начинается со строчной буквы', () => {
    for (const p of prompts.filter((p) => !p.prompt.trim().startsWith('{'))) {
      expect(isLower(first(p.prompt)), `${p.id}: промт начинается с заглавной`).toBe(true);
    }
  });

  it('title и teaches начинаются с заглавной буквы', () => {
    for (const p of prompts) {
      expect(isUpper(first(p.title)), `${p.id}: title со строчной`).toBe(true);
      expect(isUpper(first(p.teaches)), `${p.id}: teaches со строчной`).toBe(true);
    }
  });

  // Имена собственные и аббревиатуры не подчиняются правилу строчных букв.
  // Ищем именно строчное написание как отдельное слово: «CLAUDE.md» и команды
  // вроде kubectl/gcloud/git — легитимны и под запрет не попадают.
  it('имена и аббревиатуры пишутся канонически, а не строчными', () => {
    const banned = ['claude', 'sql', 'html', 'api', 'yaml', 'mcp', 'github', 'terraform'];
    const word = (w: string) => new RegExp(`(?<![\\p{L}\\d])${w}(?![\\p{L}\\d])`, 'u');

    for (const p of prompts) {
      for (const w of banned) {
        expect(word(w).test(p.title), `${p.id}: в title строчное «${w}»`).toBe(false);
        expect(word(w).test(p.teaches), `${p.id}: в teaches строчное «${w}»`).toBe(false);
      }
      expect(word('claude').test(p.prompt), `${p.id}: в промте строчное «claude»`).toBe(false);
    }
  });
});
