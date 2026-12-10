import { ArrowRight, Workflow } from 'lucide-react';
import { useState } from 'react';
import type { DiagramStep } from '../content/types';

export function StepDiagram({ title, steps }: { title: string; steps: DiagramStep[] }) {
  const [active, setActive] = useState(0);

  return (
    <figure className="step-figure">
      <figcaption><Workflow size={17} aria-hidden="true" /> {title}</figcaption>
      <div className="step-map">
        {steps.map(({ title, detail }, index) => (
          <div className="step-item" key={title}>
            <button type="button" aria-pressed={active === index} className="step-node" onClick={() => setActive(index)}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              <strong>{title}</strong><code>{detail}</code>
            </button>
            {index < steps.length - 1 && <ArrowRight className="step-arrow" size={16} aria-hidden="true" />}
          </div>
        ))}
      </div>
      <p aria-live="polite">{steps[active].description}</p>
    </figure>
  );
}
