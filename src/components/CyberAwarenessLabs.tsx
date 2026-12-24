import { useMemo, useState } from 'react';
import { PHISHING_CASES } from '../data/clubData';

const COMMON_WEAK = [
  'password',
  '123456',
  'qwerty',
  'admin',
  'swept',
  'kshs',
  'kallamino',
  'tigray',
  'letmein',
  'welcome',
];

function evaluatePassword(pw: string) {
  if (!pw) {
    return {
      score: 0,
      text: 'Enter a sample password or passphrase to test (never type a real password).',
      color: '#64748b',
      tips: [] as string[],
    };
  }

  let pool = 0;
  if (/[a-z]/.test(pw)) pool += 26;
  if (/[A-Z]/.test(pw)) pool += 26;
  if (/[0-9]/.test(pw)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(pw)) pool += 32;
  const entropy = Math.round(pw.length * Math.log2(pool || 1));

  const tips: string[] = [];
  if (pw.length < 12) tips.push('Use at least 12 characters (a 4-word passphrase works great).');
  if (!/[A-Z]/.test(pw)) tips.push('Add uppercase letters.');
  if (!/[a-z]/.test(pw)) tips.push('Add lowercase letters.');
  if (!/[0-9]/.test(pw)) tips.push('Include at least one number.');
  if (!/[^a-zA-Z0-9]/.test(pw)) tips.push('Include a symbol such as !, #, or -.');
  const lower = pw.toLowerCase();
  const matched = COMMON_WEAK.find((w) => lower.includes(w));
  if (matched) tips.push(`Avoid predictable club or common words like "${matched}".`);
  if (/(.)\1{2,}/.test(pw)) tips.push('Avoid repeating the same character 3+ times.');

  const penalty = matched ? 24 : 0;
  const effective = Math.max(0, Math.min(100, Math.round((entropy / 85) * 100) - penalty));
  let rating = 'Very Weak';
  let color = '#f87171';
  if (effective >= 80 && pw.length >= 12) {
    rating = 'Strong';
    color = '#34d399';
  } else if (effective >= 60) {
    rating = 'Good';
    color = '#38bdf8';
  } else if (effective >= 35) {
    rating = 'Moderate';
    color = '#fbbf24';
  }

  return {
    score: effective,
    text: `${rating} — ~${entropy} bits of entropy (${pw.length} chars).`,
    color,
    tips,
  };
}

export default function CyberAwarenessLabs() {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [quizIndex, setQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [answered, setAnswered] = useState<null | { correct: boolean; explain: string }>(null);

  const pwResult = useMemo(() => evaluatePassword(password), [password]);
  const currentCase = PHISHING_CASES[quizIndex];

  function handleAnswer(chosePhish: boolean) {
    if (answered) return;
    const correct = chosePhish === currentCase.isPhish;
    if (correct) setQuizScore((s) => s + 1);
    setAnswered({ correct, explain: currentCase.explain });
  }

  function handleNext() {
    if (quizIndex < PHISHING_CASES.length - 1) {
      setQuizIndex((i) => i + 1);
    } else {
      setQuizIndex(0);
      setQuizScore(0);
    }
    setAnswered(null);
  }

  return (
    <div className="lab-box">
      <div className="lab-title">
        <h4>Interactive Awareness A: Password &amp; Passphrase Strength Checker</h4>
        <span className="tag tag-ok">100% Client-Side • Never Leaves Browser</span>
      </div>
      <p style={{ fontSize: '0.88rem' }}>
        Type an <strong>example</strong> password below (never enter a real password) to explore how
        length and variety improve entropy:
      </p>
      <div style={{ display: 'flex', gap: '0.6rem' }}>
        <input
          id="pw-input"
          className="input"
          type={showPassword ? 'text' : 'password'}
          placeholder="Try: Swept123 vs. Blue!River#Kaleb49"
          autoComplete="off"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setShowPassword((v) => !v)}
        >
          {showPassword ? 'Hide' : 'Show'}
        </button>
      </div>
      <div className="strength-meter">
        <div
          className="strength-fill"
          style={{ width: `${pwResult.score}%`, background: pwResult.color }}
        />
      </div>
      <p style={{ fontSize: '0.88rem', color: 'var(--text-primary)', marginBottom: '0.4rem' }}>
        {pwResult.text}
      </p>
      {pwResult.tips.length > 0 && (
        <ul className="clean-list" style={{ fontSize: '0.84rem' }}>
          {pwResult.tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      )}

      <div className="quiz-card">
        <div className="lab-title" style={{ marginBottom: '0.4rem' }}>
          <h4>Interactive Awareness B: Phishing Spotter Challenge</h4>
          <span className="tag">
            Score: {quizScore} / {PHISHING_CASES.length}
          </span>
        </div>
        <div className="quiz-email">
          <div className="meta">
            Scenario {quizIndex + 1} of {PHISHING_CASES.length} • From: {currentCase.from}
          </div>
          <strong style={{ display: 'block', color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
            {currentCase.subject}
          </strong>
          <p style={{ margin: 0 }}>{currentCase.body}</p>
        </div>
        <div className="quiz-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={answered !== null}
            onClick={() => handleAnswer(true)}
          >
            Flag as Phishing
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={answered !== null}
            onClick={() => handleAnswer(false)}
          >
            Mark as Legitimate
          </button>
          {answered !== null && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleNext}
            >
              {quizIndex < PHISHING_CASES.length - 1 ? 'Next Scenario' : 'Restart Quiz'}
            </button>
          )}
        </div>
        {answered !== null && (
          <div className={`feedback ${answered.correct ? 'ok' : 'bad'}`}>
            {answered.correct ? 'Correct — ' : 'Not quite — '}
            {answered.explain}
          </div>
        )}
      </div>
    </div>
  );
}
