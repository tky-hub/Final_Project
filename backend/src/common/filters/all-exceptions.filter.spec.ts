import { ArgumentsHost, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter';
import { AppException } from '../exceptions/app-exception';

/**
 * AllExceptionsFilter の単体テスト。
 *
 * 実際にHTTPサーバーを立てず、NestJSが渡してくる ArgumentsHost と
 * Response をモック（偽物）で用意して catch() を直接呼び出す方式。
 * resolveError() 内の3分岐（AppException / HttpException / それ以外）を
 * それぞれ最低1回は通すようにテストケースを用意している。
 */
describe('AllExceptionsFilter', () => {
  let filter: AllExceptionsFilter;
  let mockResponse: { status: jest.Mock; json: jest.Mock };
  let mockHost: ArgumentsHost;

  beforeEach(() => {
    filter = new AllExceptionsFilter();

    // response.status(404).json({...}) というメソッドチェーンを再現するモック。
    // mockReturnThis() で status() の戻り値が自分自身になるようにしている。
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };

    // ArgumentsHost のうち、catch() 内で実際に使っている部分だけを最小限用意
    mockHost = {
      switchToHttp: () => ({
        getResponse: () => mockResponse,
        getRequest: () => ({ method: 'GET', path: '/api/test' }),
      }),
    } as unknown as ArgumentsHost;
  });

  it('AppException を規約どおりのJSONに変換する（404）', () => {
    const exception = AppException.notFound('聖地が見つかりません');

    filter.catch(exception, mockHost);

    expect(mockResponse.status).toHaveBeenCalledWith(404);
    expect(mockResponse.json).toHaveBeenCalledWith({
      error: { code: 'NOT_FOUND', message: '聖地が見つかりません', details: [] },
    });
  });

  it('AppException.forbidden を403として変換する', () => {
    const exception = AppException.forbidden('この操作を行う権限がありません');

    filter.catch(exception, mockHost);

    expect(mockResponse.status).toHaveBeenCalledWith(403);
    expect(mockResponse.json).toHaveBeenCalledWith({
      error: { code: 'FORBIDDEN', message: 'この操作を行う権限がありません', details: [] },
    });
  });

  it('ValidationPipeのHttpException（message配列）をVALIDATION_ERRORに変換する', () => {
    // ValidationPipeが実際に投げる形（message が配列）を再現
    const exception = new BadRequestException({
      message: ['都道府県は必須です', '聖地名称は必須です'],
      error: 'Bad Request',
      statusCode: 400,
    });

    filter.catch(exception, mockHost);

    expect(mockResponse.status).toHaveBeenCalledWith(400);
    expect(mockResponse.json).toHaveBeenCalledWith({
      error: {
        code: 'VALIDATION_ERROR',
        message: '入力内容を確認してください', // 配列の場合は固定文言になる仕様
        details: ['都道府県は必須です', '聖地名称は必須です'], // 個別の内容はdetailsへ
      },
    });
  });

  it('想定外のErrorは500・INTERNAL_SERVER_ERRORに丸める', () => {
    filter.catch(new Error('unexpected db error'), mockHost);

    expect(mockResponse.status).toHaveBeenCalledWith(500);
    expect(mockResponse.json).toHaveBeenCalledWith({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'サーバーエラーが発生しました',
        details: [],
      },
    });
  });

  it('HttpExceptionの401をUNAUTHORIZEDに変換する', () => {
    const exception = new UnauthorizedException('ログインが必要です');

    filter.catch(exception, mockHost);

    expect(mockResponse.status).toHaveBeenCalledWith(401);
    expect(mockResponse.json).toHaveBeenCalledWith({
      error: { code: 'UNAUTHORIZED', message: 'ログインが必要です', details: [] },
    });
  });

  it('Prismaの一意制約違反を409へ変換する', () => {
    const exception = {
      name: 'PrismaClientKnownRequestError',
      code: 'P2002',
    };

    filter.catch(exception, mockHost);

    expect(mockResponse.status).toHaveBeenCalledWith(409);
    expect(mockResponse.json).toHaveBeenCalledWith({
      error: {
        code: 'CONFLICT',
        message: '既に登録されているデータです',
        details: [],
      },
    });
  });

  it('Prismaのレコード未検出を404へ変換する', () => {
    const exception = {
      name: 'PrismaClientKnownRequestError',
      code: 'P2025',
    };

    filter.catch(exception, mockHost);

    expect(mockResponse.status).toHaveBeenCalledWith(404);
    expect(mockResponse.json).toHaveBeenCalledWith({
      error: {
        code: 'NOT_FOUND',
        message: '対象のデータが見つかりません',
        details: [],
      },
    });
  });

  it('Multerのファイル容量超過を400へ変換する', () => {
    const exception = {
      name: 'MulterError',
      code: 'LIMIT_FILE_SIZE',
    };

    filter.catch(exception, mockHost);

    expect(mockResponse.status).toHaveBeenCalledWith(400);
    expect(mockResponse.json).toHaveBeenCalledWith({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'アバター画像は5MB以下にしてください',
        details: [],
      },
    });
  });
}); // ← describe の閉じカッコはこれが最後
