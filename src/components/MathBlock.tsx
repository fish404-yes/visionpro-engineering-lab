import katex from 'katex';
import 'katex/dist/katex.min.css';

export function MathBlock({ expression }: { expression: string }) {
  const markup = katex.renderToString(expression, { displayMode: true, throwOnError: true, output: 'htmlAndMathml' });
  return <div className="math-block" dangerouslySetInnerHTML={{ __html: markup }} />;
}
