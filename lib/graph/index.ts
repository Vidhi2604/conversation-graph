export { getSession, verifyConnectivity, closeDriver } from './connection'
export { initSchema, dropSchema, verifySchema } from './schema'
export {
  // Node operations
  upsertCustomer,
  getCustomerByPhone,
  getCustomerById,
  upsertAgent,
  upsertInteraction,
  getInteractionsByCustomer,
  createDecisionTrace,
  getTracesByCustomer,
  findPrecedents,
  createCommitment,
  getOpenCommitments,
  updateCommitmentStatus,
  getBreachingCommitments,
  upsertPolicy,
  upsertEntity,
  // Relationship operations
  linkCustomerToInteraction,
  linkAgentToInteraction,
  linkInteractionToTrace,
  linkTraceToPolicy,
  linkTracePrecedent,
  linkInteractionToCommitment,
  linkCommitmentToAgent,
  linkCommitmentToCustomer,
  linkInteractionSequence,
  linkTraceToEntity,
  // Context retrieval
  getCustomerContext,
} from './operations'
export type { CustomerContext } from './operations'
