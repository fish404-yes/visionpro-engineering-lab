import type { SourceId } from './sources';

export type CodeLine = readonly [code: string, explanation: string];
export interface CodeExample {
  title: string;
  category: string;
  setup: string;
  lines: readonly CodeLine[];
  flow: string[];
  errors: string[];
}

export interface DiagramStep {
  title: string;
  detail: string;
  description: string;
}

export interface Question {
  prompt: string;
  choices: string[];
  answer: number;
  explanation: string;
}

export interface LessonContent {
  objectives: string[];
  principle: { title: string; text: string }[];
  formula?: string;
  diagram: { title: string; steps: DiagramStep[] };
  setup: { title: string; text: string }[];
  snippet: CodeExample;
  extraSnippets?: CodeExample[];
  pitfalls: { title: string; text: string }[];
  exercise: { task: string; checks: string[]; simulator?: 'caliper-replay' | 'pmalign-practice' | 'fixture-practice' | 'inspection-station' | 'calibration-station' | 'single-pick' | 'dual-mark' | 'rotation-compensation' | 'nine-point-calibration' | 'eye-in-hand' | 'bond-alignment' | 'inspection-cycle' | 'height-map' | 'reference-plane' };
  quiz: Question[];
  sources: SourceId[];
}
