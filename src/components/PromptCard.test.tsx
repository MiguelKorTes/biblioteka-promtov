import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ComponentProps } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PromptCard, { preview } from './PromptCard';
import { loadFills } from '../lib/storage';
import type { Prompt } from '../lib/types';

type CardProps = ComponentProps<typeof PromptCard>;

/** Дефолты, чтобы новый проп карточки не ломал каждый тест в файле */
const renderCard = (props: Partial<CardProps> & Pick<CardProps, 'p'>) =>
  render(
    <PromptCard open={false} onToggle={() => {}} fav={false} onToggleFav={() => {}} {...props} />,
  );

const withSlots: Prompt = {
  id: 'test-slots',
  sdlc: 'build',
  cat: 'Implement',
  roles: [],
  title: 'Тестовый промт со слотами',
  prompt: 'сделай {task} в файле {file}',
  slots: { task: 'рефакторинг', file: 'src/app.ts' },
  teaches: 'объяснение приёма',
  src: 'workflows',
};

const withoutSlots: Prompt = {
  id: 'test-no-slots',
  sdlc: 'build',
  cat: 'Implement',
  roles: [],
  title: 'Промт без слотов',
  prompt: 'просто статичный текст промта без плейсхолдеров',
  teaches: 'объяснение приёма',
  src: 'workflows',
};

beforeEach(() => {
  localStorage.clear();
});

describe('свёрнутая карточка', () => {
  it('показывает заголовок и превью с подставленными примерами слотов, тело скрыто', () => {
    renderCard({ p: withSlots, open: false, onToggle: () => {} });

    expect(screen.getByText(withSlots.title)).toBeInTheDocument();
    expect(screen.getByText(preview(withSlots))).toBeInTheDocument();
    expect(screen.getByText('сделай рефакторинг в файле src/app.ts')).toBeInTheDocument();
    expect(screen.queryByText(UI_WHY_WORKS(withSlots))).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });
});

// Небольшой помощник, чтобы не хардкодить текст teaches в двух местах
function UI_WHY_WORKS(p: Prompt) {
  return p.teaches;
}

describe('раскрытая карточка', () => {
  it('рендерит input.slot на месте каждого {слота} с aria-label и placeholder из примера', () => {
    renderCard({ p: withSlots, open: true, onToggle: () => {} });

    const taskInput = screen.getByRole('textbox', { name: 'task' });
    const fileInput = screen.getByRole('textbox', { name: 'file' });

    expect(taskInput).toHaveClass('slot');
    expect(taskInput).toHaveAttribute('placeholder', 'рефакторинг');
    expect(fileInput).toHaveAttribute('placeholder', 'src/app.ts');
  });

  it('печать в инпуте слота отражается в его значении', async () => {
    const user = userEvent.setup();
    renderCard({ p: withSlots, open: true, onToggle: () => {} });

    const taskInput = screen.getByRole('textbox', { name: 'task' });
    await user.clear(taskInput);
    await user.type(taskInput, 'починку бага');

    expect(taskInput).toHaveValue('починку бага');
  });

  it('промт без slots рендерит обычный текст без инпутов', () => {
    renderCard({ p: withoutSlots, open: true, onToggle: () => {} });

    expect(screen.getByText(withoutSlots.prompt)).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('заполненные значения слотов сохраняются в localStorage', async () => {
    const user = userEvent.setup();
    renderCard({ p: withSlots, open: true, onToggle: () => {} });

    const taskInput = screen.getByRole('textbox', { name: 'task' });
    await user.clear(taskInput);
    await user.type(taskInput, 'миграцию базы');

    expect(loadFills(withSlots.id)).toEqual({ task: 'миграцию базы' });
  });
});

describe('копирование собранного текста', () => {
  it('после заполнения слотов в буфер попадает текст с введёнными значениями', async () => {
    const user = userEvent.setup();
    renderCard({ p: withSlots, open: true, onToggle: () => {} });

    const taskInput = screen.getByRole('textbox', { name: 'task' });
    const fileInput = screen.getByRole('textbox', { name: 'file' });
    await user.clear(taskInput);
    await user.type(taskInput, 'рефакторинг очереди');
    await user.clear(fileInput);
    await user.type(fileInput, 'src/queue.ts');

    await user.click(screen.getByRole('button', { name: 'Копировать' }));

    const clipboardText = await navigator.clipboard.readText();
    expect(clipboardText).toBe('сделай рефакторинг очереди в файле src/queue.ts');
  });

  it('незаполненный слот при копировании берёт пример-подсказку из slots (fillOf), а не имя ключа', async () => {
    const user = userEvent.setup();
    renderCard({ p: withSlots, open: true, onToggle: () => {} });

    await user.click(screen.getByRole('button', { name: 'Копировать' }));

    const clipboardText = await navigator.clipboard.readText();
    // fillOf() без ввода = p.slots?.[k] (пример), поэтому copy не деградирует до имени ключа
    expect(clipboardText).toBe('сделай рефакторинг в файле src/app.ts');
  });

  it('слот, явно очищенный пользователем до пустой строки, в собранном тексте заменяется на имя слота', async () => {
    const user = userEvent.setup();
    renderCard({ p: withSlots, open: true, onToggle: () => {} });

    const taskInput = screen.getByRole('textbox', { name: 'task' });
    await user.clear(taskInput);
    // taskInput теперь пустая строка (не undefined) — fillOf вернёт '', assemble возьмёт fillOf(k) || k
    await user.click(screen.getByRole('button', { name: 'Копировать' }));

    const clipboardText = await navigator.clipboard.readText();
    expect(clipboardText).toBe('сделай task в файле src/app.ts');
  });
});

describe('переключение открыт/закрыт', () => {
  it('клик по шапке карточки вызывает onToggle', async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    renderCard({ p: withSlots, open: false, onToggle: onToggle });

    await user.click(screen.getByRole('button', { name: withSlots.title }));

    expect(onToggle).toHaveBeenCalledTimes(1);
  });
});

describe('звезда «Избранное»', () => {
  it('показывает состояние через aria-pressed и подпись', () => {
    const { rerender } = renderCard({ p: withSlots, fav: false });
    expect(screen.getByRole('button', { name: 'В избранное' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );

    rerender(
      <PromptCard p={withSlots} open={false} onToggle={() => {}} fav={true} onToggleFav={() => {}} />,
    );
    expect(screen.getByRole('button', { name: 'Убрать из избранного' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('клик по звезде вызывает onToggleFav и НЕ раскрывает карточку', async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    const onToggleFav = vi.fn();
    renderCard({ p: withSlots, onToggle, onToggleFav });

    await user.click(screen.getByRole('button', { name: 'В избранное' }));

    expect(onToggleFav).toHaveBeenCalledTimes(1);
    expect(onToggle).not.toHaveBeenCalled();
  });
});
