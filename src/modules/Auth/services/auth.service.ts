import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import * as jwt from 'jsonwebtoken';
import {
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DataSource,
  EntityManager,
  IsNull,
  LessThan,
  Repository,
} from 'typeorm';
import { RefreshToken } from '@entities/main/iam/refresh-token.entity';
import { RefreshTokenInput } from '../commands/refresh-token/refresh-token.input';
import { LogoutInput } from '../commands/logout/logout.input';
import { RefreshTokenService } from './refresh-token.service';
import { TJWTPayload } from '@shared/types/jwt-payload.type';
import dayjs from '@shared/utils/dayjs';
import { RolePermissionRepository } from '@modules/Iam/Role/repositories/role-permission.repository';
import { UserRepository } from '@modules/Iam/User/repositories/user.repository';
import { User } from '@entities/main/iam/user.entity';
import { StorageService } from '@modules/Global/services/storage.service';
import { LoginInput } from '../commands/login/login.input';
import { LoginOutput } from '../commands/login/login.output';
import { PermissionEnum } from '@shared/enums/permission.enum';
import { GetMeOutput } from '../queries/get-me/get-me.output';

@Injectable()
export class AuthService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly rolePermissionRepository: RolePermissionRepository,
    private readonly storageService: StorageService,
    private readonly configService: ConfigService,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepository: Repository<RefreshToken>,
    private readonly dataSource: DataSource,
    private readonly refreshTokenService: RefreshTokenService,
  ) {}

  async loginByPassword({
    identifier,
    password,
  }: LoginInput): Promise<LoginOutput> {
    const user = await this.userRepository.findOne({
      where: [{ email: identifier }, { username: identifier }],
      relations: {
        userRoles: { role: true },
        avatarFile: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException(
        'Email, username or password is incorrect',
      );
    }

    // Guests have no password and cannot log in. Same message as a bad
    // password so guest accounts are not distinguishable at login.
    if (user.isGuest || !user.password) {
      throw new UnauthorizedException(
        'Email, username or password is incorrect',
      );
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException(
        'Email, username or password is incorrect',
      );
    }

    const availableRoles = this.getAvailableRoles(user);
    if (!availableRoles.length) {
      throw new ForbiddenException('User has no roles assigned');
    }

    const selectedRole = availableRoles.length === 1 ? availableRoles[0] : null;
    await this.loadSelectedRolePermissions(user, selectedRole);
    return this.issueAccessToken(
      user,
      selectedRole,
      await this.createRefreshToken(user.id, selectedRole),
    );
  }

  async switchRole(
    roleKey: string,
    currentUser: TJWTPayload,
  ): Promise<LoginOutput> {
    const user = await this.userRepository.findOne({
      where: { id: currentUser.id },
      relations: {
        userRoles: { role: true },
        avatarFile: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const availableRoles = this.getAvailableRoles(user);
    if (!availableRoles.includes(roleKey)) {
      throw new ForbiddenException('Role is not available for this user');
    }

    await this.loadSelectedRolePermissions(user, roleKey);
    return this.issueAccessToken(user, roleKey);
  }

  async loginByAccessToken(token: string): Promise<GetMeOutput> {
    const decoded = jwt.verify(
      token,
      this.configService.get<string>('ACCESS_TOKEN_KEY') as string,
    ) as TJWTPayload;

    const user = await this.userRepository.findOne({
      where: { id: decoded.id },
      relations: {
        userRoles: { role: true },
        avatarFile: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    await this.loadSelectedRolePermissions(user, decoded.selectedRole);
    const permissions = this.getRolePermissions(user, decoded.selectedRole);

    let avatarUrl: string | undefined = undefined;
    if (user.avatarFile) {
      avatarUrl = this.storageService.getPublicUrlSync(user.avatarFile);
    }
    const availableRoles = this.getAvailableRoles(user);
    const actionList = {
      isCanRequestDm:
        user.isGuest !== true &&
        permissions.includes(PermissionEnum.PLAYER_BOARD_VIEW) &&
        !availableRoles.includes('dungeon-master'),
    };
    return new GetMeOutput({
      user,
      selectedRole: decoded.selectedRole,
      permissions,
      avatarUrl,
      actionList,
    });
  }

  private getAvailableRoles(user: User): string[] {
    return (user.userRoles ?? [])
      .map((userRole) => userRole.role?.key)
      .filter((key): key is string => Boolean(key));
  }

  private async loadSelectedRolePermissions(
    user: User,
    selectedRole: string | null,
  ): Promise<void> {
    if (!selectedRole) {
      return;
    }

    const selectedUserRole = (user.userRoles ?? []).find(
      (userRole) => userRole.role?.key === selectedRole,
    );
    if (!selectedUserRole?.role) {
      return;
    }

    selectedUserRole.role.rolePermissions =
      await this.rolePermissionRepository.findByRoleId(
        selectedUserRole.role.id,
      );
  }

  private getRolePermissions(
    user: User,
    selectedRole: string | null,
  ): string[] {
    const selectedUserRole = selectedRole
      ? (user.userRoles ?? []).find(
          (userRole) => userRole.role?.key === selectedRole,
        )
      : undefined;

    const permissions = (selectedUserRole?.role?.rolePermissions ?? [])
      .map((rolePermission) => rolePermission.permission?.key)
      .filter((key): key is string => Boolean(key));

    return [...new Set(permissions)];
  }

  private issueAccessToken(
    user: User,
    selectedRole: string | null,
    refresh?: { refreshToken: string; refreshTokenExpiredAt: string },
  ): LoginOutput {
    const payload: TJWTPayload = {
      id: user.id,
      email: user.email ?? null,
      displayName: user.displayName,
      selectedRole,
      availableRoles: this.getAvailableRoles(user),
      permissions: this.getRolePermissions(user, selectedRole),
    };

    const accessExpiresIn = Number(
      this.configService.get('ACCESS_EXPIRES_IN_SECONDS') ?? 900,
    );
    const accessToken = jwt.sign(
      payload,
      this.configService.get<string>('ACCESS_TOKEN_KEY') as string,
      { expiresIn: accessExpiresIn },
    );
    const accessTokenExpiredAt = dayjs()
      .add(accessExpiresIn, 'second')
      .toISOString();

    let avatarUrl: string | undefined = undefined;
    if (user.avatarFile) {
      avatarUrl = this.storageService.getPublicUrlSync(user.avatarFile);
    }

    return new LoginOutput({
      user,
      selectedRole,
      accessToken,
      accessTokenExpiredAt,
      refreshToken: refresh?.refreshToken,
      refreshTokenExpiredAt: refresh?.refreshTokenExpiredAt,
      avatarUrl,
    });
  }

  async refresh({
    refreshToken,
    accessToken,
  }: RefreshTokenInput): Promise<LoginOutput> {
    const tokenHash = this.hashRefreshToken(refreshToken);
    let reuseDetected = false;
    let result: TRefreshResult | null = null;

    await this.dataSource.transaction(async (manager) => {
      const refreshTokenRepo = manager.getRepository(RefreshToken);
      // Lock the row so concurrent refreshes with the same token are serialized.
      const storedToken = await refreshTokenRepo
        .createQueryBuilder('refresh_token')
        .innerJoinAndSelect('refresh_token.user', 'user')
        .where('refresh_token.token_hash = :tokenHash', { tokenHash })
        .setLock('pessimistic_write', undefined, ['refresh_token'])
        .getOne();

      if (!storedToken) {
        throw new UnauthorizedException('Refresh token is invalid');
      }

      const userId = storedToken.user.id;

      if (storedToken.revokedAt || storedToken.replacedByTokenHash) {
        // Reuse of a rotated/revoked token: revoke every session of the user.
        await this.revokeAllForUser(userId, manager);
        reuseDetected = true;
        return;
      }

      if (storedToken.expiresAt.getTime() <= Date.now()) {
        throw new UnauthorizedException('Refresh token is invalid');
      }

      // Soft-deleted users are excluded by default.
      const fullUser = await manager.getRepository(User).findOne({
        where: { id: userId },
        relations: {
          userRoles: { role: true },
          avatarFile: true,
        },
      });
      if (!fullUser || fullUser.isGuest) {
        throw new UnauthorizedException('Refresh token is invalid');
      }

      const availableRoles = this.getAvailableRoles(fullUser);
      if (!availableRoles.length) {
        throw new ForbiddenException('User has no roles assigned');
      }

      const selectedRole = this.resolveRefreshSelectedRole(
        accessToken,
        fullUser.id,
        storedToken.selectedRole,
        availableRoles,
      );
      await this.loadSelectedRolePermissions(fullUser, selectedRole);

      const newRefresh = await this.createRefreshToken(
        fullUser.id,
        selectedRole,
        manager,
      );
      storedToken.revokedAt = new Date();
      storedToken.replacedByTokenHash = this.hashRefreshToken(
        newRefresh.refreshToken,
      );
      await refreshTokenRepo.save(storedToken);

      result = { user: fullUser, selectedRole, refresh: newRefresh };
    });

    if (reuseDetected || !result) {
      throw new UnauthorizedException('Refresh token is invalid');
    }

    const refreshed = result as TRefreshResult;
    return this.issueAccessToken(
      refreshed.user,
      refreshed.selectedRole,
      refreshed.refresh,
    );
  }

  async logout({ refreshToken }: LogoutInput): Promise<void> {
    // Idempotent: unknown or already revoked tokens are ignored.
    await this.refreshTokenRepository.update(
      { tokenHash: this.hashRefreshToken(refreshToken), revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }

  async revokeAllForUser(
    userId: string,
    manager?: EntityManager,
  ): Promise<void> {
    await this.refreshTokenService.revokeAllForUser(userId, manager);
  }

  private resolveRefreshSelectedRole(
    accessToken: string | undefined,
    userId: string,
    storedRole: string | null,
    availableRoles: string[],
  ): string | null {
    let candidate = storedRole;

    if (accessToken) {
      try {
        const decoded = jwt.verify(
          accessToken,
          this.configService.get<string>('ACCESS_TOKEN_KEY') as string,
          { ignoreExpiration: true },
        ) as TJWTPayload;
        if (decoded.id === userId) {
          candidate = decoded.selectedRole;
        }
      } catch {
        // Invalid access token: fall back to the role stored on the refresh token.
      }
    }

    if (candidate && availableRoles.includes(candidate)) {
      return candidate;
    }

    return availableRoles.length === 1 ? availableRoles[0] : null;
  }

  private async createRefreshToken(
    userId: string,
    selectedRole: string | null,
    manager?: EntityManager,
  ): Promise<{ refreshToken: string; refreshTokenExpiredAt: string }> {
    const refreshTokenRepo = manager
      ? manager.getRepository(RefreshToken)
      : this.refreshTokenRepository;

    // Opportunistic cleanup of this user's expired tokens.
    await refreshTokenRepo.delete({
      user: { id: userId },
      expiresAt: LessThan(new Date()),
    });

    const refreshExpiresIn = Number(
      this.configService.get('REFRESH_EXPIRES_IN_SECONDS') ?? 2592000,
    );
    const refreshToken = crypto.randomBytes(48).toString('base64url');
    const expiresAt = dayjs().add(refreshExpiresIn, 'second');

    await refreshTokenRepo.save(
      refreshTokenRepo.create({
        user: { id: userId } as User,
        tokenHash: this.hashRefreshToken(refreshToken),
        selectedRole,
        expiresAt: expiresAt.toDate(),
        revokedAt: null,
        replacedByTokenHash: null,
      }),
    );

    return {
      refreshToken,
      refreshTokenExpiredAt: expiresAt.toISOString(),
    };
  }

  private getRefreshTokenKey(): string {
    const key = this.configService.get<string>('REFRESH_TOKEN_KEY')?.trim();
    if (!key) {
      throw new InternalServerErrorException(
        'REFRESH_TOKEN_KEY is not configured',
      );
    }
    return key;
  }

  private hashRefreshToken(token: string): string {
    return crypto
      .createHmac('sha256', this.getRefreshTokenKey())
      .update(token)
      .digest('hex');
  }
}

type TRefreshResult = {
  user: User;
  selectedRole: string | null;
  refresh: { refreshToken: string; refreshTokenExpiredAt: string };
};
