import { useSacredPlaceSummary } from '@/hooks/useSacredPlaceSummary';
import { fetchSacredPlaceSummary } from '@/lib/api/sacred-places';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api/sacred-places', () => ({ fetchSacredPlaceSummary: vi.fn() }));

describe('useSacredPlaceSummary', () => {
  it('聖地APIが失敗した場合は開発用モックへフォールバックしない', async () => {
    vi.mocked(fetchSacredPlaceSummary).mockRejectedValue(new Error('network error'));

    const { result } = renderHook(() => useSacredPlaceSummary('site-1'));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.place).toBeNull();
    expect(result.current.errorMessage).toBe(
      '聖地情報の取得に失敗しました。時間をおいて再度お試しください。',
    );
  });
});
