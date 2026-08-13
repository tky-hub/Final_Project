import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  Req,
  Res,
  Query,
  Delete,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { BetterAuthGuard } from '../../auth/better-auth.guard';
import { CurrentUserId } from '../../auth/current-user-id.decorator';
import { AvatarResponseDto } from './dto/avatar-response.dto';
import { ProfileResponseDto } from './dto/profile-response.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { AVATAR_MAX_BYTES, UploadedAvatarFile } from './avatar-file';
import { MypageService } from './mypage.service';
import { toWebHeaders } from '../../auth/request-headers';
import { AccountResponseDto } from './dto/account-response.dto';
import { UpdateAccountDto } from './dto/update-account.dto';
import { UpdatePasswordDto } from './dto/update-password.dto';
import { UpdatePasswordResponseDto } from './dto/update-password-response.dto';
import { SubscriptionResponseDto } from './dto/subscription-response.dto';
import { FindMypageThreadsQueryDto } from './dto/find-mypage-threads-query.dto';
import { MypageThreadSummaryDto } from './dto/mypage-thread-response.dto';
import { PaginatedResponse } from '../../common/dto/paginated-response.dto';
import { WithdrawalService } from './withdrawal.service';
import { WithdrawAccountDto } from './dto/withdraw-account.dto';
import { WithdrawAccountResponseDto } from './dto/withdraw-account-response.dto';
import { FindMemoriesQueryDto } from './dto/find-memories-query.dto';
import { MemoryItemDto, MemorySummaryDto } from './dto/memory-response.dto';
import { MemoriesService } from './memories.service';

function appendSetCookies(response: Response, setCookies: string[]): void {
  for (const cookie of setCookies) {
    response.appendHeader('set-cookie', cookie);
  }
}

@Controller('mypage')
@UseGuards(BetterAuthGuard)
export class MypageController {
  constructor(
    private readonly mypageService: MypageService,
    private readonly withdrawalService: WithdrawalService,
    private readonly memoriesService: MemoriesService,
  ) {}

  @Get('profile')
  getProfile(@CurrentUserId() userId: string): Promise<ProfileResponseDto> {
    return this.mypageService.getProfile(userId);
  }

  @Patch('profile')
  updateProfile(
    @CurrentUserId() userId: string,
    @Body() dto: UpdateProfileDto,
  ): Promise<ProfileResponseDto> {
    return this.mypageService.updateProfile(userId, dto);
  }

  @Post('profile/avatar')
  @UseInterceptors(
    FileInterceptor('avatar', {
      limits: {
        fileSize: AVATAR_MAX_BYTES,
        files: 1,
      },
    }),
  )
  uploadAvatar(
    @CurrentUserId() userId: string,
    @UploadedFile() file?: UploadedAvatarFile,
  ): Promise<AvatarResponseDto> {
    return this.mypageService.uploadAvatar(userId, file);
  }

  @Get('account')
  getAccount(@CurrentUserId() userId: string): Promise<AccountResponseDto> {
    return this.mypageService.getAccount(userId);
  }

  @Patch('account')
  async updateAccount(
    @CurrentUserId() userId: string,
    @Body() dto: UpdateAccountDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AccountResponseDto> {
    const result = await this.mypageService.updateAccount(
      userId,
      dto,
      toWebHeaders(request.headers),
    );
    appendSetCookies(response, result.setCookies);
    return result.account;
  }

  @Patch('account/password')
  async updatePassword(
    @Body() dto: UpdatePasswordDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<UpdatePasswordResponseDto> {
    const setCookies = await this.mypageService.updatePassword(dto, toWebHeaders(request.headers));
    appendSetCookies(response, setCookies);
    return { passwordChanged: true };
  }

  @Get('subscription')
  getSubscription(@CurrentUserId() userId: string): Promise<SubscriptionResponseDto> {
    return this.mypageService.getSubscription(userId);
  }

  @Get('threads')
  getThreads(
    @CurrentUserId() userId: string,
    @Query() query: FindMypageThreadsQueryDto,
  ): Promise<PaginatedResponse<MypageThreadSummaryDto>> {
    return this.mypageService.getThreads(userId, query);
  }

  @Get('memories')
  getMemories(
    @CurrentUserId() userId: string,
    @Query() query: FindMemoriesQueryDto,
  ): Promise<PaginatedResponse<MemoryItemDto>> {
    return this.memoriesService.findAll(userId, query);
  }

  @Get('memories/summary')
  getMemoriesSummary(@CurrentUserId() userId: string): Promise<MemorySummaryDto> {
    return this.memoriesService.getSummary(userId);
  }

  @Delete('account')
  async withdrawAccount(
    @CurrentUserId() userId: string,
    @Body() dto: WithdrawAccountDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<WithdrawAccountResponseDto> {
    await this.withdrawalService.withdraw(userId, dto, toWebHeaders(request.headers));
    response.clearCookie('better-auth.session_token', {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
    });
    return { withdrawn: true };
  }
}
