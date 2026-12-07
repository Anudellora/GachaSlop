import { describe, expect, it } from 'vitest';
import { extractHistoryURL, extractHistoryBytes, readHistoryFiles } from './historyImport';

const links = {
  genshin:
    'https://public-operation-hk4e-sg.hoyoverse.com/gacha_info/api/getGachaLog?authkey=TEST%2BKEY&game_biz=hk4e_global',
  hsr: 'https://webstatic-sea.hoyoverse.com/hkrpg/event/e20211215gacha-v2/index.html?authkey=TEST&game_biz=hkrpg_global',
  zzz: 'https://public-operation-nap-sg.hoyoverse.com/common/gacha_record/api/getGachaLog?authkey=TEST&game_biz=nap_global',
  wuwa: 'https://aki-gm-resources-oversea.aki-game.net/aki/gacha/index.html#/record?svr_id=1&player_id=2&record_id=TEST&resources_id=3',
} as const;

describe('local history extraction', () => {
  for (const game of ['genshin', 'hsr', 'zzz', 'wuwa'] as const) {
    it(`extracts ${game} from binary/log delimiters without changing credentials`, () => {
      expect(extractHistoryURL('\x00noise "' + links[game] + '"\x00', game)).toBe(links[game]);
    });
  }
  it('rejects another game, missing credentials and untrusted hosts', () => {
    expect(extractHistoryURL(links.hsr, 'genshin')).toBe('');
    expect(extractHistoryURL(links.genshin.replace('authkey=', 'other='), 'genshin')).toBe('');
    expect(
      extractHistoryURL(
        links.genshin.replace('.hoyoverse.com', '.hoyoverse.com.evil.test'),
        'genshin',
      ),
    ).toBe('');
  });
  it('chooses the last matching URL and decodes HTML separators', () => {
    expect(
      extractHistoryURL(
        links.genshin.replace('TEST', 'OLD') + '\x00' + links.genshin.replaceAll('&', '&amp;'),
        'genshin',
      ),
    ).toBe(links.genshin);
  });
  it('does not scan unrelated files', async () => {
    await expect(
      readHistoryFiles([new File(['secret'], 'passwords.txt')], 'genshin'),
    ).rejects.toThrow('нет файлов кеша');
  });
  it('reports an empty cache', async () => {
    await expect(readHistoryFiles([new File([], 'data_2')], 'genshin')).rejects.toThrow(
      'Ссылка не найдена',
    );
  });
});

describe('WuWa encoded logs', () => {
  it('reads an encoded URL without exposing or changing its parameters', () => {
    const text = new TextEncoder().encode('log "' + links.wuwa + '"\n');
    const encoded = Uint8Array.from(text, (byte) => byte ^ (byte % 2 ? 239 : 165));
    expect(extractHistoryBytes(encoded.buffer, 'wuwa')).toBe(links.wuwa);
    expect(extractHistoryBytes(encoded.buffer, 'genshin')).toBe('');
  });
  it('continues to support plaintext logs and ignores binary data without a URL', () => {
    expect(extractHistoryBytes(new TextEncoder().encode(links.wuwa).buffer, 'wuwa')).toBe(
      links.wuwa,
    );
    expect(extractHistoryBytes(new Uint8Array([0, 84, 80, 233]).buffer, 'wuwa')).toBe('');
  });
});
