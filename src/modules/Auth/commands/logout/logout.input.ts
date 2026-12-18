import { IsDefined, IsString } from 'class-validator';

export class LogoutInput {
  @IsString()
  @IsDefined()
  refreshToken: string;
}
