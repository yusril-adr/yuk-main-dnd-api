import { Injectable } from '@nestjs/common';
import { FileStatusEnum } from '@modules/Global/enum/file-status.enum';
import { StorageService } from '@modules/Global/services/storage.service';
import { FileRepository } from '../repositories/file.repository';

const TEMPORARY_FILE_MAX_AGE_IN_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class FileCleanupService {
  constructor(
    private readonly fileRepository: FileRepository,
    private readonly storageService: StorageService,
  ) {}

  async cleanup(): Promise<number> {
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
      return 0;
    }

    // Delete from storage first so a storage failure keeps the DB rows for the next run.
    await this.storageService.deleteMany(files);

    const result = await this.fileRepository.delete(
      files.map((file) => file.id),
    );
    return result.affected ?? 0;
  }
}
