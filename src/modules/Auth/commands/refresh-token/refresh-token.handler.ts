import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { AuthService } from '../../services/auth.service';
import { LoginOutput } from '../login/login.output';
import { RefreshTokenCommand } from './refresh-token.command';

@CommandHandler(RefreshTokenCommand)
export class RefreshTokenHandler implements ICommandHandler<
  RefreshTokenCommand,
  LoginOutput
> {
  constructor(private readonly authService: AuthService) {}

  async execute(command: RefreshTokenCommand): Promise<LoginOutput> {
    return this.authService.refresh(command.refreshToken);
  }
}
