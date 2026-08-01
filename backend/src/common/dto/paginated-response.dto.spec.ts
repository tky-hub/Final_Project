import { buildPaginatedResponse } from './paginated-response.dto';

describe('buildPaginatedResponse', () => {
  it('hasNextの境界値を正しく判定する（ちょうど最終ページ）', () => {
    const result = buildPaginatedResponse(['a'], 40, 2, 20);
    expect(result.hasNext).toBe(false); // 2*20=40, 40 < 40 は false
  });

  it('hasNextの境界値を正しく判定する（次のページがある）', () => {
    const result = buildPaginatedResponse(['a'], 41, 2, 20);
    expect(result.hasNext).toBe(true); // 40 < 41 は true
  });
});
