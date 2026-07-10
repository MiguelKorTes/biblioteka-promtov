import { useEffect, useMemo, useRef, useState } from 'react';
import rawPrompts from './data/prompts.ru.json';
import type { Prompt } from './lib/types';
import { UI, ONBOARDING, LEARN, PHASES, CATS, TAGS, TAG_LABELS, CAT_TAG, promptWord } from './lib/labels.ru';
import PromptCard, { preview } from './components/PromptCard';
import LearnSection from './components/LearnSection';
import { loadTheme, saveTheme, loadFavorites, saveFavorites } from './lib/storage';

const PROMPTS = rawPrompts as Prompt[];

const tagsOf = (p: Prompt) => [CAT_TAG[p.cat], ...p.roles];

export default function App() {
  const [q, setQ] = useState('');
  const [start, setStart] = useState(true);
  const [sel, setSel] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [learn, setLearn] = useState(false);
  const [favs, setFavs] = useState<string[]>(loadFavorites);
  const [onlyFavs, setOnlyFavs] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(
    () =>
      loadTheme() ??
      (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveFavorites(favs);
  }, [favs]);

  const searchRef = useRef<HTMLInputElement>(null);

  // Клавиатура: / — в поиск, Esc — назад, стрелки — по карточкам.
  // Enter/Space отдельно не нужны: заголовок карточки — <button>, он раскрывается сам.
  useEffect(() => {
    const typing = (el: EventTarget | null) =>
      el instanceof HTMLElement &&
      (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && !typing(e.target) && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
        return;
      }

      if (e.key === 'Escape') {
        // В поиске: первый Esc чистит запрос, второй — отпускает поле
        if (e.target === searchRef.current) {
          if (q) setQ('');
          else searchRef.current?.blur();
          return;
        }
        if (learn) setLearn(false);
        else if (openId) setOpenId(null);
        return;
      }

      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !typing(e.target)) {
        const heads = [...document.querySelectorAll<HTMLButtonElement>('.card-head')];
        if (heads.length === 0) return;
        e.preventDefault();
        const i = heads.indexOf(document.activeElement as HTMLButtonElement);
        const last = heads.length - 1;
        const next =
          e.key === 'ArrowDown' ? (i >= last ? 0 : i + 1) : i <= 0 ? last : i - 1;
        heads[next].focus();
      }
    };

    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [q, openId, learn]);

  const ql = q.trim().toLowerCase();
  const favSet = useMemo(() => new Set(favs), [favs]);

  const toggleFav = (id: string) =>
    setFavs((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  // Режимы показа взаимоисключающие: поиск → избранное → «начни с этих» → тег
  const results = useMemo(() => {
    const list = PROMPTS.filter((p) => {
      if (ql)
        return (
          p.title.toLowerCase().includes(ql) ||
          (preview(p) + ' ' + p.teaches).toLowerCase().includes(ql)
        );
      if (onlyFavs) return favSet.has(p.id);
      if (start) return !!p.startN;
      if (sel) return tagsOf(p).includes(sel);
      return true;
    });
    if (!ql && start) list.sort((a, b) => (a.startN ?? 0) - (b.startN ?? 0));
    return list;
  }, [ql, start, sel, onlyFavs, favSet]);

  // Группировка «фаза · категория» — как в оригинальной библиотеке
  const grouped = useMemo(() => {
    if (start && !ql) return [];
    const g = new Map<string, { sdlc: string; cat: string; items: Prompt[] }>();
    for (const p of results) {
      const key = p.sdlc + '|' + p.cat;
      if (!g.has(key)) g.set(key, { sdlc: p.sdlc, cat: p.cat, items: [] });
      g.get(key)!.items.push(p);
    }
    return [...g.values()];
  }, [results, start, ql]);

  const clear = () => {
    setStart(false);
    setSel(null);
    setQ('');
    setOnlyFavs(false);
  };

  // Заголовок работает как логотип: из любого состояния — назад на стартовый экран
  const home = () => {
    setStart(true);
    setSel(null);
    setQ('');
    setLearn(false);
    setOpenId(null);
    setOnlyFavs(false);
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>
          <button type="button" className="home-link" onClick={home} title={UI.home}>
            {UI.title}
          </button>
        </h1>
        {!learn && (
          <button type="button" className="learn-open" onClick={() => setLearn(true)}>
            {LEARN.openLabel}
          </button>
        )}
        <button
          type="button"
          className="theme-toggle"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        >
          {theme === 'dark' ? UI.themeLight : UI.themeDark}
        </button>
      </header>

      {learn ? (
        <LearnSection onBack={() => setLearn(false)} />
      ) : (
        <>
          <p className="app-subtitle">{UI.subtitle}</p>

      <details className="onboard">
        <summary className="onboard-summary">
          <span className="onboard-badge">?</span>
          {ONBOARDING.summary}
        </summary>
        <div className="onboard-body">
          <p className="onboard-intro">{ONBOARDING.intro}</p>
          <div className="label">{ONBOARDING.stepsLabel}</div>
          <ol className="onboard-steps">
            {ONBOARDING.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <p className="onboard-install">
            {ONBOARDING.installBefore}{' '}
            <a href={ONBOARDING.installHref} target="_blank" rel="noreferrer">
              {ONBOARDING.installLabel} →
            </a>
          </p>
        </div>
      </details>

      <div className="search">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="7" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <input
          ref={searchRef}
          type="text"
          placeholder={UI.search}
          value={q}
          aria-label={UI.search}
          onChange={(e) => {
            setQ(e.target.value);
            if (e.target.value) {
              setStart(false);
              setOnlyFavs(false);
            }
          }}
        />
        {/* Подсказка о хоткее: без неё «/» никто не найдёт. Прячем, когда в поле уже печатают */}
        {!q && (
          <kbd className="search-kbd" aria-hidden="true">
            /
          </kbd>
        )}
      </div>

      <div className="tags">
        <button
          type="button"
          className={'tag start' + (!ql && start ? ' on' : '')}
          onClick={() => {
            setQ('');
            setStart(!start);
            setOnlyFavs(false);
            if (!start) setSel(null);
          }}
        >
          ★ {UI.startHere}
        </button>
        <button
          type="button"
          aria-pressed={!ql && onlyFavs}
          // Счётчик показываем глазами, но в имя кнопки он склеивается («Избранное1»),
          // поэтому для скринридера собираем имя явно
          aria-label={favs.length ? `${UI.favorites}, ${favs.length}` : UI.favorites}
          className={'tag fav' + (!ql && onlyFavs ? ' on' : '')}
          onClick={() => {
            setQ('');
            setStart(false);
            setSel(null);
            setOnlyFavs((v) => !v);
          }}
        >
          {favs.length ? '★' : '☆'} {UI.favorites}
          {favs.length > 0 && (
            <span className="tag-badge" aria-hidden="true">
              {favs.length}
            </span>
          )}
        </button>
        <span className="tag-sep" />
        {TAGS.map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={!ql && sel === k}
            className={'tag' + (!ql && sel === k ? ' on' : '')}
            onClick={() => {
              setQ('');
              setStart(false);
              setSel((s) => (s === k ? null : k));
            }}
          >
            {TAG_LABELS[k]}
          </button>
        ))}
        {(start || sel || q || onlyFavs) && (
          <button type="button" className="tag-clear" onClick={clear}>
            {UI.clear}
          </button>
        )}
        <span className="tag-count">
          {results.length} {promptWord(results.length)}
        </span>
      </div>

      {results.length === 0 ? (
        onlyFavs && !ql ? (
          // Пустое избранное — не «ничего не найдено»: искать нечего, надо объяснить, как добавить
          <div className="empty">{UI.favEmpty}</div>
        ) : (
          <div className="empty">
            {UI.noMatch} <code>{q}</code>{' '}
            <button type="button" className="tag-clear" onClick={clear}>
              {UI.clear}
            </button>
          </div>
        )
      ) : !ql && start ? (
        <div>
          <div className="group-h">{UI.startHereHeader}</div>
          {results.map((p) => (
            <PromptCard
              key={p.id}
              p={p}
              open={openId === p.id}
              onToggle={() => setOpenId(openId === p.id ? null : p.id)}
              fav={favSet.has(p.id)}
              onToggleFav={() => toggleFav(p.id)}
            />
          ))}
          <button type="button" className="show-all" onClick={clear}>
            {UI.showAll.replace('{n}', String(PROMPTS.length))} {promptWord(PROMPTS.length)} →
          </button>
        </div>
      ) : (
        grouped.map((g) => (
          <div key={g.sdlc + '|' + g.cat}>
            <div className="group-h">
              <span className="phase">{PHASES[g.sdlc]}</span> · {CATS[g.cat]}
            </div>
            {g.items.map((p) => (
              <PromptCard
                key={p.id}
                p={p}
                open={openId === p.id}
                onToggle={() => setOpenId(openId === p.id ? null : p.id)}
                fav={favSet.has(p.id)}
                onToggleFav={() => toggleFav(p.id)}
              />
            ))}
          </div>
        ))
      )}
        </>
      )}
    </div>
  );
}
