import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import rawPrompts from './data/prompts.ru.json';
import type { Prompt } from './lib/types';
import { UI, LEARN, TAG_LABELS, CAT_TAG, promptWord } from './lib/labels.ru';

const PROMPTS = rawPrompts as Prompt[];
const tagsOf = (p: Prompt) => [CAT_TAG[p.cat], ...p.roles];

beforeEach(() => {
  localStorage.clear();
  // jsdom не реализует matchMedia — App читает его один раз при инициализации темы
  window.matchMedia =
    window.matchMedia ||
    ((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList);
});

describe('стартовый режим «Начни здесь»', () => {
  it('по умолчанию показывает только промты с startN, под заголовком стартового блока', () => {
    render(<App />);

    expect(screen.getByText(UI.startHereHeader)).toBeInTheDocument();
    const withStartN = PROMPTS.filter((p) => !!p.startN);
    for (const p of withStartN) {
      expect(screen.getByText(p.title)).toBeInTheDocument();
    }
    const withoutStartN = PROMPTS.filter((p) => !p.startN);
    // Возьмём несколько случайных «не стартовых» промтов и убедимся, что их нет на экране
    for (const p of withoutStartN.slice(0, 5)) {
      expect(screen.queryByText(p.title)).not.toBeInTheDocument();
    }
  });
});

describe('поиск', () => {
  it('печать запроса оставляет только совпадающие карточки и выключает режим «Начни здесь»', async () => {
    const user = userEvent.setup();
    render(<App />);

    const target = PROMPTS.find((p) => !p.startN)!;
    const searchWord = target.title.split(' ')[0];

    await user.type(screen.getByLabelText(UI.search), searchWord);

    expect(screen.queryByText(UI.startHereHeader)).not.toBeInTheDocument();
    expect(screen.getByText(target.title)).toBeInTheDocument();
  });

  it('запрос без совпадений показывает блок «ничего не найдено» с кнопкой очистки', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText(UI.search), 'ъъъникогданебудеттакогослова');

    expect(screen.getByText(UI.noMatch)).toBeInTheDocument();
    const clearButtons = screen.getAllByText(UI.clear);
    expect(clearButtons.length).toBeGreaterThan(0);

    await user.click(clearButtons[0]);

    // clear() сбрасывает запрос, но НЕ включает обратно режим «Начни здесь» —
    // после очистки показывается полный список промтов
    expect(screen.getByLabelText(UI.search)).toHaveValue('');
    expect(screen.queryByText(UI.noMatch)).not.toBeInTheDocument();
    const anyPrompt = PROMPTS.find((p) => !p.startN)!;
    expect(screen.getByText(anyPrompt.title)).toBeInTheDocument();
  });
});

describe('фильтр по тегу', () => {
  it('клик по тегу показывает только промты с этим тегом, повторный клик снимает фильтр', async () => {
    const user = userEvent.setup();
    render(<App />);

    const tagKey = 'security';
    const tagButton = screen.getByRole('button', { name: TAG_LABELS[tagKey] });

    expect(tagButton).toHaveAttribute('aria-pressed', 'false');

    await user.click(tagButton);

    expect(tagButton).toHaveAttribute('aria-pressed', 'true');

    const matching = PROMPTS.filter((p) => tagsOf(p).includes(tagKey));
    const nonMatching = PROMPTS.filter((p) => !tagsOf(p).includes(tagKey));

    for (const p of matching) {
      expect(screen.getByText(p.title)).toBeInTheDocument();
    }
    // Промт, не относящийся к тегу и не входящий в стартовую пятёрку, не должен быть виден
    const nonMatchingSample = nonMatching.find((p) => !p.startN);
    expect(nonMatchingSample).toBeDefined();
    expect(screen.queryByText(nonMatchingSample!.title)).not.toBeInTheDocument();

    await user.click(tagButton);

    // Снятие фильтра тегом НЕ возвращает в режим «Начни здесь» (start уже был выключен
    // при первом клике по тегу) — остаётся полный список промтов
    expect(tagButton).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByText(UI.startHereHeader)).not.toBeInTheDocument();
    expect(screen.getByText(nonMatchingSample!.title)).toBeInTheDocument();
  });
});

describe('кнопка «Начни с этих»', () => {
  it('работает как тоггл: повторный клик выключает стартовый режим и показывает полный список', async () => {
    const user = userEvent.setup();
    render(<App />);

    const startButton = screen.getByRole('button', { name: `★ ${UI.startHere}` });

    await user.click(startButton);

    expect(screen.queryByText(UI.startHereHeader)).not.toBeInTheDocument();
    // В полном списке должен появиться промт, которого не было в стартовой пятёрке
    const nonStart = PROMPTS.find((p) => !p.startN)!;
    expect(screen.getByText(nonStart.title)).toBeInTheDocument();
  });

  it('кнопка «показать все N» из стартового режима сбрасывает в полный список', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: new RegExp(UI.showAll.split('{n}')[0]) }));

    expect(screen.queryByText(UI.startHereHeader)).not.toBeInTheDocument();
    const nonStart = PROMPTS.find((p) => !p.startN)!;
    expect(screen.getByText(nonStart.title)).toBeInTheDocument();
  });
});

describe('счётчик промтов', () => {
  it('показывает число со склонением, совпадающее с фактическим количеством показанных карточек', async () => {
    const user = userEvent.setup();
    render(<App />);

    const startCount = PROMPTS.filter((p) => !!p.startN).length;
    expect(screen.getByText(`${startCount} ${promptWord(startCount)}`)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: `★ ${UI.startHere}` }));

    expect(screen.getByText(`${PROMPTS.length} ${promptWord(PROMPTS.length)}`)).toBeInTheDocument();
  });
});

describe('заголовок-логотип', () => {
  it('клик по заголовку из режима поиска возвращает на стартовый экран «Начни здесь»', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText(UI.search), 'git');
    expect(screen.queryByText(UI.startHereHeader)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: UI.title }));

    expect(screen.getByText(UI.startHereHeader)).toBeInTheDocument();
    expect(screen.getByLabelText(UI.search)).toHaveValue('');
  });

  it('клик по заголовку из фильтра по тегу тоже возвращает на стартовый экран', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: TAG_LABELS['security'] }));
    expect(screen.queryByText(UI.startHereHeader)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: UI.title }));

    expect(screen.getByText(UI.startHereHeader)).toBeInTheDocument();
  });
});

describe('избранное', () => {
  const favPill = () => screen.getByRole('button', { name: new RegExp(UI.favorites) });
  /** Незажжённые звёзды видимых карточек, в порядке отрисовки */
  const stars = () => screen.getAllByRole('button', { name: UI.favAdd });

  it('пустое избранное объясняет, как добавить промт, а не пишет «ничего не найдено»', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(favPill());

    expect(screen.getByText(UI.favEmpty)).toBeInTheDocument();
    expect(screen.queryByText(UI.noMatch)).not.toBeInTheDocument();
  });

  it('звезда на карточке добавляет промт в избранное, и фильтр показывает только его', async () => {
    const user = userEvent.setup();
    render(<App />);

    // в стартовом режиме видны пять промтов; отмечаем первый
    await user.click(stars()[0]);

    const firstStart = PROMPTS.filter((p) => p.startN).sort(
      (a, b) => (a.startN ?? 0) - (b.startN ?? 0),
    )[0];

    await user.click(favPill());

    expect(screen.getByText(firstStart.title)).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: UI.favRemove })).toHaveLength(1);
    expect(screen.getByText(`1 ${promptWord(1)}`)).toBeInTheDocument();
  });

  it('повторный клик по звезде убирает промт, избранное снова пустое', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(stars()[0]);
    await user.click(favPill());

    await user.click(screen.getByRole('button', { name: UI.favRemove }));

    expect(screen.getByText(UI.favEmpty)).toBeInTheDocument();
  });

  it('избранное переживает перезагрузку: id читаются из localStorage', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    await user.click(stars()[0]);
    unmount();

    render(<App />);
    await user.click(favPill());

    expect(screen.getAllByRole('button', { name: UI.favRemove })).toHaveLength(1);
  });

  // Проверяем не aria-pressed (он и так false при непустом запросе из-за !ql),
  // а сам стейт: после очистки запроса режим избранного не должен вернуться.
  it('поиск выключает режим избранного — после очистки запроса виден полный список', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(stars()[0]);
    await user.click(favPill());

    const search = screen.getByLabelText(UI.search);
    await user.type(search, 'git');
    await user.clear(search);

    const notFavored = PROMPTS.filter((p) => !p.startN)[0];
    expect(screen.getByText(notFavored.title)).toBeInTheDocument();
    expect(favPill()).toHaveAttribute('aria-pressed', 'false');
  });
});

describe('клавиатура', () => {
  const heads = () => Array.from(document.querySelectorAll<HTMLButtonElement>('.card-head'));

  it('«/» фокусирует поиск', async () => {
    const user = userEvent.setup();
    render(<App />);

    const search = screen.getByLabelText(UI.search);
    expect(search).not.toHaveFocus();

    await user.keyboard('/');

    expect(search).toHaveFocus();
    // символ «/» не должен попасть в поле
    expect(search).toHaveValue('');
  });

  it('«/» внутри поля ввода печатается, а не перехватывается', async () => {
    const user = userEvent.setup();
    render(<App />);

    const search = screen.getByLabelText(UI.search);
    await user.click(search);
    await user.keyboard('src/lib');

    expect(search).toHaveValue('src/lib');
  });

  it('Esc в поиске сначала очищает запрос, потом отпускает поле', async () => {
    const user = userEvent.setup();
    render(<App />);

    const search = screen.getByLabelText(UI.search);
    await user.click(search);
    await user.keyboard('git');
    expect(search).toHaveValue('git');

    await user.keyboard('{Escape}');
    expect(search).toHaveValue('');
    expect(search).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(search).not.toHaveFocus();
  });

  it('Esc закрывает раскрытую карточку', async () => {
    const user = userEvent.setup();
    render(<App />);

    const first = heads()[0];
    await user.click(first);
    expect(first).toHaveAttribute('aria-expanded', 'true');

    await user.keyboard('{Escape}');

    expect(heads()[0]).toHaveAttribute('aria-expanded', 'false');
  });

  it('стрелки ходят по карточкам и заворачиваются на краях', async () => {
    const user = userEvent.setup();
    render(<App />);

    const list = heads();
    await user.keyboard('{ArrowDown}');
    expect(list[0]).toHaveFocus();

    await user.keyboard('{ArrowDown}');
    expect(list[1]).toHaveFocus();

    await user.keyboard('{ArrowUp}');
    expect(list[0]).toHaveFocus();

    // вверх с первой — на последнюю
    await user.keyboard('{ArrowUp}');
    expect(list[list.length - 1]).toHaveFocus();
  });

  it('Enter на заголовке раскрывает карточку — нативно, без своего обработчика', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.keyboard('{ArrowDown}');
    await user.keyboard('{Enter}');

    expect(heads()[0]).toHaveAttribute('aria-expanded', 'true');
  });

  it('Esc закрывает обучающий раздел', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: LEARN.openLabel }));
    expect(screen.queryByLabelText(UI.search)).not.toBeInTheDocument();

    await user.keyboard('{Escape}');

    expect(screen.getByLabelText(UI.search)).toBeInTheDocument();
  });

  it('стрелки не перехватываются, когда фокус в слоте карточки', async () => {
    const user = userEvent.setup();
    render(<App />);

    // раскрываем промт со слотом и встаём в поле
    await user.click(heads()[1]);
    const slot = screen.getAllByRole('textbox').find((el) => el.classList.contains('slot'))!;
    await user.click(slot);

    await user.keyboard('{ArrowDown}');

    expect(slot).toHaveFocus();
  });
});

describe('переключатель темы', () => {
  it('клик меняет data-theme на <html>', async () => {
    const user = userEvent.setup();
    render(<App />);

    const before = document.documentElement.dataset.theme;
    const themeButton = screen.getByRole('button', {
      name: before === 'dark' ? UI.themeLight : UI.themeDark,
    });

    await user.click(themeButton);

    expect(document.documentElement.dataset.theme).not.toBe(before);
  });
});
