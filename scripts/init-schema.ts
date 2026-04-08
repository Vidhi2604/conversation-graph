/**
 * Initialize the ContextMesh Neo4j schema.
 * Creates constraints and indexes. Safe to run multiple times.
 *
 * Usage: npx tsx scripts/init-schema.ts
 */

import 'dotenv/config'
import { initSchema, verifySchema, verifyConnectivity, closeDriver } from '../lib/graph'

async function main() {
  console.log('Connecting to Neo4j...')
  await verifyConnectivity()
  console.log('Connected.\n')

  console.log('Initializing schema...')
  const result = await initSchema()
  console.log(`Created ${result.constraints} constraints, ${result.indexes} indexes.\n`)

  console.log('Verifying schema...')
  const schema = await verifySchema()
  console.log('Constraints:', schema.constraints)
  console.log('Indexes:', schema.indexes)
  console.log('\nSchema initialization complete.')
}

main()
  .catch((err) => {
    console.error('Schema init failed:', err)
    process.exit(1)
  })
  .finally(() => closeDriver())
