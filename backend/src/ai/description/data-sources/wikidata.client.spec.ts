import { WikidataClient } from './wikidata.client';

describe('WikidataClient', () => {
  let client: WikidataClient;
  let fetchMock: jest.Mock;

  beforeEach(() => {
    client = new WikidataClient();
    fetchMock = jest.fn();
    global.fetch = fetchMock;
  });

  it('該当項目が1件見つかった場合、事実情報を返す', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          results: {
            bindings: [
              {
                item: { value: 'http://www.wikidata.org/entity/Q11229830' },
                itemLabel: { value: '高尾山' },
                itemDescription: { value: '東京都八王子市の山' },
                locationLabel: { value: '東京都' },
                elevation: { value: '599' },
              },
            ],
          },
        }),
    });

    const result = await client.fetchFacts('高尾山', '東京都');

    expect(result).toEqual({
      qid: 'Q11229830',
      label: '高尾山',
      description: '東京都八王子市の山',
      inception: null,
      location: '東京都',
      elevation: 599,
    });
  });

  it('複数件ヒットした場合、prefectureに一致するものを優先して返す', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          results: {
            bindings: [
              {
                item: { value: 'http://www.wikidata.org/entity/Q17225923' },
                itemLabel: { value: '高尾山' },
                locationLabel: { value: '大分県' },
              },
              {
                item: { value: 'http://www.wikidata.org/entity/Q11229830' },
                itemLabel: { value: '高尾山' },
                locationLabel: { value: '東京都' },
              },
            ],
          },
        }),
    });

    const result = await client.fetchFacts('高尾山', '東京都');

    expect(result?.qid).toBe('Q11229830');
  });

  it('該当項目が見つからない場合、nullを返す', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ results: { bindings: [] } }),
    });

    const result = await client.fetchFacts('存在しない名称12345', '東京都');

    expect(result).toBeNull();
  });

  it('APIが異常ステータスを返した場合、nullを返す', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 500 });

    const result = await client.fetchFacts('高尾山', '東京都');

    expect(result).toBeNull();
  });

  it('通信自体が失敗した場合、nullを返す(例外を投げない)', async () => {
    fetchMock.mockRejectedValue(new Error('network error'));

    const result = await client.fetchFacts('高尾山', '東京都');

    expect(result).toBeNull();
  });

  it('標高が数値化できない文字列の場合、nullを返す', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          results: {
            bindings: [
              {
                item: { value: 'http://www.wikidata.org/entity/Q11229830' },
                itemLabel: { value: '高尾山' },
                elevation: { value: '599m(推定)' },
              },
            ],
          },
        }),
    });

    const result = await client.fetchFacts('高尾山', '東京都');

    expect(result?.elevation).toBeNull();
  });



});
