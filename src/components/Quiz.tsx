import { CircleCheck, ListChecks, RotateCcw } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { PublishedId } from '../content/catalog';
import type { Question } from '../content/types';
import { recordQuiz, useProgress } from '../domain/progress-store';

export function Quiz({ id, questions }: { id: PublishedId; questions: Question[] }) {
  const { progress } = useProgress();
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<number | null>(null);
  const latest = progress.lessons[id]?.quiz;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (Object.keys(answers).length !== questions.length) return;
    const correct = questions.filter(({ answer }, index) => answer === answers[index]).length;
    recordQuiz(id, correct, questions.length);
    setResult(correct);
  }

  return (
    <form className="quiz" onSubmit={submit}>
      {latest && <p className="last-quiz"><ListChecks size={16} /> 最近测验 {latest.correct}/{latest.total}</p>}
      {questions.map(({ prompt, choices, answer, explanation }, index) => (
        <fieldset key={prompt}>
          <legend>{index + 1}. {prompt}</legend>
          {choices.map((choice, option) => (
            <label className={'quiz-choice ' + (result !== null && option === answer ? 'correct' : '')} key={choice}>
              <input type="radio" name={id + '-question-' + index} value={option} required
                checked={answers[index] === option} disabled={result !== null}
                onChange={() => setAnswers({ ...answers, [index]: option })} />
              <span>{choice}</span>
            </label>
          ))}
          {result !== null && <div className="explanation">
            <strong>{answers[index] === answer ? '回答正确' : '本题需复习'}</strong>
            <p>{explanation}</p>
          </div>}
        </fieldset>
      ))}
      <div className="quiz-actions">
        {result === null ? <button className="button button-primary" type="submit">提交答案</button>
          : <button className="button" type="button" onClick={() => { setAnswers({}); setResult(null); }}>
            <RotateCcw size={16} /> 再做一次
          </button>}
        {result !== null && <span className="quiz-result" role="status"><CircleCheck size={17} /> 本次答对 {result}/{questions.length}</span>}
      </div>
    </form>
  );
}
