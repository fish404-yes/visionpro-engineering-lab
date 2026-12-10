import type { PublishedId } from './catalog';
import type { LessonContent } from './types';
import { lesson01 } from './lesson-01';
import { lesson02 } from './lesson-02';
import { lesson03 } from './lesson-03';

export const lessons: Record<PublishedId, LessonContent> = {
  '01': lesson01,
  '02': lesson02,
  '03': lesson03,
};
