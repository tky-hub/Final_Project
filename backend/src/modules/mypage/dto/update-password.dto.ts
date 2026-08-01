import { IsNotEmpty, IsString, MinLength } from 'class-validator';
import { MatchesProperty } from './passwords-match.validator';

export class UpdatePasswordDto {
  @IsString()
  @IsNotEmpty()
  currentPassword!: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  newPassword!: string;

  @IsString()
  @IsNotEmpty()
  @MatchesProperty('newPassword', {
    message: '確認用パスワードが一致しません',
  })
  confirmPassword!: string;
}
