import { type Session } from 'neo4j-driver'
import { getSession } from './connection'
import type {
  CustomerNode,
  AgentNode,
  InteractionNode,
  DecisionTrace,
  Commitment,
  Policy,
  GraphEntity,
} from '../types'

// ── Helpers ─────────────────────────────────────────────────

function toPlain<T>(record: Record<string, unknown>): T {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(record)) {
    // neo4j integers → JS numbers
    if (v && typeof v === 'object' && 'toNumber' in v && typeof (v as { toNumber: () => number }).toNumber === 'function') {
      out[k] = (v as { toNumber: () => number }).toNumber()
    } else {
      out[k] = v
    }
  }
  return out as T
}

async function withSession<T>(fn: (session: Session) => Promise<T>): Promise<T> {
  const session = getSession()
  try {
    return await fn(session)
  } finally {
    await session.close()
  }
}

// ════════════════════════════════════════════════════════════
// CUSTOMER operations
// ════════════════════════════════════════════════════════════

export async function upsertCustomer(customer: CustomerNode): Promise<CustomerNode> {
  return withSession(async (session) => {
    const result = await session.run(
      `MERGE (c:Customer {id: $id})
       SET c.phone_number = $phone_number,
           c.name = $name,
           c.workspace_id = $workspace_id,
           c.health_score = $health_score,
           c.first_seen = CASE WHEN c.first_seen IS NULL THEN $first_seen ELSE c.first_seen END,
           c.last_seen = $last_seen,
           c.total_interactions = $total_interactions
       RETURN c`,
      customer
    )
    return toPlain<CustomerNode>(result.records[0].get('c').properties)
  })
}

export async function getCustomerByPhone(
  phone: string,
  workspaceId: string
): Promise<CustomerNode | null> {
  return withSession(async (session) => {
    const result = await session.run(
      `MATCH (c:Customer {phone_number: $phone, workspace_id: $workspaceId})
       RETURN c LIMIT 1`,
      { phone, workspaceId }
    )
    if (result.records.length === 0) return null
    return toPlain<CustomerNode>(result.records[0].get('c').properties)
  })
}

export async function getCustomerById(id: string): Promise<CustomerNode | null> {
  return withSession(async (session) => {
    const result = await session.run('MATCH (c:Customer {id: $id}) RETURN c', { id })
    if (result.records.length === 0) return null
    return toPlain<CustomerNode>(result.records[0].get('c').properties)
  })
}

// ════════════════════════════════════════════════════════════
// AGENT operations
// ════════════════════════════════════════════════════════════

export async function upsertAgent(agent: AgentNode): Promise<AgentNode> {
  return withSession(async (session) => {
    const result = await session.run(
      `MERGE (a:Agent {id: $id})
       SET a.name = $name,
           a.type = $type,
           a.workspace_id = $workspace_id
       RETURN a`,
      agent
    )
    return toPlain<AgentNode>(result.records[0].get('a').properties)
  })
}

// ════════════════════════════════════════════════════════════
// INTERACTION operations
// ════════════════════════════════════════════════════════════

export async function upsertInteraction(interaction: InteractionNode): Promise<InteractionNode> {
  return withSession(async (session) => {
    const result = await session.run(
      `MERGE (i:Interaction {id: $id})
       SET i.type = $type,
           i.channel = $channel,
           i.timestamp = $timestamp,
           i.duration = $duration,
           i.direction = $direction,
           i.intent = $intent,
           i.sentiment = $sentiment,
           i.outcome = $outcome,
           i.transcript_snippet = $transcript_snippet,
           i.call_end_reason = $call_end_reason,
           i.human_transfer_status = $human_transfer_status,
           i.qa_score = $qa_score,
           i.workspace_id = $workspace_id
       RETURN i`,
      interaction
    )
    return toPlain<InteractionNode>(result.records[0].get('i').properties)
  })
}

export async function getInteractionsByCustomer(
  customerId: string
): Promise<InteractionNode[]> {
  return withSession(async (session) => {
    const result = await session.run(
      `MATCH (c:Customer {id: $customerId})-[:HAD_INTERACTION]->(i:Interaction)
       RETURN i ORDER BY i.timestamp ASC`,
      { customerId }
    )
    return result.records.map((r) => toPlain<InteractionNode>(r.get('i').properties))
  })
}

// ════════════════════════════════════════════════════════════
// DECISION TRACE operations
// ════════════════════════════════════════════════════════════

export async function createDecisionTrace(trace: DecisionTrace): Promise<DecisionTrace> {
  return withSession(async (session) => {
    const result = await session.run(
      `CREATE (d:DecisionTrace {
         id: $id,
         type: $type,
         description: $description,
         reasoning: $reasoning,
         confidence: $confidence,
         policy_applied: $policy_applied,
         approved_by: $approved_by,
         timestamp: $timestamp,
         workspace_id: $workspace_id,
         source_interaction_id: $source_interaction_id
       })
       RETURN d`,
      trace
    )
    return toPlain<DecisionTrace>(result.records[0].get('d').properties)
  })
}

export async function getTracesByCustomer(customerId: string): Promise<DecisionTrace[]> {
  return withSession(async (session) => {
    const result = await session.run(
      `MATCH (c:Customer {id: $customerId})-[:HAD_INTERACTION]->(i:Interaction)-[:PRODUCED]->(d:DecisionTrace)
       RETURN d ORDER BY d.timestamp ASC`,
      { customerId }
    )
    return result.records.map((r) => toPlain<DecisionTrace>(r.get('d').properties))
  })
}

export async function findPrecedents(
  traceType: string,
  workspaceId: string,
  limit: number = 10
): Promise<DecisionTrace[]> {
  return withSession(async (session) => {
    const result = await session.run(
      `MATCH (d:DecisionTrace {type: $traceType, workspace_id: $workspaceId})
       RETURN d ORDER BY d.timestamp DESC LIMIT $limit`,
      { traceType, workspaceId, limit }
    )
    return result.records.map((r) => toPlain<DecisionTrace>(r.get('d').properties))
  })
}

// ════════════════════════════════════════════════════════════
// COMMITMENT operations
// ════════════════════════════════════════════════════════════

export async function createCommitment(commitment: Commitment): Promise<Commitment> {
  return withSession(async (session) => {
    const result = await session.run(
      `CREATE (cm:Commitment {
         id: $id,
         description: $description,
         deadline: $deadline,
         status: $status,
         created_at: $created_at,
         fulfilled_at: $fulfilled_at,
         workspace_id: $workspace_id,
         source_interaction_id: $source_interaction_id,
         assigned_agent_id: $assigned_agent_id,
         customer_id: $customer_id
       })
       RETURN cm`,
      commitment
    )
    return toPlain<Commitment>(result.records[0].get('cm').properties)
  })
}

export async function getOpenCommitments(customerId: string): Promise<Commitment[]> {
  return withSession(async (session) => {
    const result = await session.run(
      `MATCH (cm:Commitment {customer_id: $customerId, status: 'open'})
       RETURN cm ORDER BY cm.deadline ASC`,
      { customerId }
    )
    return result.records.map((r) => toPlain<Commitment>(r.get('cm').properties))
  })
}

export async function updateCommitmentStatus(
  commitmentId: string,
  status: Commitment['status'],
  fulfilledAt?: string
): Promise<void> {
  return withSession(async (session) => {
    await session.run(
      `MATCH (cm:Commitment {id: $commitmentId})
       SET cm.status = $status,
           cm.fulfilled_at = $fulfilledAt`,
      { commitmentId, status, fulfilledAt: fulfilledAt ?? null }
    )
  })
}

export async function getBreachingCommitments(workspaceId: string): Promise<Commitment[]> {
  return withSession(async (session) => {
    const result = await session.run(
      `MATCH (cm:Commitment {workspace_id: $workspaceId, status: 'open'})
       WHERE cm.deadline IS NOT NULL AND cm.deadline < datetime().epochMillis
       RETURN cm ORDER BY cm.deadline ASC`,
      { workspaceId }
    )
    return result.records.map((r) => toPlain<Commitment>(r.get('cm').properties))
  })
}

// ════════════════════════════════════════════════════════════
// POLICY operations
// ════════════════════════════════════════════════════════════

export async function upsertPolicy(policy: Policy): Promise<Policy> {
  return withSession(async (session) => {
    const result = await session.run(
      `MERGE (p:Policy {id: $id})
       SET p.name = $name,
           p.version = $version,
           p.description = $description,
           p.workspace_id = $workspace_id
       RETURN p`,
      policy
    )
    return toPlain<Policy>(result.records[0].get('p').properties)
  })
}

// ════════════════════════════════════════════════════════════
// ENTITY operations
// ════════════════════════════════════════════════════════════

export async function upsertEntity(entity: GraphEntity): Promise<GraphEntity> {
  return withSession(async (session) => {
    const result = await session.run(
      `MERGE (e:Entity {id: $id})
       SET e.type = $type,
           e.name = $name,
           e.external_id = $external_id,
           e.source_system = $source_system,
           e.workspace_id = $workspace_id
       RETURN e`,
      entity
    )
    return toPlain<GraphEntity>(result.records[0].get('e').properties)
  })
}

// ════════════════════════════════════════════════════════════
// RELATIONSHIP operations
// ════════════════════════════════════════════════════════════

export async function linkCustomerToInteraction(
  customerId: string,
  interactionId: string
): Promise<void> {
  return withSession(async (session) => {
    await session.run(
      `MATCH (c:Customer {id: $customerId}), (i:Interaction {id: $interactionId})
       MERGE (c)-[:HAD_INTERACTION]->(i)`,
      { customerId, interactionId }
    )
  })
}

export async function linkAgentToInteraction(
  agentId: string,
  interactionId: string
): Promise<void> {
  return withSession(async (session) => {
    await session.run(
      `MATCH (a:Agent {id: $agentId}), (i:Interaction {id: $interactionId})
       MERGE (a)-[:HANDLED]->(i)`,
      { agentId, interactionId }
    )
  })
}

export async function linkInteractionToTrace(
  interactionId: string,
  traceId: string
): Promise<void> {
  return withSession(async (session) => {
    await session.run(
      `MATCH (i:Interaction {id: $interactionId}), (d:DecisionTrace {id: $traceId})
       MERGE (i)-[:PRODUCED]->(d)`,
      { interactionId, traceId }
    )
  })
}

export async function linkTraceToPolicy(traceId: string, policyId: string): Promise<void> {
  return withSession(async (session) => {
    await session.run(
      `MATCH (d:DecisionTrace {id: $traceId}), (p:Policy {id: $policyId})
       MERGE (d)-[:REFERENCED]->(p)`,
      { traceId, policyId }
    )
  })
}

export async function linkTracePrecedent(
  traceId: string,
  precedentTraceId: string
): Promise<void> {
  return withSession(async (session) => {
    await session.run(
      `MATCH (d:DecisionTrace {id: $traceId}), (p:DecisionTrace {id: $precedentTraceId})
       MERGE (d)-[:USED_PRECEDENT]->(p)`,
      { traceId, precedentTraceId }
    )
  })
}

export async function linkInteractionToCommitment(
  interactionId: string,
  commitmentId: string
): Promise<void> {
  return withSession(async (session) => {
    await session.run(
      `MATCH (i:Interaction {id: $interactionId}), (cm:Commitment {id: $commitmentId})
       MERGE (i)-[:CREATED_COMMITMENT]->(cm)`,
      { interactionId, commitmentId }
    )
  })
}

export async function linkCommitmentToAgent(
  commitmentId: string,
  agentId: string
): Promise<void> {
  return withSession(async (session) => {
    await session.run(
      `MATCH (cm:Commitment {id: $commitmentId}), (a:Agent {id: $agentId})
       MERGE (cm)-[:ASSIGNED_TO]->(a)`,
      { commitmentId, agentId }
    )
  })
}

export async function linkCommitmentToCustomer(
  commitmentId: string,
  customerId: string
): Promise<void> {
  return withSession(async (session) => {
    await session.run(
      `MATCH (cm:Commitment {id: $commitmentId}), (c:Customer {id: $customerId})
       MERGE (cm)-[:FOR]->(c)`,
      { commitmentId, customerId }
    )
  })
}

export async function linkInteractionSequence(
  fromInteractionId: string,
  toInteractionId: string
): Promise<void> {
  return withSession(async (session) => {
    await session.run(
      `MATCH (a:Interaction {id: $fromId}), (b:Interaction {id: $toId})
       MERGE (a)-[:NEXT]->(b)`,
      { fromId: fromInteractionId, toId: toInteractionId }
    )
  })
}

export async function linkTraceToEntity(traceId: string, entityId: string): Promise<void> {
  return withSession(async (session) => {
    await session.run(
      `MATCH (d:DecisionTrace {id: $traceId}), (e:Entity {id: $entityId})
       MERGE (d)-[:INVOLVED]->(e)`,
      { traceId, entityId }
    )
  })
}

// ════════════════════════════════════════════════════════════
// CONTEXT RETRIEVAL — the "Agent Memory" query
// ════════════════════════════════════════════════════════════

export interface CustomerContext {
  customer: CustomerNode
  recent_interactions: InteractionNode[]
  open_commitments: Commitment[]
  recent_decisions: DecisionTrace[]
  agents_involved: AgentNode[]
}

export async function getCustomerContext(
  customerId: string,
  interactionLimit: number = 20
): Promise<CustomerContext | null> {
  return withSession(async (session) => {
    // Customer
    const cResult = await session.run('MATCH (c:Customer {id: $id}) RETURN c', { id: customerId })
    if (cResult.records.length === 0) return null
    const customer = toPlain<CustomerNode>(cResult.records[0].get('c').properties)

    // Recent interactions
    const iResult = await session.run(
      `MATCH (c:Customer {id: $id})-[:HAD_INTERACTION]->(i:Interaction)
       RETURN i ORDER BY i.timestamp DESC LIMIT $limit`,
      { id: customerId, limit: interactionLimit }
    )
    const recent_interactions = iResult.records.map((r) =>
      toPlain<InteractionNode>(r.get('i').properties)
    )

    // Open commitments
    const cmResult = await session.run(
      `MATCH (cm:Commitment {customer_id: $id, status: 'open'})
       RETURN cm ORDER BY cm.deadline ASC`,
      { id: customerId }
    )
    const open_commitments = cmResult.records.map((r) =>
      toPlain<Commitment>(r.get('cm').properties)
    )

    // Recent decision traces
    const dResult = await session.run(
      `MATCH (c:Customer {id: $id})-[:HAD_INTERACTION]->(i:Interaction)-[:PRODUCED]->(d:DecisionTrace)
       RETURN d ORDER BY d.timestamp DESC LIMIT 10`,
      { id: customerId }
    )
    const recent_decisions = dResult.records.map((r) =>
      toPlain<DecisionTrace>(r.get('d').properties)
    )

    // Agents involved
    const aResult = await session.run(
      `MATCH (c:Customer {id: $id})-[:HAD_INTERACTION]->(i:Interaction)<-[:HANDLED]-(a:Agent)
       RETURN DISTINCT a`,
      { id: customerId }
    )
    const agents_involved = aResult.records.map((r) =>
      toPlain<AgentNode>(r.get('a').properties)
    )

    return { customer, recent_interactions, open_commitments, recent_decisions, agents_involved }
  })
}
