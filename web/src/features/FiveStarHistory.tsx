import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import type { FiveStarDrop, Game } from '../api/types';
import { useCollection } from '../components/CollectionContext';
import { Panel, ErrorNotice, Loading, Button } from '../components/ui';
import { poolNames, pullDate, rarityLabel } from '../lib/format';
import icons from '../data/item-icons.json';

const baseGroups: Record<Game, [string, string][]> = {
  genshin: [
    ['genshin:301', 'Баннер персонажа'],
    ['genshin:302', 'Баннер оружия'],
    ['genshin:200', 'Стандартный баннер'],
  ],
  hsr: [
    ['hsr:11', 'Баннер персонажа'],
    ['hsr:12', 'Баннер светового конуса'],
    ['hsr:1', 'Стандартный баннер'],
  ],
  zzz: [
    ['zzz:2', 'Баннер персонажа'],
    ['zzz:3', 'Баннер амплификатора'],
    ['zzz:1', 'Стандартный баннер'],
  ],
  wuwa: [
    ['wuwa:1', 'Баннер персонажа'],
    ['wuwa:2', 'Баннер оружия'],
    ['wuwa:3', 'Стандартный персонаж'],
    ['wuwa:4', 'Стандартное оружие'],
  ],
};

export function FiveStarHistory() {
  const { account, game } = useCollection();
  const query = useQuery({
    queryKey: ['five-stars', account?.id],
    queryFn: ({ signal }) => api.fiveStars(account!.id, signal),
    enabled: !!account,
  });
  if (query.isPending) return <Loading />;
  if (query.isError) return <ErrorNotice error={query.error} retry={() => void query.refetch()} />;
  const groups = [...baseGroups[game]];
  for (const item of query.data.items)
    if (!groups.some(([id]) => id === item.pity_group)) {
      const extra: Record<string, string> = {
        'hsr:21': 'Баннер персонажа · дополнительный',
        'hsr:22': 'Баннер светового конуса · дополнительный',
      };
      groups.push([item.pity_group, extra[item.pity_group] ?? poolNames[item.pool_family]]);
    }
  return (
    <section className="five-star-history" aria-label="История редких выпадений">
      <div className="section-heading">
        <h2>Ваши выпадения {rarityLabel(game, 5)}</h2>
        <span className="muted">{query.data.items.length} в истории</span>
      </div>
      <p className="muted">
        Справа — число круток до выпадения, включая саму награду. Счётчики баннеров считаются
        отдельно.
      </p>
      <div className="five-star-grid">
        {groups.map(([id, title]) => (
          <DropGroup
            key={`${account?.id}:${id}`}
            title={title}
            game={game}
            items={query.data.items.filter((item) => item.pity_group === id)}
          />
        ))}
      </div>
      <p className="footnote">
        ≥ — начало истории отсутствует. ≈ — порядок старых круток WuWa с одинаковым временем
        неизвестен; повторный импорт уточнит доступные записи. В общем стандартном баннере персонажи
        и оружие используют один счётчик.
      </p>
    </section>
  );
}

function DropGroup({ title, game, items }: { title: string; game: Game; items: FiveStarDrop[] }) {
  const [limit, setLimit] = useState(8);
  return (
    <Panel className="drop-group">
      <div className="section-heading">
        <h3>{title}</h3>
        <span className="drop-total">{items.length}</span>
      </div>
      {items.length ? (
        <ul className="drop-list">
          {items.slice(0, limit).map((item) => (
            <li key={item.id}>
              <DropIcon game={game} item={item} />
              <div className="drop-details">
                <strong>{item.name}</strong>
                <small>{pullDate(item.pulled_at)}</small>
              </div>
              <div
                className="drop-count"
                title={
                  item.certainty === 'at_least'
                    ? 'Нижняя граница: предыдущего выпадения нет в истории'
                    : item.certainty === 'estimated'
                      ? 'Приблизительно: порядок внутри десятки неизвестен'
                      : 'Круток с предыдущего выпадения'
                }
              >
                <strong>
                  {item.certainty === 'at_least'
                    ? '≥ '
                    : item.certainty === 'estimated'
                      ? '≈ '
                      : ''}
                  {item.pull_count}
                </strong>
                <small>круток</small>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="drop-empty">
          В сохранённой истории пока нет выпадений {rarityLabel(game, 5)}.
        </p>
      )}
      {items.length > limit && (
        <Button variant="quiet" onClick={() => setLimit(limit + 20)}>
          Показать ещё
        </Button>
      )}
    </Panel>
  );
}

function DropIcon({ game, item }: { game: Game; item: FiveStarDrop }) {
  const [failed, setFailed] = useState(false);
  const catalog: Record<string, string> = icons[game];
  const src =
    catalog[item.item_id ?? ''] || catalog[item.name.replace(/[^a-z0-9]/gi, '').toLowerCase()];
  return (
    <span className="drop-icon">
      {src && !failed ? (
        <img
          src={src}
          alt={item.name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        <span title="Иконка недоступна">{item.name.slice(0, 2)}</span>
      )}
    </span>
  );
}
