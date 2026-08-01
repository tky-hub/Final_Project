import { HttpException, HttpStatus } from '@nestjs/common';
import { ErrorCode } from '../constants/error-code.enum';

/**
 * AppException のコンストラクタ引数。
 * details はバリデーションエラーの詳細など、補足情報を配列で渡す用途。
 * 何も無ければ空配列でよい（API設計書のエラーレスポンス例に準拠）。
 */
interface AppExceptionParams {
  code: ErrorCode;
  message: string;
  details?: unknown[];
  statusCode: HttpStatus;
}

/**
 * ④担当領域（posts / announcements / ai 等）のサービス層・コントローラ層で
 * 意図的にエラーを発生させたいときは、必ずこのクラスを throw すること。
 *
 * 生の `throw new Error('...')` や NestJS標準の `throw new NotFoundException('...')` を
 * 直接使うと、`code` フィールドを持たないため、common/filters/all-exceptions.filter.ts 側で
 * ステータスコードから code を推測することになり、細かい意図を伝えられない。
 * このクラスを使えば code を明示的に指定できる。
 *
 * 【使用例】
 * throw new AppException({
 *   code: ErrorCode.NOT_FOUND,
 *   message: '投稿が見つかりません',
 *   statusCode: HttpStatus.NOT_FOUND,
 * });
 *
 * よく使うパターンは下の static メソッドで簡略化できる：
 * throw AppException.notFound('投稿が見つかりません');
 */
export class AppException extends HttpException {
  public readonly code: ErrorCode;
  public readonly details: unknown[];

  constructor({ code, message, details = [], statusCode }: AppExceptionParams) {
    // 親クラス(HttpException)にレスポンスボディの元データとステータスコードを渡す。
    // ただしこの内容は all-exceptions.filter.ts 側で改めて組み立て直されるため、
    // ここでの形そのものが最終レスポンスになるわけではない点に注意。
    super({ code, message, details }, statusCode);
    this.code = code;
    this.details = details;
  }

  static unauthorized(message: string, details: unknown[] = []): AppException {
    return new AppException({
      code: ErrorCode.UNAUTHORIZED,
      message,
      details,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }

  /**
   * 404 Not Found のショートカット。
   * 「対象のリソースが存在しない」ケースで使う。
   * 例）AppException.notFound('聖地が見つかりません')
   */
  static notFound(message: string, details: unknown[] = []): AppException {
    return new AppException({
      code: ErrorCode.NOT_FOUND,
      message,
      details,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }

  /**
   * 403 Forbidden のショートカット。
   * 「ログインはしているが、この操作を行う権限が無い」ケースで使う。
   * 例）投稿削除で本人以外が操作した場合
   */
  static forbidden(message: string, details: unknown[] = []): AppException {
    return new AppException({
      code: ErrorCode.FORBIDDEN,
      message,
      details,
      statusCode: HttpStatus.FORBIDDEN,
    });
  }

  /**
   * 409 Conflict のショートカット。
   * 「状態が競合している」ケースで使う。
   * 例）同一聖地の重複登録など
   */
  static conflict(message: string, details: unknown[] = []): AppException {
    return new AppException({
      code: ErrorCode.CONFLICT,
      message,
      details,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}
