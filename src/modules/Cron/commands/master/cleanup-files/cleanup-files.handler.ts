import { Logger } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { FileStatusEnum } from '@modules/Global/enum/file-status.enum';
import { StorageService } from '@modules/Global/services/storage.service';
import { FileRepository } from '@modules/File/repositories/file.repository';
import { CleanupFilesCommand } from './cleanup-files.command';

const TEMPORARY_FILE_MAX_AGE_IN_MS = 24 * 60 * 60 * 1000;

@CommandHandler(CleanupFilesCommand)
export class CleanupFilesHandler implements ICommandHandler<
  CleanupFilesCommand,
  null
> {
  private readonly logger = new Logger(CleanupFilesHandler.name);

  constructor(
    private readonly fileRepository: FileRepository,
    private readonly storageService: StorageService,
  ) {}

  async execute(): Promise<null> {
    const cutoff = new Date(Date.now() - TEMPORARY_FILE_MAX_AGE_IN_MS);

    // users, stories and events reference files with ON DELETE NO ACTION,
    // so files still referenced (including by soft-deleted parents) are skipped.
    const files = await this.fileRepository
      .createQueryBuilder('file')
      .withDeleted()
      .where(
        '(file.deletedAt IS NOT NULL OR (file.status = :temporary AND file.createdAt < :cutoff))',
        { temporary: FileStatusEnum.TEMPORARY, cutoff },
      )
      .andWhere(
        'NOT EXISTS (SELECT 1 FROM users u WHERE u.avatar_file_id = file.id)',
      )
      .andWhere(
        'NOT EXISTS (SELECT 1 FROM stories s WHERE s.banner_file_id = file.id)',
      )
      .andWhere(
        'NOT EXISTS (SELECT 1 FROM events e WHERE e.banner_file_id = file.id)',
      )
      .getMany();

    if (files.length === 0) {
      this.logger.log('Cleanup files successfully: 0 deleted');
      return null;
    }

    // Delete from storage first so a storage failure keeps the DB rows for the next run.
    await this.storageService.deleteMany(files);

    const result = await this.fileRepository.delete(
      files.map((file) => file.id),
    );
    const deletedCount = result.affected ?? 0;

    this.logger.log(`Cleanup files successfully: ${deletedCount} deleted`);
    return null;
  }
}
