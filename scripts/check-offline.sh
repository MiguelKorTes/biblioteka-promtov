#!/usr/bin/env bash
# Сторож офлайн-запуска: dist/index.html должен открываться двойным кликом.
#
# Что стережём: Vite по умолчанию подключает точку входа как
# <script type="module" crossorigin src="./assets/…">. По file:// origin равен
# null, браузер блокирует загрузку внешнего ES-модуля по CORS, React не
# монтируется — страница пустая. vite-plugin-singlefile инлайнит скрипт и
# стили в index.html; inline-модуль по file:// исполняется.
#
# Регрессия возможна тихо: сборка зелёная, тесты зелёные, а двойной клик даёт
# пустую страницу. Поэтому проверка отдельная.
#
# Использование: bash scripts/check-offline.sh   (сам собирает, если нет dist)

set -euo pipefail
cd "$(dirname "$0")/.."

DIST="dist/index.html"
fail() { echo "✗ $1" >&2; exit 1; }

[ -f "$DIST" ] || { echo "dist/ нет — собираю…"; npm run build >/dev/null 2>&1 || fail "npm run build упал"; }

echo "=== 1. Структура сборки ==="

# Внешние ассеты = потенциальный CORS-блок по file://.
if grep -qE '<script[^>]+src="\./assets/' "$DIST"; then
  fail "в index.html внешний <script src=\"./assets/…\"> — по file:// он не загрузится (CORS). Проверь viteSingleFile() в vite.config.ts"
fi
if grep -qE '<link[^>]+rel="stylesheet"[^>]+href="\./assets/' "$DIST"; then
  fail "в index.html внешний <link rel=stylesheet href=\"./assets/…\"> — стили по file:// не подтянутся"
fi

stray=$(find dist -type f ! -name 'index.html' | head -5)
[ -z "$stray" ] || fail "в dist/ есть файлы кроме index.html — сборка перестала быть однофайловой:"$'\n'"$stray"

echo "  ✓ dist/ — один index.html, внешних ассетов нет ($(wc -c <"$DIST") байт)"

echo "=== 2. Рендер по file:// ==="

BROWSER=""
for b in google-chrome chromium chromium-browser; do
  command -v "$b" >/dev/null 2>&1 && { BROWSER="$b"; break; }
done

if [ -z "$BROWSER" ]; then
  # На машине разработчика браузера может не быть — деградируем до структурной проверки.
  # В CI (переменную ставит GitHub Actions) молча пропустить нельзя: это была бы
  # ложная зелёность, ровно та, ради которой скрипт и написан.
  if [ -n "${CI:-}" ]; then
    fail "Chrome/Chromium не найден на CI-раннере — рендер по file:// не проверен. Молча пропускать нельзя."
  fi
  echo "  ⚠ Chrome/Chromium не найден — рендер-проверка пропущена (структурная прошла)."
  echo "  Проверь вручную: открой dist/index.html двойным кликом, должны быть видны карточки."
  exit 0
fi

DOM=$(mktemp)
trap 'rm -f "$DOM"' EXIT
"$BROWSER" --headless --disable-gpu --no-sandbox --virtual-time-budget=8000 \
  --dump-dom "file://$(pwd)/$DIST" >"$DOM" 2>/dev/null || fail "$BROWSER не смог отрисовать страницу"

# Пустой <div id="root"></div> — ровно тот симптом, который мы ловим.
if grep -q '<div id="root"></div>' "$DOM"; then
  fail "по file:// React не смонтировался: #root пуст. Приложение офлайн не открывается."
fi

# grep -o | wc -l, а НЕ grep -oc: при -c флаг -o игнорируется и считаются строки,
# а минифицированный DOM — одна строка, так что -oc всегда даёт 1.
cards=$(grep -o 'class="card' "$DOM" | wc -l)
[ "$cards" -ge 20 ] || fail "по file:// отрисовано карточек: $cards (ожидалось ≥20) — приложение смонтировалось частично"

echo "  ✓ $BROWSER по file://: DOM $(wc -c <"$DOM") байт, карточек — $cards"
echo
echo "✓ Офлайн-запуск работает: dist/index.html открывается двойным кликом."
