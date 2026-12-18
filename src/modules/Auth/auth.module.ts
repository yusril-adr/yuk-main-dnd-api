import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CqrsModule } from '@nestjs/cqrs';
import { User } from '@entities/main/iam/user.entity';
import { UserExpLog } from '@entities/main/iam/user-exp-log.entity';
import { RefreshToken } from '@entities/main/iam/refresh-token.entity';
import { UserPointLog } from '@entities/main/iam/user-point-log.entity';
import { RoleModule } from '@modules/Iam/Role/role.module';
import { UserModule } from '@modules/Iam/User/user.module';
import { AuthController } from './controllers/auth.controller';
import { MasterAuthController } from './controllers/master-auth.controller';
import { AuthService } from './services/auth.service';
import { RefreshTokenService } from './services/refresh-token.service';
import { LoginHandler } from './commands/login/login.handler';
import { RefreshTokenHandler } from './commands/refresh-token/refresh-token.handler';
import { LogoutHandler } from './commands/logout/logout.handler';
import { SwitchRoleHandler } from './commands/switch-role/switch-role.handler';
import { RequestDmHandler } from './commands/request-dm/request-dm.handler';
import { UpdateProfileHandler } from './commands/update-profile/update-profile.handler';
import { UpdatePasswordHandler } from './commands/update-password/update-password.handler';
import { CleanupRefreshTokensHandler } from './commands/master/cleanup-refresh-tokens/cleanup-refresh-tokens.handler';
import { RefreshTokenCleanupScheduler } from './schedulers/refresh-token-cleanup.scheduler';
import { GetMeHandler } from './queries/get-me/get-me.handler';
import { PaginateMyExperiencePointsHandler } from './queries/paginate-my-experience-points/paginate-my-experience-points.handler';
import { PaginateMyPointsHandler } from './queries/paginate-my-points/paginate-my-points.handler';

const commandHandlers = [
  LoginHandler,
  RefreshTokenHandler,
  LogoutHandler,
  SwitchRoleHandler,
  RequestDmHandler,
  UpdateProfileHandler,
  UpdatePasswordHandler,
  CleanupRefreshTokensHandler,
];
const queryHandlers = [
  GetMeHandler,
  PaginateMyExperiencePointsHandler,
  PaginateMyPointsHandler,
];

@Module({
  imports: [
    TypeOrmModule.forFeature([User, UserExpLog, UserPointLog, RefreshToken]),
    RoleModule,
    UserModule,
    CqrsModule,
  ],
  controllers: [AuthController, MasterAuthController],
  providers: [
    AuthService,
    RefreshTokenService,
    RefreshTokenCleanupScheduler,
    ...commandHandlers,
    ...queryHandlers,
  ],
  exports: [AuthService],
})
export class AuthModule {}
