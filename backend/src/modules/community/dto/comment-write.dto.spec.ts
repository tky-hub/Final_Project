import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateCommentDto } from './create-comment.dto';
import { UpdateCommentDto } from './update-comment.dto';

describe('コメント書き込みDTO', () => {
  it('内容をトリムして受け付ける', async () => {
    const dto = plainToInstance(CreateCommentDto, { content: '  参考になりました  ' });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.content).toBe('参考になりました');
  });

  it('空白だけの内容と1000文字超過を拒否する', async () => {
    const blank = plainToInstance(CreateCommentDto, { content: '   ' });
    const tooLong = plainToInstance(CreateCommentDto, { content: 'a'.repeat(1001) });

    await expect(validate(blank)).resolves.not.toHaveLength(0);
    await expect(validate(tooLong)).resolves.not.toHaveLength(0);
  });

  it('編集では楽観的ロック用updatedAtを必須にする', async () => {
    const missing = plainToInstance(UpdateCommentDto, { content: '更新内容' });
    const valid = plainToInstance(UpdateCommentDto, {
      content: '更新内容',
      updatedAt: '2026-07-30T00:00:00.000Z',
    });

    await expect(validate(missing)).resolves.not.toHaveLength(0);
    await expect(validate(valid)).resolves.toHaveLength(0);
  });
});
