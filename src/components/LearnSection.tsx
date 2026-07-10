import { LEARN } from '../lib/labels.ru';

interface Props {
  onBack: () => void;
}

export default function LearnSection({ onBack }: Props) {
  return (
    <div className="learn">
      <button type="button" className="learn-back" onClick={onBack}>
        {LEARN.back}
      </button>
      <h2 className="learn-title">{LEARN.title}</h2>
      <p className="learn-intro">{LEARN.intro}</p>
      <ol className="learn-list">
        {LEARN.patterns.map((p, i) => (
          <li className="learn-item" key={i}>
            <h3 className="learn-item-title">{p.title}</h3>
            <p className="learn-item-body">{p.body}</p>
            <div className="prompt-box">
              <span className="caret">❯</span>
              <code>{p.example}</code>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
