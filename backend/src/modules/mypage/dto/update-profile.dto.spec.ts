import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateProfileDto } from './update-profile.dto';

describe('UpdateProfileDto', () => {
  async function validateInput(input: Record<string, unknown>) {
    return validate(plainToInstance(UpdateProfileDto, input));
  }

  it('ニックネーム1文字・自己紹介300文字を受け付ける', async () => {
    const errors = await validateInput({
      nickname: '山',
      bio: 'あ'.repeat(300),
    });

    expect(errors).toHaveLength(0);
  });

  it.each([
    [{ nickname: '', bio: null }, '空のニックネーム'],
    [{ nickname: 'あ'.repeat(31), bio: null }, '31文字のニックネーム'],
    [{ nickname: '登山者', bio: 'あ'.repeat(301) }, '301文字の自己紹介'],
  ])('%sを拒否する（%s）', async (input, _label) => {
    const errors = await validateInput(input);

    expect(errors.length).toBeGreaterThan(0);
  });

  it('空白だけの自己紹介をnullへ統一する', async () => {
    const dto = plainToInstance(UpdateProfileDto, {
      nickname: ' 登山者 ',
      bio: '   ',
    });
    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.nickname).toBe('登山者');
    expect(dto.bio).toBeNull();
  });
});
