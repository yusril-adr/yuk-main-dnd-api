import { join } from 'path';
import { BadRequestException, Module, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CqrsModule } from '@nestjs/cqrs';
import { ScheduleModule } from '@nestjs/schedule';

import { ServeStaticModule } from '@nestjs/serve-static';
import { snakeCase } from 'typeorm/util/StringUtils.js';

import requestorDb from '@infrastructure/databases/main.ds';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { AccessTokenGuard } from '@shared/guards/access-token.guard';
import { PermissionsGuard } from '@shared/guards/permissions.guard';
import { DeprecatedGuard } from '@shared/guards/deprecated.guard';
import { replaceAllCamelCaseToSnakeCase } from '@shared/utils/common';
import { RequestInterceptor } from '@shared/interceptors/request.interceptor';
import { ResponseInterceptor } from '@shared/interceptors/response.interceptor';
import { GlobalExceptionFilter } from '@shared/filters/global-exception.filter';

import { AppModule as AppRootModule } from '@modules/App/app.module';
import { AuthModule } from '@modules/Auth/auth.module';
import { PermissionModule } from '@modules/Iam/Permission/permission.module';
import { RoleModule } from '@modules/Iam/Role/role.module';
import { UserModule } from '@modules/Iam/User/user.module';
import { EventModule } from '@modules/Event/event.module';
import { StoryModule } from '@modules/Story/story.module';
import { FileModule } from '@modules/File/file.module';
import { GlobalModule } from '@modules/Global/global.module';
import { SchedulerModule } from '@modules/Scheduler/scheduler.module';
import { CronModule } from '@modules/Cron/cron.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      ignoreEnvVars: process.env.NODE_ENV === 'production',
    }),
    TypeOrmModule.forRootAsync({
      useFactory: async () => ({
        ...requestorDb.options,
        autoLoadEntities: true,
      }),
    }),
    CqrsModule.forRoot(),
    ScheduleModule.forRoot(),
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'public'),
      serveRoot: '/public',
      serveStaticOptions: {
        fallthrough: true,
      },
    }),

    GlobalModule,

    AppRootModule,
    AuthModule,
    PermissionModule,
    RoleModule,
    UserModule,
    StoryModule,
    EventModule,
    SchedulerModule,
    CronModule,
    FileModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: AccessTokenGuard,
    },
    {
      provide: APP_GUARD,
      useClass: PermissionsGuard,
    },
    {
      provide: APP_GUARD,
      useClass: DeprecatedGuard,
    },
    {
      provide: APP_PIPE,
      useFactory: () =>
        new ValidationPipe({
          transform: true,
          // Strip body/query fields the DTO doesn't declare.
          whitelist: true,
          exceptionFactory: (errors) => {
            const flattenErrors = (
              validationErrors: any[],
              parentPath = '',
            ): any[] => {
              return validationErrors.flatMap((error) => {
                const path = parentPath
                  ? `${parentPath}.${snakeCase(error.property)}`
                  : snakeCase(error.property);

                if (error.constraints) {
                  return {
                    property: path,
                    messages: Object.keys(error.constraints).map((key) =>
                      replaceAllCamelCaseToSnakeCase(error.constraints[key]),
                    ),
                  };
                }
                if (error.children?.length) {
                  return flattenErrors(error.children, path);
                }
                return [];
              });
            };

            const result = flattenErrors(errors);
            return new BadRequestException(result);
          },
        }),
    },
    {
      // Convert request keys to CamelCase
      provide: APP_INTERCEPTOR,
      useClass: RequestInterceptor,
    },
    {
      // Convert response keys to snake_case
      provide: APP_INTERCEPTOR,
      useClass: ResponseInterceptor,
    },
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
  ],
})
export class AppModule {}
