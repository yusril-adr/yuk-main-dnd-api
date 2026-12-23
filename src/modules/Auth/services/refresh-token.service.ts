import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, IsNull, LessThan, Not, Repository } from 'typeorm';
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

  async revokeOthersForUser(userId: string, sessionId: string): Promise<void> {
    await this.refreshTokenRepository.update(
      { user: { id: userId }, id: Not(sessionId), revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }

  async deleteExpired(): Promise<number> {
    // Hard delete expired tokens only; revoked but unexpired rows are kept
    // so refresh token reuse detection still works.
    const result = await this.refreshTokenRepository.delete({
      expiresAt: LessThan(new Date()),
    });
    return result.affected ?? 0;
  }
}
