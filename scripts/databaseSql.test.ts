import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

import { afterEach, describe, expect, test } from 'bun:test'

import { generateDatabaseSql } from './databaseSql.mjs'

const roots: string[] = []
function fixture() {
  const root = mkdtempSync(path.join(tmpdir(), 'giapha-sql-'))
  roots.push(root)
  mkdirSync(path.join(root, 'docs', 'migrations'), { recursive: true })
  writeFileSync(path.join(root, 'docs', 'schema.sql'), '-- Gia phả\nSELECT 1;')
  return root
}

afterEach(() => {
  for (const root of roots.splice(0))
    rmSync(root, { recursive: true, force: true })
})

describe('database SQL build packaging', () => {
  test('generates a schema-only array when there are no extra migrations', async () => {
    const root = fixture()
    const output = generateDatabaseSql(root)
    const { default: definitions } = await import(pathToFileURL(output).href)
    expect(definitions).toHaveLength(1)
    expect(definitions[0].id).toBe('docs/schema.sql')
  })

  test('imports the SQL after the source docs have been removed', async () => {
    const root = fixture()
    const migrations = path.join(root, 'docs', 'migrations')
    const sql = "-- quote ' and backtick ` and ${value}\nSELECT 'Tiếng Việt';"
    writeFileSync(path.join(migrations, '202602.sql'), sql)
    writeFileSync(path.join(migrations, '202601.sql'), 'SELECT 2;')
    writeFileSync(path.join(migrations, 'README.md'), 'not SQL')

    const output = generateDatabaseSql(root)
    rmSync(path.join(root, 'docs'), { recursive: true })
    const { default: definitions } = await import(pathToFileURL(output).href)

    expect(definitions.map((entry: { id: string }) => entry.id)).toEqual([
      'docs/schema.sql',
      'docs/migrations/202601.sql',
      'docs/migrations/202602.sql'
    ])
    expect(definitions[0].sql).toBe('-- Gia phả\nSELECT 1;')
    expect(definitions[2].sql).toBe(sql)
  })

  test('picks up a new migration on the next build', () => {
    const root = fixture()
    const output = generateDatabaseSql(root)
    const before = readFileSync(output, 'utf8')
    writeFileSync(
      path.join(root, 'docs', 'migrations', '202603.sql'),
      'SELECT 3;'
    )
    generateDatabaseSql(root)
    expect(readFileSync(output, 'utf8')).not.toBe(before)
    expect(readFileSync(output, 'utf8')).toContain('docs/migrations/202603.sql')
  })

  test('fails the build when the schema is missing', () => {
    const root = fixture()
    rmSync(path.join(root, 'docs', 'schema.sql'))
    expect(() => generateDatabaseSql(root)).toThrow()
  })

  test('fails the build when the migrations directory is missing', () => {
    const root = fixture()
    rmSync(path.join(root, 'docs', 'migrations'), { recursive: true })
    expect(() => generateDatabaseSql(root)).toThrow()
  })

  test('rejects empty SQL before publishing a generated module', () => {
    for (const file of ['docs/schema.sql', 'docs/migrations/202603.sql']) {
      const root = fixture()
      writeFileSync(path.join(root, file), '  \n')
      expect(() => generateDatabaseSql(root)).toThrow(
        `Database SQL file is empty: ${file}`
      )
    }
  })
})
