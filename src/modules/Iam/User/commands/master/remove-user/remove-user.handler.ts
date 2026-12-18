import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { User } from '@entities/main/iam/user.entity';
import { UserRepository } from '../../../repositories/user.repository';
import { RemoveUserCommand } from './remove-user.command';
import { RefreshTokenService } from '@modules/Auth/services/refresh-token.service';

@CommandHandler(RemoveUserCommand)
export class RemoveUserHandler implements ICommandHandler<RemoveUserCommand> {
  constructor(
    private readonly dataSource: DataSource,
    private readonly userRepository: UserRepository,
    private readonly refreshTokenService: RefreshTokenService,
  ) {}

  async execute(command: RemoveUserCommand): Promise<void> {
    const { id } = command;

    const userEntity = await this.userRepository.findOne({ where: { id } });
    if (!userEntity) {
      throw new NotFoundException(`User with id ${id} not found`);
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.getRepository(User).softDelete(id);
      await this.refreshTokenService.revokeAllForUser(id, manager);
    });
  }
}
