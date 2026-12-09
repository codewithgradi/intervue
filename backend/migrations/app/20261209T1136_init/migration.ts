#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/493299855b59485e735cf48cb8c8304e16eb083745d2f33ab0297723ce485582/contract';
import endContract from '../../snapshots/493299855b59485e735cf48cb8c8304e16eb083745d2f33ab0297723ce485582/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createTable({
        schema: 'public',
        table: 'post',
        columns: [
          col('author_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('published', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('title', 'character varying(200)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 200 } },
          }),
        ],
        constraints: [primaryKey(['id'], { name: 'post_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'user',
        columns: [
          col('age', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('email', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('name', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('role', 'text', {
            notNull: true,
            default: lit('member'),
            codecRef: { codecId: 'pg/text@1' },
          }),
        ],
        constraints: [
          primaryKey(['id'], { name: 'user_pkey' }),
          checkExpression('user_age_check', sql`(age >= 0)`),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'user',
        constraint: 'user_email_key',
        columns: ['email'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'post',
        index: 'post_author_id_idx',
        columns: ['author_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'post',
        index: 'post_published_idx',
        columns: ['title'],
        extras: { where: sql`published` },
      }),
      this.createIndex({
        schema: 'public',
        table: 'post',
        index: 'post_title_lower_idx',
        expression: sql`lower(title::text)`,
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'post',
        foreignKey: {
          name: 'post_author_id_fkey',
          columns: ['author_id'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.enableRowLevelSecurity({ schema: 'public', table: 'post' }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'post',
        policy: {
          naming: { kind: 'exact', name: 'post_read' },
          tableName: 'post',
          namespaceId: 'public',
          operation: 'select',
          roles: ['public'],
          using: sql`published`,
          permissive: true,
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
