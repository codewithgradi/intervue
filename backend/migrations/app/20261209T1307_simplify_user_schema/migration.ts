#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/3dfd5db922d4257e99755da5eb546a8d6386081902229ea36117c1098c317537/contract';
import endContract from '../../snapshots/3dfd5db922d4257e99755da5eb546a8d6386081902229ea36117c1098c317537/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/493299855b59485e735cf48cb8c8304e16eb083745d2f33ab0297723ce485582/contract';
import startContract from '../../snapshots/493299855b59485e735cf48cb8c8304e16eb083745d2f33ab0297723ce485582/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropTable({ schema: 'public', table: 'post' }),
      this.dropCheckConstraint({ schema: 'public', table: 'user', constraint: 'user_age_check' }),
      this.alterColumnType({
        schema: 'public',
        table: 'user',
        column: 'created_at',
        type: 'timestamptz(3)',
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
