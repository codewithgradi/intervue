#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/21c9331945e4b42a239d88818dcfac96ec5e02a64732240dfcbbd5f35da13ff9/contract';
import startContract from '../../snapshots/21c9331945e4b42a239d88818dcfac96ec5e02a64732240dfcbbd5f35da13ff9/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/47f942cd2aaf3bc0ba63fc38db8b00fb839e9ffbbcd98c7744c6d89068b2aee4/contract';
import endContract from '../../snapshots/47f942cd2aaf3bc0ba63fc38db8b00fb839e9ffbbcd98c7744c6d89068b2aee4/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'refresh_token',
        columns: [
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('expires_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('replaced_by_id', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('revoked_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('token_hash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('user_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.setNotNull({ schema: 'public', table: 'user', column: 'name' }),
      this.addUnique({
        schema: 'public',
        table: 'refresh_token',
        constraint: 'refresh_token_replaced_by_id_key',
        columns: ['replaced_by_id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'refresh_token',
        constraint: 'refresh_token_token_hash_key',
        columns: ['token_hash'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'refresh_token',
        index: 'refresh_token_expires_at_idx_35365ada',
        columns: ['expires_at'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'refresh_token',
        index: 'refresh_token_user_id_idx_6c952402',
        columns: ['user_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'refresh_token',
        foreignKey: {
          name: 'refresh_token_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'refresh_token',
        foreignKey: {
          name: 'refresh_token_replaced_by_id_fkey',
          columns: ['replaced_by_id'],
          references: { schema: 'public', table: 'refresh_token', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
