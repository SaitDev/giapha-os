import { describe, expect, test } from 'bun:test'

import { validateMigrationDefinitions } from './databaseSql'

const schema = {
  id: 'docs/schema.sql',
  file: 'docs/schema.sql',
  sql: 'CREATE TABLE example (id integer);'
}

describe('database SQL registry validation', () => {
  test('accepts a schema-only bundle without additional migrations', () => {
    expect(validateMigrationDefinitions([schema])).toEqual([schema])
  })

  test('rejects absent, empty or malformed registry data with a clear error', () => {
    for (const value of [null, undefined, [], {}, [null], [{}]]) {
      expect(() => validateMigrationDefinitions(value)).toThrow(
        'Could not read the database initialization SQL bundle'
      )
    }
  })

  test('rejects a bundle missing its base schema', () => {
    expect(() =>
      validateMigrationDefinitions([
        { id: 'docs/migrations/one.sql', file: 'one.sql', sql: 'SELECT 1;' }
      ])
    ).toThrow('missing or invalid SQL')
  })

  test('rejects empty SQL and malformed entries instead of applying a partial bundle', () => {
    for (const migration of [
      { id: 'one.sql', file: 'one.sql', sql: '  \n' },
      { id: 'one.sql', file: 'one.sql', sql: null },
      { id: 'one.sql', sql: 'SELECT 1;' }
    ]) {
      expect(() => validateMigrationDefinitions([schema, migration])).toThrow(
        'missing or invalid SQL'
      )
    }
  })
})
