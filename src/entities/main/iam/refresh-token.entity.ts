import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../base.entity';
import { User } from './user.entity';

@Entity()
export class RefreshToken extends BaseEntity {
  @Index()
  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ length: 64, unique: true })
  tokenHash: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  selectedRole: string | null;

  @Column({ type: 'timestamp with time zone' })
  expiresAt: Date;

  @Column({ type: 'timestamp with time zone', nullable: true })
  revokedAt: Date | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  replacedByTokenHash: string | null;
}

export type TRefreshToken = InstanceType<typeof RefreshToken>;
