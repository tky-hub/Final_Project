import TermsPage from '@/app/terms/page';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

describe('TermsPage', () => {
  it('位置解析、外部API、EXIF除去、AI・登山情報の免責を明記する', () => {
    render(<TermsPage />);

    expect(screen.getByRole('heading', { name: '2. 位置解析と外部APIへの送信' })).toBeVisible();
    expect(screen.getByText(/投稿場所の選択に外部ジオコーディングAPIを使用しません/)).toBeVisible();
    expect(screen.getByText(/自然文の検索条件をOpenAI APIへ送信/)).toBeVisible();
    expect(screen.getByRole('heading', { name: '3. 投稿写真とEXIF等のメタデータ' })).toBeVisible();
    expect(screen.getByText(/EXIF等メタデータを除去/)).toBeVisible();
    expect(screen.getByRole('heading', { name: '5. AI推薦・登山情報に関する免責' })).toBeVisible();
    expect(screen.getByText(/正確性、完全性、安全性を保証しません/)).toBeVisible();
  });
});
