# Навигация по проекту

Куда смотреть, когда нужно…

| Задача | Файл(ы) |
|---|---|
| Добавить/править промт | `src/data/prompts.ru.json` + шаблон `templates/prompt.template.json` |
| Поменять текст интерфейса | `src/lib/labels.ru.ts` |
| Поменять русские названия фаз/категорий/тегов | `src/lib/labels.ru.ts` (`PHASES`, `CATS`, `TAG_LABELS`) |
| Добавить категорию или роль | `src/lib/types.ts` → `src/lib/labels.ru.ts` |
| Логика поиска/фильтров/группировки | `src/App.tsx` |
| Карточка, слоты, копирование | `src/components/PromptCard.tsx` |
| Цвета и темы | `src/styles/tokens.css` (токены, не править) + `src/styles/app.css` |
| Правила дизайна | `docs/DESIGN.md` |
| Шаблоны для заполнения | `templates/` |
| Проверить офлайн-запуск | `bash scripts/check-offline.sh` |

## Структура

```
biblioteka-promtov/
├── index.html                  # точка входа Vite
├── src/
│   ├── main.tsx                # монтирование React
│   ├── App.tsx                 # поиск, теги, группы, тема
│   ├── components/
│   │   └── PromptCard.tsx      # карточка промта со слотами
│   ├── data/
│   │   └── prompts.ru.json     # ВЕСЬ контент библиотеки
│   ├── lib/
│   │   ├── types.ts            # типы данных
│   │   └── labels.ru.ts        # все строки UI
│   └── styles/
│       ├── tokens.css          # дизайн-токены Anthropic
│       └── app.css             # стили компонентов
├── templates/                  # шаблон промта + правила заполнения
├── docs/                       # архитектура, инфраструктура, дизайн
└── scripts/check-offline.sh    # сторож офлайн-запуска сборки
```
