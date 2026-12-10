import { useSyncExternalStore } from 'react';
import {
  makeStationFrame, reportSamples, stationFaults, type FrameRecipe, type FrameTicket, type StationFault,
} from './inspection-station.ts';
import { matchScenes, patternOrigins } from './pmalign-practice.ts';

const storageKey = 'visionpro-engineering-lab:inspection-station:v1';
type StationStep = 'input' | 'fixture' | 'caliper';
interface StationState {
  current: FrameTicket;
  previous: FrameTicket | null;
  fault: StationFault;
  step: StationStep;
}

const initialState: StationState = {
  current: { id: 101, recipe: { kind: 'sample', sample: 'moved' } },
  previous: { id: 100, recipe: { kind: 'sample', sample: 'reference' } },
  fault: 'none',
  step: 'input',
};

function isChoice(value: unknown, options: object) {
  return typeof value === 'string' && Object.hasOwn(options, value);
}

function isTicket(value: unknown): value is FrameTicket {
  if (typeof value !== 'object' || value === null) return false;
  const { id, recipe } = value as Partial<FrameTicket>;
  if (!Number.isSafeInteger(id) || id === undefined || id < 100 || !recipe || typeof recipe !== 'object') return false;
  if (recipe.kind === 'sample') return isChoice(recipe.sample, reportSamples);
  if (recipe.kind !== 'lesson05' || !isChoice(recipe.scene, matchScenes) || !isChoice(recipe.origin, patternOrigins)
    || (recipe.space !== 'pixel' && recipe.space !== 'metric')) return false;
  const { accepted } = recipe;
  return accepted === null || (accepted != null
    && [accepted.x, accepted.y, accepted.degrees, accepted.radians, accepted.score].every(Number.isFinite));
}

function readStation(): StationState {
  try {
    const saved = sessionStorage.getItem(storageKey);
    if (saved) {
      const value = JSON.parse(saved) as Partial<StationState>;
      const { current, previous, fault, step } = value;
      if (isTicket(current) && (previous === null || (isTicket(previous) && previous.id < current.id))
        && fault && isChoice(fault, stationFaults) && (step === 'input' || step === 'fixture' || step === 'caliper')) {
        return { current, previous, fault, step };
      }
    }
  } catch { /* Use the demo frame when stored session data is unavailable. */ }
  return initialState;
}

let state = readStation();
const listeners = new Set<() => void>();

function publish(next: StationState) {
  state = next;
  try { sessionStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* Keep the current tab usable. */ }
  listeners.forEach((listener) => listener());
}

export function captureStationFrame(recipe: FrameRecipe) {
  const previous = makeStationFrame(state.current).pose ? state.current : state.previous;
  publish({ current: { id: state.current.id + 1, recipe }, previous, fault: 'none', step: 'input' });
}

export function setStationFault(fault: StationFault) {
  publish({ ...state, fault, step: 'input' });
}

export function setStationStep(step: StationStep) {
  publish({ ...state, step });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useStation() {
  return useSyncExternalStore(subscribe, () => state);
}
