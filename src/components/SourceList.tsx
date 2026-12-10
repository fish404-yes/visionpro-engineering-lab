import { ArrowUpRight, FileText } from 'lucide-react';
import { sourceIds, sources, type SourceId } from '../content/sources';

export function SourceList({ ids = sourceIds }: { ids?: readonly SourceId[] }) {
  return (
    <ul className="source-list">
      {ids.map((id) => {
        const item = sources[id];
        return (
          <li key={id}>
            <FileText size={17} aria-hidden="true" />
            <div>
              <a href={item.url} rel="noreferrer" target="_blank">{item.title} <ArrowUpRight size={14} aria-hidden="true" /></a>
              <p>{item.note}</p>
            </div>
            <span className="version">{item.version}</span>
          </li>
        );
      })}
    </ul>
  );
}
