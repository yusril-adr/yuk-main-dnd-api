import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CqrsModule } from '@nestjs/cqrs';
import { User } from '@entities/main/iam/user.entity';
import { Role } from '@entities/main/iam/role.entity';
import { UserRole } from '@entities/main/iam/user-role.entity';
import { RolePermission } from '@entities/main/iam/role-permission.entity';
import { Permission } from '@entities/main/iam/permission.entity';
import { File } from '@entities/main/file.entity';
import { MasterUserController } from './controllers/master-user.controller';
import { UserController } from './controllers/user.controller';
import { UserRepository } from './repositories/user.repository';
import { UserService } from './services/user.service';
import { UserBalanceService } from './services/user-balance.service';
import { CreateUserHandler } from './commands/master/create-user/create-user.handler';
import { CreateGuestUserHandler } from './commands/master/create-guest-user/create-guest-user.handler';
import { LinkGuestUserHandler } from './commands/master/link-guest-user/link-guest-user.handler';
import { UpdateUserHandler } from './commands/master/update-user/update-user.handler';
import { RemoveUserHandler } from './commands/master/remove-user/remove-user.handler';
import { AddUserExperiencePointsHandler } from './commands/master/add-user-experience-points/add-user-experience-points.handler';
import { AddUserPointsHandler } from './commands/master/add-user-points/add-user-points.handler';
import { PaginateUsersHandler } from './queries/master/paginate-users/paginate-users.handler';
import { PaginateUsersHandler as PublicPaginateUsersHandler } from './queries/paginate-users/paginate-users.handler';
import { PaginateUserOptionsHandler } from './queries/master/paginate-user-options/paginate-user-options.handler';
import { FindOneUserHandler } from './queries/master/find-one-user/find-one-user.handler';
import { FindOneUserHandler as PublicFindOneUserHandler } from './queries/find-one-user/find-one-user.handler';
import { GetTopDmExperienceHandler } from './queries/get-top-dm-experience/get-top-dm-experience.handler';
import { GetTopPlayerExperienceHandler } from './queries/get-top-player-experience/get-top-player-experience.handler';
import { PaginateUserExperiencePointsHandler } from './queries/master/paginate-user-experience-points/paginate-user-experience-points.handler';
import { PaginateUserPointsHandler } from './queries/master/paginate-user-points/paginate-user-points.handler';
import { UserExpLog } from '@entities/main/iam/user-exp-log.entity';
import { UserPointLog } from '@entities/main/iam/user-point-log.entity';
import { RefreshToken } from '@entities/main/iam/refresh-token.entity';
import { RefreshTokenService } from '@modules/Auth/services/refresh-token.service';

const commandHandlers = [
  CreateUserHandler,
  CreateGuestUserHandler,
  LinkGuestUserHandler,
  UpdateUserHandler,
  RemoveUserHandler,
  AddUserExperiencePointsHandler,
  AddUserPointsHandler,
];
const queryHandlers = [
  PaginateUsersHandler,
  PaginateUserOptionsHandler,
  FindOneUserHandler,
  PaginateUserExperiencePointsHandler,
  PaginateUserPointsHandler,
  PublicPaginateUsersHandler,
  PublicFindOneUserHandler,
  GetTopDmExperienceHandler,
  GetTopPlayerExperienceHandler,
];

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      UserExpLog,
      UserPointLog,
      Role,
      UserRole,
      RolePermission,
      Permission,
      File,
      RefreshToken,
    ]),
    CqrsModule,
  ],
  controllers: [MasterUserController, UserController],
  providers: [
    UserRepository,
    UserService,
    UserBalanceService,
    RefreshTokenService,
    ...commandHandlers,
    ...queryHandlers,
  ],
  exports: [UserRepository, UserService, UserBalanceService],
})
export class UserModule {}
