import { Logger } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { FileCleanupService } from '@modules/File/services/file-cleanup.service';
import { CleanupFilesCommand } from './cleanup-files.command';

@CommandHandler(CleanupFilesCommand)
export class CleanupFilesHandler implements ICommandHandler<
  CleanupFilesCommand,
  null
> {
  private readonly logger = new Logger(CleanupFilesHandler.name);

  constructor(private readonly fileCleanupService: FileCleanupService) {}

  async execute(): Promise<null> {
    const deletedCount = await this.fileCleanupService.cleanup();
    this.logger.log(`Cleanup files successfully: ${deletedCount} deleted`);
    return null;
  }
}
