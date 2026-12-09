#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/3195b7a99b16200778a1fc991f77c56802070cde4f1dbba8c67fa3c75c826ec4/contract';
import endContract from '../../snapshots/3195b7a99b16200778a1fc991f77c56802070cde4f1dbba8c67fa3c75c826ec4/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/3dfd5db922d4257e99755da5eb546a8d6386081902229ea36117c1098c317537/contract';
import startContract from '../../snapshots/3dfd5db922d4257e99755da5eb546a8d6386081902229ea36117c1098c317537/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropColumn({ schema: 'public', table: 'user', column: 'age' }),
      this.addColumn({
        schema: 'public',
        table: 'user',
        column: col('subcription', 'text', {
          default: lit('free'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumnWithTemporaryDefault({
        schema: 'public',
        table: 'user',
        column: 'last_loged_out_at',
        type: 'timestamptz(3)',
        temporaryDefault: sql`'epoch'`,
      }),
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'user',
        column: 'password',
        type: 'text',
      }),
      this.addUnique({
        schema: 'public',
        table: 'user',
        constraint: 'user_password_key',
        columns: ['password'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
