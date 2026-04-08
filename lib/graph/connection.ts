import neo4j, { type Driver, type Session } from 'neo4j-driver'

let driver: Driver | null = null

function getDriver(): Driver {
  if (driver) return driver

  const uri = process.env.NEO4J_URI
  const username = process.env.NEO4J_USERNAME
  const password = process.env.NEO4J_PASSWORD

  if (!uri || !username || !password) {
    throw new Error(
      'Missing Neo4j connection config. Set NEO4J_URI, NEO4J_USERNAME, and NEO4J_PASSWORD env vars.'
    )
  }

  driver = neo4j.driver(uri, neo4j.auth.basic(username, password))
  return driver
}

export function getSession(database?: string): Session {
  return getDriver().session({ database: database ?? 'neo4j' })
}

export async function verifyConnectivity(): Promise<void> {
  const d = getDriver()
  await d.verifyConnectivity()
}

export async function closeDriver(): Promise<void> {
  if (driver) {
    await driver.close()
    driver = null
  }
}
