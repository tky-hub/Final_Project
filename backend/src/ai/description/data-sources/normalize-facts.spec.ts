import { normalizeFacts } from './normalize-facts';
import { WikidataFact } from './wikidata.client';
import { BunkazaiFact } from './bunkazai-webgis.client';

describe('normalizeFacts', () => {
  it('Wikidata・文化財WebGIS両方の情報を箇条書きテキストにまとめる', () => {
    const wikidata: WikidataFact = {
      qid: 'Q11229830',
      label: '高尾山',
      description: '東京都八王子市の山',
      inception: null,
      location: '東京都',
      elevation: 599,
    };
    const bunkazai: BunkazaiFact[] = [
      {
        name: '高尾山薬王院',
        designationType: '都指定史跡',
        location: '東京都八王子市',
        description: '真言宗の名刹',
      },
    ];

    const result = normalizeFacts(wikidata, bunkazai);

    expect(result.isEmpty).toBe(false);
    expect(result.factsText).toContain('概要: 東京都八王子市の山');
    expect(result.factsText).toContain('標高: 599m');
    expect(result.factsText).toContain('文化財指定: 都指定史跡');
  });

  it('両方とも情報が無い場合、isEmptyがtrueになる', () => {
    const result = normalizeFacts(null, []);

    expect(result.isEmpty).toBe(true);
    expect(result.factsText).toBe('');
  });

  it('Wikidataのみ情報がある場合も正しく組み立てる', () => {
    const wikidata: WikidataFact = {
      qid: 'Q11229830',
      label: '高尾山',
      description: null,
      inception: '1967年',
      location: null,
      elevation: null,
    };

    const result = normalizeFacts(wikidata, []);

    expect(result.factsText).toBe('成立・建立: 1967年');
  });
});
