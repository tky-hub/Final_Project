import { BunkazaiWebgisClient } from './bunkazai-webgis.client';

describe('BunkazaiWebgisClient', () => {
  let client: BunkazaiWebgisClient;
  let fetchMock: jest.Mock;

  beforeEach(() => {
    client = new BunkazaiWebgisClient();
    fetchMock = jest.fn();
    global.fetch = fetchMock;
  });

  it('該当データがある場合、配列で返す', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          results: [
            {
              name: '高尾山薬王院',
              designation_type: '都指定史跡',
              location: '東京都八王子市',
              description: '真言宗の名刹',
            },
          ],
        }),
    });

    const result = await client.fetchFacts('高尾山', '東京都');

    expect(result).toEqual([
      {
        name: '高尾山薬王院',
        designationType: '都指定史跡',
        location: '東京都八王子市',
        description: '真言宗の名刹',
      },
    ]);
  });

  it('該当データが無い場合、空配列を返す', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ results: [] }),
    });

    const result = await client.fetchFacts('存在しない名称12345', '東京都');

    expect(result).toEqual([]);
  });

  it('APIが異常ステータスを返した場合、空配列を返す', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 500 });

    const result = await client.fetchFacts('高尾山', '東京都');

    expect(result).toEqual([]);
  });

  it('通信自体が失敗した場合、空配列を返す(例外を投げない)', async () => {
    fetchMock.mockRejectedValue(new Error('network error'));

    const result = await client.fetchFacts('高尾山', '東京都');

    expect(result).toEqual([]);
  });
});
