#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/3195b7a99b16200778a1fc991f77c56802070cde4f1dbba8c67fa3c75c826ec4/contract';
import startContract from '../../snapshots/3195b7a99b16200778a1fc991f77c56802070cde4f1dbba8c67fa3c75c826ec4/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/369255356489597199c680ea1292990216d0fba566f230a12667ffea691a65c9/contract';
import endContract from '../../snapshots/369255356489597199c680ea1292990216d0fba566f230a12667ffea691a65c9/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [this.dropNotNull({ schema: 'public', table: 'user', column: 'last_loged_out_at' })];
  }
}

MigrationCLI.run(import.meta.url, M);
