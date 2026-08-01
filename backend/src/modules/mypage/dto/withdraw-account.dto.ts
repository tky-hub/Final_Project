import { IsNotEmpty, IsString } from 'class-validator';

export class WithdrawAccountDto {
  @IsString()
  @IsNotEmpty()
  currentPassword!: string;
}
