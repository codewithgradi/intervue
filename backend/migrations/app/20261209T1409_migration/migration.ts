#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/369255356489597199c680ea1292990216d0fba566f230a12667ffea691a65c9/contract';
import startContract from '../../snapshots/369255356489597199c680ea1292990216d0fba566f230a12667ffea691a65c9/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/8a915bc0631a53072f8392c80fce1aa8302e85bb954f02974d084cc6e497d369/contract';
import endContract from '../../snapshots/8a915bc0631a53072f8392c80fce1aa8302e85bb954f02974d084cc6e497d369/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [this.dropNotNull({ schema: 'public', table: 'user', column: 'role' })];
  }
}

MigrationCLI.run(import.meta.url, M);
