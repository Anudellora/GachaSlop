import { useEffect, useRef, useState } from 'react';
import type { Game } from '../api/types';
import { readHistoryFiles } from '../lib/historyImport';

const guides: Record<Game, { menu: string; path: string }> = {
  genshin: {
    menu: 'Молитва → История',
    path: 'Genshin Impact game → GenshinImpact_Data → webCaches',
  },
  hsr: { menu: 'Прыжок → Посмотреть детали → История', path: 'Games → StarRail_Data → webCaches' },
  zzz: {
    menu: 'Поиск сигнала → Детали → История поиска',
    path: 'ZenlessZoneZero Game → ZenlessZoneZero_Data → webCaches',
  },
  wuwa: {
    menu: 'Созыв (Convene) → История (Records)',
    path: 'Wuthering Waves Game → Client → Saved → Logs → Client.log',
  },
};

export function LocalHistoryImport({
  game,
  disabled,
  onFound,
}: {
  game: Game;
  disabled: boolean;
  onFound: (url: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const generation = useRef(0);
  useEffect(
    () => () => {
      generation.current++;
    },
    [],
  );
  async function select(files: File[]) {
    const request = ++generation.current;
    setBusy(true);
    setMessage('Читаем выбранные файлы…');
    setFailed(false);
    onFound('');
    try {
      const url = await readHistoryFiles(files, game);
      if (request !== generation.current) return;
      onFound(url);
      setMessage(
        'Ссылка найдена. Проверьте выбранный аккаунт и нажмите «Загрузить историю». Если вы меняли аккаунт, сначала откройте его историю в игре и выберите файлы заново.',
      );
    } catch (error) {
      if (request !== generation.current) return;
      setFailed(true);
      setMessage(error instanceof Error ? error.message : 'Не удалось прочитать файл.');
    } finally {
      if (request === generation.current) setBusy(false);
    }
  }
  const guide = guides[game];
  return (
    <section className="import-help local-import" aria-label="Получить историю из файлов игры">
      <strong>Импорт из файлов игры · Windows</strong>
      <p>
        Внутри игры адрес не показывается. Получим его из {game === 'wuwa' ? 'журнала' : 'кеша'}{' '}
        клиента.
      </p>
      <ol>
        <li>
          Откройте в игре <strong>{guide.menu}</strong> и дождитесь загрузки записей.
        </li>
        <li>
          В лаунчере откройте папку установки игры (настройки → расположение файлов). Перейдите по
          пути:
          <br />
          <code>{guide.path}</code>
        </li>
        <li>
          {game === 'wuwa'
            ? 'Выберите файл Client.log ниже.'
            : 'Выберите папку webCaches ниже. Или откройте в ней самую свежую папку версии → Cache → Cache_Data и выберите data_2. В некоторых версиях Cache находится сразу внутри webCaches.'}
        </li>
      </ol>
      {game !== 'wuwa' && (
        <label className="field">
          Папка webCaches
          <input
            type="file"
            {...{ webkitdirectory: '', directory: '' }}
            disabled={disabled || busy}
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              event.target.value = '';
              if (files.length) void select(files);
            }}
          />
        </label>
      )}
      <label className="field">
        {game === 'wuwa' ? 'Файл Client.log' : 'Или файл data_2'}
        <input
          type="file"
          disabled={disabled || busy}
          onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            event.target.value = '';
            if (files.length) void select(files);
          }}
        />
      </label>
      <p className="footnote">
        Файлы читаются только в этом браузере и не загружаются на сервер. Если игра блокирует файл,
        выберите его копию. На телефоне или консоли этот способ недоступен: откройте тот же аккаунт
        в клиенте Windows.
      </p>
      {message && (
        <p role={failed ? 'alert' : 'status'} className={failed ? 'error-notice' : ''}>
          {message}
        </p>
      )}
    </section>
  );
}
