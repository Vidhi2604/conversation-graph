import { getSession } from './connection'

/**
 * All Cypher statements needed to initialize the ContextMesh graph schema.
 * Covers: uniqueness constraints, property indexes, and composite indexes
 * for multi-tenant filtering.
 *
 * Safe to run multiple times — all statements use IF NOT EXISTS.
 */

// ── Uniqueness constraints ──────────────────────────────────

const CONSTRAINTS = [
  // Core nodes
  'CREATE CONSTRAINT customer_id IF NOT EXISTS FOR (c:Customer) REQUIRE c.id IS UNIQUE',
  'CREATE CONSTRAINT agent_id IF NOT EXISTS FOR (a:Agent) REQUIRE a.id IS UNIQUE',
  'CREATE CONSTRAINT interaction_id IF NOT EXISTS FOR (i:Interaction) REQUIRE i.id IS UNIQUE',

  // ContextMesh nodes
  'CREATE CONSTRAINT decision_trace_id IF NOT EXISTS FOR (d:DecisionTrace) REQUIRE d.id IS UNIQUE',
  'CREATE CONSTRAINT commitment_id IF NOT EXISTS FOR (cm:Commitment) REQUIRE cm.id IS UNIQUE',
  'CREATE CONSTRAINT policy_id IF NOT EXISTS FOR (p:Policy) REQUIRE p.id IS UNIQUE',
  'CREATE CONSTRAINT entity_id IF NOT EXISTS FOR (e:Entity) REQUIRE e.id IS UNIQUE',
]

// ── Property indexes for common lookups ─────────────────────

const INDEXES = [
  // Customer lookups
  'CREATE INDEX customer_phone IF NOT EXISTS FOR (c:Customer) ON (c.phone_number)',
  'CREATE INDEX customer_workspace IF NOT EXISTS FOR (c:Customer) ON (c.workspace_id)',

  // Interaction time-range queries
  'CREATE INDEX interaction_timestamp IF NOT EXISTS FOR (i:Interaction) ON (i.timestamp)',
  'CREATE INDEX interaction_workspace IF NOT EXISTS FOR (i:Interaction) ON (i.workspace_id)',
  'CREATE INDEX interaction_type IF NOT EXISTS FOR (i:Interaction) ON (i.type)',

  // Agent lookups
  'CREATE INDEX agent_workspace IF NOT EXISTS FOR (a:Agent) ON (a.workspace_id)',

  // DecisionTrace queries
  'CREATE INDEX trace_timestamp IF NOT EXISTS FOR (d:DecisionTrace) ON (d.timestamp)',
  'CREATE INDEX trace_workspace IF NOT EXISTS FOR (d:DecisionTrace) ON (d.workspace_id)',
  'CREATE INDEX trace_type IF NOT EXISTS FOR (d:DecisionTrace) ON (d.type)',

  // Commitment tracking
  'CREATE INDEX commitment_status IF NOT EXISTS FOR (cm:Commitment) ON (cm.status)',
  'CREATE INDEX commitment_deadline IF NOT EXISTS FOR (cm:Commitment) ON (cm.deadline)',
  'CREATE INDEX commitment_workspace IF NOT EXISTS FOR (cm:Commitment) ON (cm.workspace_id)',

  // Policy lookups
  'CREATE INDEX policy_name IF NOT EXISTS FOR (p:Policy) ON (p.name)',
  'CREATE INDEX policy_workspace IF NOT EXISTS FOR (p:Policy) ON (p.workspace_id)',

  // Entity lookups
  'CREATE INDEX entity_type IF NOT EXISTS FOR (e:Entity) ON (e.type)',
  'CREATE INDEX entity_external_id IF NOT EXISTS FOR (e:Entity) ON (e.external_id)',
  'CREATE INDEX entity_workspace IF NOT EXISTS FOR (e:Entity) ON (e.workspace_id)',
]

// ── Schema init ─────────────────────────────────────────────

export async function initSchema(): Promise<{ constraints: number; indexes: number }> {
  const session = getSession()
  try {
    for (const stmt of CONSTRAINTS) {
      await session.run(stmt)
    }
    for (const stmt of INDEXES) {
      await session.run(stmt)
    }
    return { constraints: CONSTRAINTS.length, indexes: INDEXES.length }
  } finally {
    await session.close()
  }
}

export async function dropSchema(): Promise<void> {
  const session = getSession()
  try {
    // Drop all constraints and indexes by name
    const allNames = [
      ...CONSTRAINTS.map((s) => s.match(/(?:CONSTRAINT|INDEX)\s+(\S+)/)?.[1]).filter(Boolean),
      ...INDEXES.map((s) => s.match(/(?:CONSTRAINT|INDEX)\s+(\S+)/)?.[1]).filter(Boolean),
    ]
    for (const name of allNames) {
      await session.run(`DROP CONSTRAINT ${name} IF EXISTS`).catch(() => {})
      await session.run(`DROP INDEX ${name} IF EXISTS`).catch(() => {})
    }
  } finally {
    await session.close()
  }
}

/**
 * Verify schema by listing all constraints and indexes.
 */
export async function verifySchema(): Promise<{
  constraints: string[]
  indexes: string[]
}> {
  const session = getSession()
  try {
    const cResult = await session.run('SHOW CONSTRAINTS')
    const iResult = await session.run('SHOW INDEXES')
    return {
      constraints: cResult.records.map((r) => r.get('name') as string),
      indexes: iResult.records.map((r) => r.get('name') as string),
    }
  } finally {
    await session.close()
  }
}
