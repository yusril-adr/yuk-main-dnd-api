import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { EntityMetadata } from 'typeorm';
import dayjs from '@shared/utils/dayjs';
import {
  HOUSEKEEPING_DEFAULT_EXCLUDED_TABLES,
  HOUSEKEEPING_RETENTION_YEARS,
} from '../schedulers/housekeeping/housekeeping.config';

export type THousekeepingOptions = {
  excludedTables?: readonly string[];
  retentionYears?: number;
};

export type THousekeepingResult = {
  totalDeleted: number;
  deletedByTable: Record<string, number>;
};

@Injectable()
export class HousekeepingService {
  constructor(private readonly dataSource: DataSource) {}

  async cleanup(options?: THousekeepingOptions): Promise<THousekeepingResult> {
    const retentionYears =
      options?.retentionYears ?? HOUSEKEEPING_RETENTION_YEARS;
    const cutoff = dayjs().subtract(retentionYears, 'year').toDate();

    // Default exclusions always apply; options only add more tables.
    const excludedTables = new Set(
      [
        ...HOUSEKEEPING_DEFAULT_EXCLUDED_TABLES,
        ...(options?.excludedTables ?? []),
      ].map((table) => table.toLowerCase()),
    );

    const targets = this.dataSource.entityMetadatas.filter(
      (meta) =>
        Boolean(meta.deleteDateColumn) &&
        !excludedTables.has(meta.tableName.toLowerCase()),
    );

    const deletedByTable: Record<string, number> = {};
    let totalDeleted = 0;

    // Children are deleted before their parents, one level at a time.
    await this.sortDeletionLevels(targets).reduce(async (previous, level) => {
      await previous;
      const counts = await Promise.all(
        level.map((meta) => this.deleteExpiredRows(meta, cutoff)),
      );
      level.forEach((meta, index) => {
        deletedByTable[meta.tableName] = counts[index];
        totalDeleted += counts[index];
      });
    }, Promise.resolve());

    return { totalDeleted, deletedByTable };
  }

  // Kahn's algorithm: a table is placed on a level once every target table
  // referencing it has been placed on an earlier level.
  private sortDeletionLevels(targets: EntityMetadata[]): EntityMetadata[][] {
    const targetNames = new Set(targets.map((meta) => meta.tableName));
    const parentsByChild = new Map<string, Set<string>>(
      targets.map((meta) => [meta.tableName, new Set<string>()]),
    );
    const pendingChildren = new Map<string, number>(
      targets.map((meta) => [meta.tableName, 0]),
    );

    for (const meta of targets) {
      for (const fk of meta.foreignKeys) {
        const parent = fk.referencedEntityMetadata.tableName;
        if (parent === meta.tableName || !targetNames.has(parent)) {
          continue;
        }
        const parents = parentsByChild.get(meta.tableName)!;
        if (!parents.has(parent)) {
          parents.add(parent);
          pendingChildren.set(parent, pendingChildren.get(parent)! + 1);
        }
      }
    }

    const byName = (a: EntityMetadata, b: EntityMetadata) =>
      a.tableName.localeCompare(b.tableName);
    const levels: EntityMetadata[][] = [];
    let remaining = [...targets].sort(byName);

    while (remaining.length > 0) {
      let level = remaining.filter(
        (meta) => pendingChildren.get(meta.tableName) === 0,
      );
      // Cyclic references: fall back to the remaining tables in name order.
      if (level.length === 0) {
        level = remaining;
      }
      levels.push(level);

      const levelNames = new Set(level.map((meta) => meta.tableName));
      for (const meta of level) {
        for (const parent of parentsByChild.get(meta.tableName)!) {
          pendingChildren.set(parent, pendingChildren.get(parent)! - 1);
        }
      }
      remaining = remaining.filter((meta) => !levelNames.has(meta.tableName));
    }

    return levels;
  }

  private async deleteExpiredRows(
    meta: EntityMetadata,
    cutoff: Date,
  ): Promise<number> {
    const escape = (identifier: string) =>
      this.dataSource.driver.escape(identifier);
    const deleteColumn = meta.deleteDateColumn!.databaseName;

    const conditions = [
      `target.${escape(deleteColumn)} IS NOT NULL`,
      `target.${escape(deleteColumn)} < $1`,
      ...this.buildReferenceGuards(meta),
    ];

    const result = await this.dataSource.query<[unknown[], number]>(
      `DELETE FROM ${escape(meta.tableName)} target WHERE ${conditions.join(' AND ')}`,
      [cutoff],
    );

    return result[1] ?? 0;
  }

  // Rows still referenced by a foreign key that does not cascade or set null
  // are skipped instead of failing the delete.
  private buildReferenceGuards(meta: EntityMetadata): string[] {
    const escape = (identifier: string) =>
      this.dataSource.driver.escape(identifier);

    return this.dataSource.entityMetadatas.flatMap((referencing) =>
      referencing.foreignKeys
        .filter((fk) => {
          const onDelete = (fk.onDelete ?? 'NO ACTION').toUpperCase();
          return (
            fk.referencedEntityMetadata.tableName === meta.tableName &&
            onDelete !== 'CASCADE' &&
            onDelete !== 'SET NULL'
          );
        })
        .map((fk) => {
          const matches = fk.columns.map(
            (column, index) =>
              `ref.${escape(column.databaseName)} = target.${escape(fk.referencedColumns[index].databaseName)}`,
          );
          if (referencing.tableName === meta.tableName) {
            const notSameRow = referencing.primaryColumns
              .map(
                (column) =>
                  `ref.${escape(column.databaseName)} <> target.${escape(column.databaseName)}`,
              )
              .join(' OR ');
            matches.push(`(${notSameRow})`);
          }
          return `NOT EXISTS (SELECT 1 FROM ${escape(referencing.tableName)} ref WHERE ${matches.join(' AND ')})`;
        }),
    );
  }
}
