import definitions from './generated/databaseSql'

export function validateMigrationDefinitions(value: unknown) {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    value[0]?.id !== 'docs/schema.sql' ||
    value[0]?.file !== 'docs/schema.sql' ||
    value.some(
      (entry) =>
        !entry ||
        typeof entry.id !== 'string' ||
        !entry.id ||
        typeof entry.file !== 'string' ||
        !entry.file ||
        typeof entry.sql !== 'string' ||
        !entry.sql.trim()
    )
  ) {
    throw new Error(
      'Could not read the database initialization SQL bundle: missing or invalid SQL. Rebuild the application.'
    )
  }
  return value as Array<{ id: string; file: string; sql: string }>
}

// Shared by /setup and the install/upgrade actions. This module is only used
// by server entry points; the SQL stays in the deployed server code.
export function getMigrationDefinitions() {
  return validateMigrationDefinitions(definitions)
}

export function getDatabaseSqlBundle() {
  return [
    '-- GIAPHA-OS: schema + all migrations (idempotent bundle)',
    '-- Run this entire script once in Supabase SQL Editor.',
    '',
    ...getMigrationDefinitions().flatMap(({ file, sql }) => [
      `-- ${file}`,
      sql,
      ''
    ])
  ].join('\n')
}
