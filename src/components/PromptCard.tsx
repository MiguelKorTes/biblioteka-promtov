import { useState } from 'react';
import type { Prompt } from '../lib/types';
import { UI, NEEDS_LABELS, PASTE_LABELS, SOURCE_LABELS } from '../lib/labels.ru';
import { loadFills, saveFill } from '../lib/storage';

/** Подставляет примеры слотов в текст — для свёрнутого превью */
export function preview(p: Prompt): string {
  return p.prompt.replace(/\{(\w+)\}/g, (_, k) => p.slots?.[k] ?? k);
}

interface Props {
  p: Prompt;
  open: boolean;
  onToggle: () => void;
  fav: boolean;
  onToggleFav: () => void;
}

export default function PromptCard({ p, open, onToggle, fav, onToggleFav }: Props) {
  const [fills, setFills] = useState<Record<string, string>>(() => loadFills(p.id));
  const [copied, setCopied] = useState(false);

  const updateFill = (k: string, value: string) => {
    setFills((f) => ({ ...f, [k]: value }));
    saveFill(p.id, k, value);
  };

  const fillOf = (k: string) => fills[k] ?? p.slots?.[k] ?? '';
  const assemble = () => p.prompt.replace(/\{(\w+)\}/g, (_, k) => fillOf(k) || k);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(assemble());
    } catch {
      const ta = document.createElement('textarea');
      ta.value = assemble();
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  // Текст промта: обычные куски + инпуты на месте {слотов}
  const body = p.slots ? (
    <code>
      {p.prompt.split(/(\{\w+\})/g).map((part, i) => {
        const m = part.match(/^\{(\w+)\}$/);
        if (!m) return <span key={i}>{part}</span>;
        const k = m[1];
        const val = fillOf(k);
        return (
          <input
            key={i}
            type="text"
            className="slot"
            value={val}
            placeholder={p.slots?.[k] ?? k}
            aria-label={k}
            style={{ width: `${(val || p.slots?.[k] || k).length + 3}ch` }}
            onChange={(e) => updateFill(k, e.target.value)}
            onFocus={(e) => e.target.select()}
            onClick={(e) => e.stopPropagation()}
          />
        );
      })}
    </code>
  ) : (
    <code>{p.prompt}</code>
  );

  return (
    <div className={'card' + (open ? ' open' : '')}>
      {/* Звезда — отдельная кнопка рядом с заголовком: вложить её в .card-head нельзя,
          это button, а кнопка внутри кнопки ломает разметку и обход с клавиатуры. */}
      <div className="card-top">
        <button type="button" className="card-head" onClick={onToggle} aria-expanded={open}>
          <span className="card-title">{p.title}</span>
          {!!p.startN && (
            <span className="chip">
              {UI.startBadge} · {p.startN}
            </span>
          )}
        </button>
        <button
          type="button"
          className={'fav-btn' + (fav ? ' on' : '')}
          onClick={onToggleFav}
          aria-pressed={fav}
          aria-label={fav ? UI.favRemove : UI.favAdd}
          title={fav ? UI.favRemove : UI.favAdd}
        >
          {fav ? '★' : '☆'}
        </button>
      </div>
      {!open && <code className="card-preview">{preview(p)}</code>}
      {open && (
        <div className="card-body">
          {p.needs && (
            <div className="hint">
              <strong>{UI.needsLabel}:</strong> {NEEDS_LABELS[p.needs]}
            </div>
          )}
          {p.paste && <div className="hint">{PASTE_LABELS[p.paste]}</div>}
          {p.slots && (
            <div className="hint">
              {UI.hintBefore} <span className="hint-chip">{UI.hintChip}</span> {UI.hintAfter}
            </div>
          )}
          <div className="prompt-box">
            <span className="caret">❯</span>
            {body}
            <button type="button" className="copy-btn" onClick={copy}>
              {copied ? UI.copied : UI.copy}
            </button>
          </div>
          <div className="label">{UI.whyWorks}</div>
          <div className="teaches">{p.teaches}</div>
          {SOURCE_LABELS[p.src] && (
            <div className="hint" style={{ marginTop: 14 }}>
              {UI.from} {SOURCE_LABELS[p.src]}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
