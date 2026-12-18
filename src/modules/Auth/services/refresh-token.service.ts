import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, IsNull, Repository } from 'typeorm';
import { RefreshToken } from '@entities/main/iam/refresh-token.entity';

@Injectable()
export class RefreshTokenService {
  constructor(
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepository: Repository<RefreshToken>,
  ) {}

  async revokeAllForUser(
    userId: string,
    manager?: EntityManager,
  ): Promise<void> {
    const refreshTokenRepo = manager
      ? manager.getRepository(RefreshToken)
      : this.refreshTokenRepository;
    await refreshTokenRepo.update(
      { user: { id: userId }, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }
}
