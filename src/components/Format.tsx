import { Fragment } from 'react';

export function TechText({ text }: { text: string }) {
  return text.split(/(\[\[.+?\]\](?!\]))/g).map((part, index) => (
    part.startsWith('[[') ? <code key={index}>{part.slice(2, -2)}</code> : <Fragment key={index}>{part}</Fragment>
  ));
}
