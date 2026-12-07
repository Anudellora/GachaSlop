import type { Game } from '../api/types';

const hosts = new Set([
  'webstatic-sea.hoyoverse.com',
  'webstatic-sea.mihoyo.com',
  'public-operation-hk4e-sg.hoyoverse.com',
  'public-operation-hkrpg-sg.hoyoverse.com',
  'public-operation-nap-sg.hoyoverse.com',
]);
const markers = {
  genshin: /hk4e|e20190909gacha|gacha_info/,
  hsr: /hkrpg|e20211215gacha/,
  zzz: /nap_|operation-nap-|nap\/|e20230428gacha/,
};

// Read only URL-shaped ASCII sequences; never send or persist cache contents.
export function extractHistoryURL(text: string, game: Game): string {
  const matches = text.match(/https:\/\/[^\s\x00-\x20\x7f-\uffff<>"'\\]{1,32000}/g) ?? [];
  for (const raw of matches.reverse()) {
    try {
      const url = new URL(raw.replaceAll('&amp;', '&'));
      if (url.username || url.password || url.port) continue;
      if (game === 'wuwa') {
        if (!/^aki-gm-resources(?:-oversea)?\.aki-game\.(net|com)$/.test(url.hostname)) continue;
        const params = new URLSearchParams(
          url.hash.includes('?') ? url.hash.split('?')[1] : url.search,
        );
        if (['svr_id', 'player_id', 'record_id'].every((key) => params.get(key))) return url.href;
      } else {
        if (!hosts.has(url.hostname) || !url.searchParams.get('authkey')) continue;
        const identity = url.hostname + url.pathname + ' ' + url.searchParams.get('game_biz');
        if (markers[game].test(identity) && !url.searchParams.get('game_biz')?.endsWith('_cn'))
          return url.href;
      }
    } catch {
      /* Binary cache records may contain truncated URLs. */
    }
  }
  return '';
}

// WuWa's byte obfuscation uses different XOR masks for odd/even encoded bytes.
// Format reference: https://github.com/wuwatracker/wuwatracker/blob/main/import.ps1
export function extractHistoryBytes(data: ArrayBuffer, game: Game): string {
  const decoder = new TextDecoder();
  const plain = extractHistoryURL(decoder.decode(data), game);
  if (plain || game !== 'wuwa') return plain;
  const decoded = Uint8Array.from(new Uint8Array(data), (byte) => byte ^ (byte % 2 ? 165 : 239));
  return extractHistoryURL(decoder.decode(decoded), game);
}
export async function readHistoryFiles(files: File[], game: Game): Promise<string> {
  const candidates = files.filter((file) =>
    game === 'wuwa'
      ? /^Client(?:[.-].*)?\.log$/i.test(file.name)
      : /^(data_\d+|f_[0-9a-f]+)$/i.test(file.name),
  );
  if (!candidates.length)
    throw new Error(
      game === 'wuwa'
        ? 'Выберите Client.log из Client → Saved → Logs.'
        : 'В выбранной папке нет файлов кеша. Выберите webCaches или файл data_2 внутри Cache → Cache_Data.',
    );
  candidates.sort((a, b) => b.lastModified - a.lastModified);
  let bytes = 0;
  let unreadable = false;
  for (const file of candidates) {
    // Scan recent files and their tails first, with overlap for boundary-spanning URLs.
    for (let end = file.size; end > 0;) {
      const start = Math.max(0, end - 4 * 1024 * 1024);
      bytes += end - start;
      if (bytes > 256 * 1024 * 1024)
        throw new Error('Кеш слишком большой. Выберите data_2 из самой новой папки Cache_Data.');
      try {
        const data = await file.slice(start, end).arrayBuffer();
        const found = extractHistoryBytes(data, game);
        if (found) return found;
      } catch {
        unreadable = true;
        break;
      }
      if (start === 0) break;
      end = start + 32768;
    }
  }
  throw new Error(
    unreadable
      ? 'Не удалось прочитать файл. Скопируйте кеш или журнал в другую папку и выберите копию.'
      : 'Ссылка не найдена. Откройте историю нужного аккаунта в игре, дождитесь записей и выберите свежий кеш или журнал снова. Для HoYo поддерживаются global-серверы.',
  );
}
