import { Global, Module } from '@nestjs/common';
import { StorageService } from './services/storage.service';
import { SupabaseClientIntegration } from '@shared/libs/supabase/supabase-client.integration';
import { SupabaseStorageIntegration } from '@shared/libs/supabase/supabase-storage.integration';
import { UserAvatarPathService } from './services/user-avatar-path.service';
import { EventBannerPathService } from './services/event-banner-path.service';
import { StoryBannerPathService } from './services/story-banner-path.service';
import { AppConfigService } from './services/app-config.service';
import { QueueService } from './services/queue.service';
import { MemoryQueueIntegration } from '@shared/libs/queue/memory-queue.integration';
import { PgBossQueueIntegration } from '@shared/libs/queue/pgboss-queue.integration';
import { BullMqQueueIntegration } from '@shared/libs/queue/bullmq-queue.integration';

@Global()
@Module({
  providers: [
    StorageService,
    SupabaseClientIntegration,
    SupabaseStorageIntegration,
    UserAvatarPathService,
    StoryBannerPathService,
    EventBannerPathService,
    AppConfigService,
    QueueService,
    MemoryQueueIntegration,
    PgBossQueueIntegration,
    BullMqQueueIntegration,
  ],
  exports: [
    StorageService,
    SupabaseClientIntegration,
    SupabaseStorageIntegration,
    UserAvatarPathService,
    StoryBannerPathService,
    EventBannerPathService,
    AppConfigService,
    QueueService,
  ],
})
export class GlobalModule {}
