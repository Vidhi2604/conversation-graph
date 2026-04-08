import type { ConversationEvent } from '@/lib/types'
import QAScoreCard from './QAScoreCard'

interface CRMAction {
  action: string
  trigger: string
  result: string
  fields_pulled?: string[]
  fields_pushed?: string[]
}

interface DataExchange {
  pulled?: Record<string, unknown>
  pushed?: Record<string, unknown>
}

interface NodeDetailProps {
  event: ConversationEvent
}

const SENTIMENT_STYLES: Record<string, string> = {
  positive: 'bg-emerald-900/50 text-emerald-400 border border-emerald-800',
  neutral: 'bg-yellow-900/50 text-yellow-400 border border-yellow-800',
  negative: 'bg-red-900/50 text-red-400 border border-red-800',
}

const OUTCOME_STYLES: Record<string, string> = {
  converted: 'bg-emerald-900/50 text-emerald-400 border border-emerald-800',
  dropped: 'bg-red-900/50 text-red-400 border border-red-800',
  follow_up_needed: 'bg-amber-900/50 text-amber-400 border border-amber-800',
  in_progress: 'bg-blue-900/50 text-blue-400 border border-blue-800',
}

const CRM_ACTION_ICONS: Record<string, string> = {
  contact_lookup: '🔍',
  activity_logged: '📝',
  lead_score_updated: '📈',
  conversation_logged: '💬',
  deal_created: '🤝',
  deal_stage_updated: '🔀',
  deal_stage_unchanged: '⏸',
  deal_activity_updated: '🔄',
  task_created: '✅',
  task_completed: '✅',
  task_marked_overdue: '⚠️',
  call_logged: '📞',
  contact_screen_opened: '👁',
  note_added: '📌',
  sentiment_flag: '🚨',
  contact_tag_updated: '🏷',
  email_logged: '📧',
  sequence_step_advanced: '➡️',
}

function Badge({ label, className }: { label: string; className: string }) {
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium capitalize ${className}`}>
      {label.replace(/_/g, ' ')}
    </span>
  )
}

function SectionHeader({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
      {children}
    </p>
  )
}

function DataRow({ label, value }: { label: string; value: unknown }) {
  return (
    <div className="flex gap-2 text-xs">
      <span className="shrink-0 text-slate-500 w-28">{label}</span>
      <span className="text-slate-300 break-all">{String(value)}</span>
    </div>
  )
}

export default function NodeDetail({ event }: NodeDetailProps) {
  const meta = event.metadata as Record<string, unknown> | undefined
  const crmActions = (meta?.crm_actions ?? []) as CRMAction[]
  const dataExchange = (meta?.data_exchange ?? {}) as DataExchange

  return (
    <div className="space-y-5 text-sm overflow-y-auto max-h-[70vh] pr-1">

      {/* Event header */}
      <div>
        <p className="font-semibold text-slate-100 capitalize text-base">
          {event.type}
          <span className="text-slate-500 font-normal text-sm"> via {event.channel}</span>
        </p>
        <p className="text-xs text-slate-500 mt-0.5">
          {new Date(event.timestamp).toLocaleString('en-US', {
            weekday: 'short', month: 'short', day: 'numeric',
            hour: '2-digit', minute: '2-digit',
          })}
        </p>
      </div>

      {/* Signal badges */}
      <div className="flex flex-wrap gap-2">
        <Badge
          label={event.intent}
          className="bg-purple-900/50 text-purple-400 border border-purple-800"
        />
        <Badge
          label={event.sentiment}
          className={SENTIMENT_STYLES[event.sentiment] ?? ''}
        />
        {event.outcome && (
          <Badge label={event.outcome} className={OUTCOME_STYLES[event.outcome] ?? ''} />
        )}
        {typeof meta?.agent_name === 'string' && (
          <Badge
            label={`Agent: ${meta.agent_name}`}
            className="bg-slate-800 text-slate-400 border border-slate-700"
          />
        )}
        {typeof meta?.duration_seconds === 'number' && (
          <Badge
            label={`${Math.round(meta.duration_seconds / 60)}m ${meta.duration_seconds % 60}s`}
            className="bg-slate-800 text-slate-400 border border-slate-700"
          />
        )}
      </div>

      {/* Transcript snippet */}
      {event.transcript_snippet && (
        <div>
          <SectionHeader>Snapshot</SectionHeader>
          <p className="text-xs text-slate-400 leading-relaxed italic border-l-2 border-slate-700 pl-3">
            &ldquo;{event.transcript_snippet}&rdquo;
          </p>
        </div>
      )}

      {/* CRM Actions */}
      {crmActions.length > 0 && (
        <div>
          <SectionHeader>CRM Actions ({crmActions.length})</SectionHeader>
          <div className="space-y-3">
            {crmActions.map((action, i) => (
              <div
                key={i}
                className="rounded-lg border border-slate-800 bg-slate-950 p-3 space-y-1.5"
              >
                <div className="flex items-start gap-2">
                  <span className="text-sm leading-none mt-0.5">
                    {CRM_ACTION_ICONS[action.action] ?? '⚙️'}
                  </span>
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-slate-200 capitalize">
                      {action.action.replace(/_/g, ' ')}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      <span className="text-slate-600">Trigger:</span> {action.trigger}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      <span className="text-slate-600">Result:</span> {action.result}
                    </p>
                  </div>
                </div>

                {/* Fields pulled/pushed */}
                {(action.fields_pulled?.length || action.fields_pushed?.length) ? (
                  <div className="flex gap-4 pt-1 border-t border-slate-800">
                    {action.fields_pulled && action.fields_pulled.length > 0 && (
                      <div>
                        <p className="text-xs text-slate-600 mb-1">Pulled</p>
                        <div className="flex flex-wrap gap-1">
                          {action.fields_pulled.map((f) => (
                            <span key={f} className="rounded bg-blue-950 px-1.5 py-0.5 text-xs text-blue-400">
                              {f}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {action.fields_pushed && action.fields_pushed.length > 0 && (
                      <div>
                        <p className="text-xs text-slate-600 mb-1">Pushed</p>
                        <div className="flex flex-wrap gap-1">
                          {action.fields_pushed.map((f) => (
                            <span key={f} className="rounded bg-emerald-950 px-1.5 py-0.5 text-xs text-emerald-400">
                              {f}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Data Exchange summary */}
      {(dataExchange.pulled || dataExchange.pushed) && (
        <div>
          <SectionHeader>Data Exchange</SectionHeader>
          <div className="space-y-3">
            {dataExchange.pulled && Object.keys(dataExchange.pulled).length > 0 && (
              <div className="rounded-lg border border-blue-900/50 bg-blue-950/20 p-3">
                <p className="text-xs font-semibold text-blue-400 mb-2">← Pulled from CRM</p>
                <div className="space-y-1">
                  {Object.entries(dataExchange.pulled).map(([k, v]) => (
                    <DataRow key={k} label={k.replace(/_/g, ' ')} value={v} />
                  ))}
                </div>
              </div>
            )}
            {dataExchange.pushed && Object.keys(dataExchange.pushed).length > 0 && (
              <div className="rounded-lg border border-emerald-900/50 bg-emerald-950/20 p-3">
                <p className="text-xs font-semibold text-emerald-400 mb-2">→ Pushed to CRM</p>
                <div className="space-y-1">
                  {Object.entries(dataExchange.pushed).map(([k, v]) => (
                    <DataRow key={k} label={k.replace(/_/g, ' ')} value={v} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* QA score */}
      {event.qa && (
        <div>
          <SectionHeader>Call QA</SectionHeader>
          <QAScoreCard qa={event.qa} compact />
        </div>
      )}

    </div>
  )
}
