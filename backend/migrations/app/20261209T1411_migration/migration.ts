#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/21c9331945e4b42a239d88818dcfac96ec5e02a64732240dfcbbd5f35da13ff9/contract';
import endContract from '../../snapshots/21c9331945e4b42a239d88818dcfac96ec5e02a64732240dfcbbd5f35da13ff9/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/8a915bc0631a53072f8392c80fce1aa8302e85bb954f02974d084cc6e497d369/contract';
import startContract from '../../snapshots/8a915bc0631a53072f8392c80fce1aa8302e85bb954f02974d084cc6e497d369/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropConstraint({ schema: 'public', table: 'user', constraint: 'user_password_key' }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
