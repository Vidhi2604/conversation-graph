'use client'

import { useCallback } from 'react'
import ReactFlow, {
  Background,
  BackgroundVariant,
  Position,
  type Node,
  type Edge,
  type NodeMouseHandler,
  useNodesState,
  useEdgesState,
} from 'reactflow'
import 'reactflow/dist/style.css'
import type { ConversationEvent } from '@/lib/types'
import { formatShortMonthDayUtc } from '@/lib/format-date'

interface ConversationGraphProps {
  events: ConversationEvent[]
  selectedEventId: string | null
  onNodeClick: (event: ConversationEvent) => void
}

const EVENT_ICONS: Record<string, string> = {
  click: '🖱',
  chat: '💬',
  call: '📞',
  email: '📧',
  whatsapp: '📱',
  follow_up: '🔄',
}

const OUTCOME_BG: Record<string, string> = {
  completed: '#14532d',
  dropped: '#450a0a',
  transferred: '#422006',
  follow_up_needed: '#422006',
  in_progress: '#172554',
  failed: '#450a0a',
}

function buildNodesAndEdges(
  events: ConversationEvent[],
  selectedEventId: string | null
): { nodes: Node[]; edges: Edge[] } {
  const sorted = [...events].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  )

  const dropOffId = sorted.find((e) => e.outcome === 'dropped' || e.outcome === 'failed')?.id
  const conversionId = sorted.find((e) => e.outcome === 'completed')?.id

  const nodes: Node[] = sorted.map((event, index) => {
    const isSelected = event.id === selectedEventId
    const isDropOff = event.id === dropOffId
    const isConversion = event.id === conversionId
    const bg = event.outcome ? OUTCOME_BG[event.outcome] ?? '#1e293b' : '#1e293b'

    // Border priority: selected > drop-off > conversion > sentiment
    let border = '2px solid #334155'
    let boxShadow = 'none'

    if (isSelected) {
      border = '2px solid #0ea5e9'
      boxShadow = '0 0 0 3px rgba(14,165,233,0.3)'
    } else if (isDropOff) {
      border = '2px solid #ef4444'
      boxShadow = '0 0 0 4px rgba(239,68,68,0.2)'
    } else if (isConversion) {
      border = '2px solid #22c55e'
      boxShadow = '0 0 0 4px rgba(34,197,94,0.2)'
    } else if (event.sentiment === 'positive') {
      border = '2px solid #22c55e44'
    } else if (event.sentiment === 'negative') {
      border = '2px solid #ef444444'
    }

    return {
      id: event.id,
      type: 'default',
      position: { x: 60, y: index * 120 },
      sourcePosition: Position.Bottom,
      targetPosition: Position.Top,
      data: { label: buildNodeLabel(event, isDropOff, isConversion) },
      style: {
        background: bg,
        border,
        borderRadius: '12px',
        padding: '10px 20px',
        minWidth: '220px',
        cursor: 'pointer',
        boxShadow,
      },
    }
  })

  const edges: Edge[] = sorted.slice(0, -1).map((event, index) => {
    const isDropEdge = event.id === dropOffId
    return {
      id: `e-${event.id}-${sorted[index + 1].id}`,
      source: event.id,
      target: sorted[index + 1].id,
      type: 'smoothstep',
      animated: sorted[index + 1].outcome === 'in_progress',
      label: isDropEdge ? 'dropped' : undefined,
      labelStyle: isDropEdge
        ? { fill: '#ef4444', fontSize: 10, fontWeight: 600 }
        : undefined,
      labelBgStyle: isDropEdge
        ? { fill: '#1e293b', fillOpacity: 0.8 }
        : undefined,
      style: {
        stroke: isDropEdge ? '#ef4444' : '#334155',
        strokeWidth: isDropEdge ? 2 : 2,
        strokeDasharray: isDropEdge ? '4 3' : undefined,
      },
    }
  })

  return { nodes, edges }
}

function buildNodeLabel(
  event: ConversationEvent,
  isDropOff: boolean,
  isConversion: boolean
): React.ReactNode {
  const icon = EVENT_ICONS[event.type] ?? '•'
  const date = formatShortMonthDayUtc(event.timestamp)

  return (
    <div className="flex items-center gap-3">
      <span className="text-2xl leading-none">{icon}</span>
      <div className="text-left flex-1">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-semibold text-slate-200 capitalize">{event.type}</span>
          <span className="text-slate-500 text-xs font-normal">· {event.agent_name}</span>
          {isDropOff && (
            <span className="ml-1 rounded-full bg-red-900 px-1.5 py-0.5 text-xs font-semibold text-red-400">
              drop
            </span>
          )}
          {isConversion && (
            <span className="ml-1 rounded-full bg-emerald-900 px-1.5 py-0.5 text-xs font-semibold text-emerald-400">
              completed
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-xs text-slate-500">{date}</span>
          {event.qa && (
            <span
              className={`text-xs font-bold ${
                event.qa.score >= 75
                  ? 'text-emerald-400'
                  : event.qa.score >= 50
                  ? 'text-yellow-400'
                  : 'text-red-400'
              }`}
            >
              QA {event.qa.score}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

export default function ConversationGraph({
  events,
  selectedEventId,
  onNodeClick,
}: ConversationGraphProps) {
  if (events.length === 0) {
    return (
      <div className="flex h-[min(400px,50vh)] min-h-[200px] items-center justify-center px-6 text-center text-sm text-slate-500">
        This customer is recognized in the workspace but has no voice calls logged yet, so there is
        no timeline to show.
      </div>
    )
  }

  const { nodes: initialNodes, edges: initialEdges } = buildNodesAndEdges(
    events,
    selectedEventId
  )

  const [nodes] = useNodesState(initialNodes)
  const [edges] = useEdgesState(initialEdges)

  const handleNodeClick = useCallback<NodeMouseHandler>(
    (_e, node) => {
      const event = events.find((ev) => ev.id === node.id)
      if (event) onNodeClick(event)
    },
    [events, onNodeClick]
  )

  // Re-apply selection style on top of initial nodes
  const styledNodes = nodes.map((n) => {
    if (n.id !== selectedEventId) return n
    return {
      ...n,
      style: {
        ...n.style,
        border: '2px solid #0ea5e9',
        boxShadow: '0 0 0 3px rgba(14,165,233,0.3)',
      },
    }
  })

  return (
    <ReactFlow
      nodes={styledNodes}
      edges={edges}
      onNodeClick={handleNodeClick}
      fitView
      fitViewOptions={{ padding: 0.3 }}
      nodesDraggable={false}
      nodesConnectable={false}
      elementsSelectable={false}
      zoomOnScroll={false}
      panOnScroll={false}
    >
      <Background color="#1e293b" variant={BackgroundVariant.Dots} gap={20} size={1} />
    </ReactFlow>
  )
}
