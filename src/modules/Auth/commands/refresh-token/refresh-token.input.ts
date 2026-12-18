import { IsDefined, IsOptional, IsString } from 'class-validator';

export class RefreshTokenInput {
  @IsString()
  @IsDefined()
  refreshToken: string;

  @IsString()
  @IsOptional()
  accessToken?: string;
}
