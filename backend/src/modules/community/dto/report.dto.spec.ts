import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateReportDto } from './create-report.dto';
import { FindReportsQueryDto } from './find-reports-query.dto';

describe('通報DTO', () => {
  const validInput = {
    targetType: 'thread',
    targetId: 'f586c0df-14b2-42ba-a8b1-8850f60b006b',
    reasonCode: 'dangerous_information',
  };

  it('必須項目だけの通報を許可する', async () => {
    const dto = plainToInstance(CreateReportDto, validInput);
    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('対象種別・理由コード・UUIDを制限する', async () => {
    const dto = plainToInstance(CreateReportDto, {
      ...validInput,
      targetType: 'user',
      targetId: 'invalid',
      reasonCode: 'unknown',
    });
    expect(await validate(dto)).toHaveLength(3);
  });

  it('詳細をトリムし1000文字を上限とする', async () => {
    const valid = plainToInstance(CreateReportDto, { ...validInput, detail: '  詳細  ' });
    const tooLong = plainToInstance(CreateReportDto, {
      ...validInput,
      detail: 'a'.repeat(1001),
    });
    await expect(validate(valid)).resolves.toHaveLength(0);
    expect(valid.detail).toBe('詳細');
    await expect(validate(tooLong)).resolves.not.toHaveLength(0);
  });

  it('自分の通報一覧に共通ページネーションを適用する', async () => {
    const dto = plainToInstance(FindReportsQueryDto, { page: 2, limit: 20 });
    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.skip).toBe(20);
  });
});
