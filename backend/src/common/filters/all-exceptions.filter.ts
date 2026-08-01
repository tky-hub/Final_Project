import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { AppException } from '../exceptions/app-exception';
import { ErrorCode } from '../constants/error-code.enum';

/** resolveError() の戻り値の型。最終的にレスポンスとして返す4項目一式 */
interface ResolvedError {
  statusCode: number;
  code: ErrorCode;
  message: string;
  details: unknown[];
}

interface PrismaKnownRequestError {
  name: 'PrismaClientKnownRequestError';
  code: string;
}

interface MulterUploadError {
  name: 'MulterError';
  code: string;
}

function isPrismaKnownRequestError(exception: unknown): exception is PrismaKnownRequestError {
  if (typeof exception !== 'object' || exception === null) {
    return false;
  }

  const candidate = exception as { name?: unknown; code?: unknown };
  return candidate.name === 'PrismaClientKnownRequestError' && typeof candidate.code === 'string';
}

function isMulterUploadError(exception: unknown): exception is MulterUploadError {
  if (typeof exception !== 'object' || exception === null) {
    return false;
  }

  const candidate = exception as { name?: unknown; code?: unknown };
  return candidate.name === 'MulterError' && typeof candidate.code === 'string';
}

/**
 * アプリ全体の例外を一箇所でキャッチし、API設計書5章の共通エラー形式
 *   { error: { code, message, details } }
 * に必ず変換してからレスポンスを返すグローバル例外フィルタ。
 *
 * 【なぜ必要か】
 * 例外の発生源は主に3種類あり、そのままだとレスポンスの形がバラバラになる。
 *   ① AppException（自分たちが意図して投げたもの）
 *   ② NestJS標準の HttpException（ValidationPipeが投げる BadRequestException 等）
 *   ③ 想定外の Error（DB接続エラーなど、こちらが明示的に投げていないもの）
 * このフィルタが「関所」となり、①〜③どれが来ても同じ形式に変換する。
 *
 * 【登録方法】
 * common.module.ts で APP_FILTER として登録済み。
 * app.module.ts の imports に CommonModule を入れれば自動的に全体へ適用される。
 * このファイル単体を import して使う必要はない。
 */
@Catch() // 引数を指定しない = HttpException以外の「あらゆる例外」を対象にする。
// @Catch(HttpException) のように絞ると、DBエラー等の想定外の例外が
// このフィルタを素通りしてNestJSのデフォルト応答（生の500）になってしまうため、あえて空にしている。
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  /**
   * NestJSがExceptionを検知すると自動的に呼び出されるメソッド。
   * 自分たちで直接呼び出すことはない（テストコードを除く）。
   */
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    // 例外の種類に応じて { statusCode, code, message, details } の4点セットに変換する
    const { statusCode, code, message, details } = this.resolveError(exception);

    // 500番台（サーバー側の不具合）のときだけ、詳細をログに残す。
    // ユーザーに返すmessageは汎用的な文言に留め、生のエラー内容（DBのエラー文等）は
    // レスポンスに含めない（情報漏えい防止）。調査用の詳細はログ側にのみ出力する。
    if (statusCode >= 500) {
      this.logger.error(
        `${request.method} ${request.path} -> ${statusCode}`,
        exception instanceof Error ? exception.constructor.name : 'UnknownError',
      );
    }

    response.status(statusCode).json({
      error: { code, message, details },
    });
  }

  /**
   * 例外の中身を見て、共通レスポンス形式の4項目に変換する。
   * 上から順に「より詳しい情報を持っている例外」から判定していく。
   */
  private resolveError(exception: unknown): ResolvedError {
    if (isMulterUploadError(exception) && exception.code === 'LIMIT_FILE_SIZE') {
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
        message: 'アバター画像は5MB以下にしてください',
        details: [],
      };
    }

    if (isPrismaKnownRequestError(exception)) {
      if (exception.code === 'P2002') {
        return {
          statusCode: HttpStatus.CONFLICT,
          code: ErrorCode.CONFLICT,
          message: '既に登録されているデータです',
          details: [],
        };
      }

      if (exception.code === 'P2025') {
        return {
          statusCode: HttpStatus.NOT_FOUND,
          code: ErrorCode.NOT_FOUND,
          message: '対象のデータが見つかりません',
          details: [],
        };
      }
    }

    // ケース①：自分たちが AppException として意図的に投げたもの。
    // code / details をそのまま持っているので、そのまま取り出すだけでよい。
    if (exception instanceof AppException) {
      return {
        statusCode: exception.getStatus(),
        code: exception.code,
        message: exception.message,
        details: exception.details,
      };
    }

    // ケース②：NestJS標準の HttpException。
    // 代表例は ValidationPipe が自動で投げる BadRequestException。
    // これらは `code` という概念を持っていないため、ステータスコードから
    // 対応する ErrorCode をこちらで推測して補ってあげる。
    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const res = exception.getResponse();

      if (typeof res === 'object' && res !== null) {
        const resObj = res as { message?: string | string[] };

        // ValidationPipeは、入力エラーが複数あると message が配列になる。
        // 例：['都道府県は必須です', '聖地名称は必須です']
        const isArrayMessage = Array.isArray(resObj.message);
        const messages = isArrayMessage
          ? (resObj.message as string[])
          : [(resObj.message as string) ?? exception.message];

        return {
          statusCode,
          code: this.codeFromStatus(statusCode),
          // 配列（=複数の入力エラー）の場合は代表メッセージを固定文言にし、
          // 個別の内容は details に入れてフロントで一覧表示できるようにする
          message: isArrayMessage ? '入力内容を確認してください' : messages[0],
          details: isArrayMessage ? messages : [],
        };
      }

      // レスポンスボディが文字列だけ等、想定外の形だった場合のフォールバック
      return {
        statusCode,
        code: this.codeFromStatus(statusCode),
        message: exception.message,
        details: [],
      };
    }

    // ケース③：想定外の Error（DB接続エラー、外部API呼び出し失敗など）。
    // ここに入るエラーの中身（exception.message等）はユーザーに一切見せない。
    // 詳細は catch() 側で既にログに出力済みなので、ここでは固定の汎用メッセージのみ返す。
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      code: ErrorCode.INTERNAL_SERVER_ERROR,
      message: 'サーバーエラーが発生しました',
      details: [],
    };
  }

  /**
   * HTTPステータスコード → ErrorCode の対応表。
   * NestJS標準のHttpException（codeを持たない）が来たときの補完に使う。
   * API設計書5章「ステータスコード方針」に対応。
   */
  private codeFromStatus(statusCode: HttpStatus): ErrorCode {
    switch (statusCode) {
      case HttpStatus.BAD_REQUEST: // 400
        return ErrorCode.VALIDATION_ERROR;
      case HttpStatus.UNAUTHORIZED: // 401
        return ErrorCode.UNAUTHORIZED;
      case HttpStatus.FORBIDDEN: // 403
        return ErrorCode.FORBIDDEN;
      case HttpStatus.NOT_FOUND: // 404
        return ErrorCode.NOT_FOUND;
      case HttpStatus.CONFLICT: // 409
        return ErrorCode.CONFLICT;
      case HttpStatus.TOO_MANY_REQUESTS: // 429
        return ErrorCode.RATE_LIMITED;
      default:
        return ErrorCode.INTERNAL_SERVER_ERROR;
    }
  }
}
