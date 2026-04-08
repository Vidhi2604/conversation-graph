# Conversation Graph™

> A conversation-first data layer that turns every click, message, intent, and decision into a single, queryable timeline of the user journey.

---

## What We're Building

A system that takes a user ID or call ID as input and reconstructs the full user journey by stitching together all interactions — clicks, messages, calls — into one connected timeline. Each event is enriched with AI-generated context (intent, sentiment, outcome), making the journey not just traceable but explainable.

Users can then query the timeline using natural language prompts: *"Why did this user drop off?"*, *"How many touchpoints before conversion?"*

---

## MVP Scope

### Input
- User ID or Call ID

### Output (4 core features)

#### 1. Conversation Timeline (Graph View)
- Visualize the journey as a connected flow
- Nodes = interactions (click, chat, call, follow-up)
- Edges = transitions between interactions
- Each node shows: type, timestamp, channel

#### 2. AI Enrichment Per Node
- **Intent**: Inquiry / Pricing / Complaint / Demo / Objection
- **Sentiment**: Positive / Neutral / Negative
- **Outcome**: Converted / Dropped / Follow-up needed

#### 3. Journey Insights (3 Key Metrics)
- Total touchpoints count
- Entry point + drop-off / conversion point
- Re-entry point (if user came back)

#### 4. QA Score (for calls)
- Score 0–100
- Evaluated on: greeting, tone/empathy, clarity, objection handling, closing
- 2–3 lines of feedback per call

#### 5. Prompt Query Interface (Differentiator)
- Natural language input: *"Summarize this user's journey"*, *"Where did they drop?"*
- AI answers using the enriched timeline as context

---

## Data Model

```json
{
  "user_id": "u_123",
  "journey": [
    {
      "id": "e_1",
      "type": "click",
      "channel": "ad",
      "timestamp": "2024-01-10T10:00:00Z",
      "intent": "inquiry",
      "sentiment": "neutral",
      "outcome": null
    },
    {
      "id": "e_2",
      "type": "chat",
      "channel": "whatsapp",
      "timestamp": "2024-01-10T10:15:00Z",
      "intent": "pricing",
      "sentiment": "positive",
      "outcome": null,
      "transcript_snippet": "Hi, I'd like to know more about pricing..."
    },
    {
      "id": "e_3",
      "type": "call",
      "channel": "phone",
      "timestamp": "2024-01-10T11:00:00Z",
      "intent": "demo",
      "sentiment": "negative",
      "outcome": "dropped",
      "transcript": "...",
      "qa_score": 62,
      "qa_feedback": [
        "Agent interrupted customer twice",
        "No clear next step offered",
        "Good product knowledge demonstrated"
      ]
    }
  ]
}
```

---

## Tech Stack (Recommended)

| Layer | Choice |
|-------|--------|
| Frontend | Next.js + Tailwind |
| Graph Visualization | React Flow |
| Backend | Node.js (Express) or Next.js API routes |
| AI (enrichment + QA + query) | Claude API (claude-sonnet-4-6) |
| Data | Mock JSON / local store (no DB needed for MVP) |

---

## What NOT to Build (MVP)

- Real-time streaming / Kafka pipelines
- Multi-channel API integrations (use mock data)
- Custom ML models (use LLM prompts)
- Neo4j or graph databases (simple JSON is enough)
- Multi-agent orchestration
- Billing / SaaS infrastructure
- Complex analytics dashboards

---

## Demo Flow (3 minutes)

1. Enter a User ID
2. See the conversation graph render — nodes + edges across channels
3. Click a node → see intent, sentiment, outcome
4. View the journey summary: touchpoints, drop-off, re-entry
5. Click a call node → see QA score + feedback
6. Type a prompt: *"Why did this user drop off?"* → AI answers using timeline context

---

## Win Condition

> "We made one thing insanely clear and impressive."

Not: *we built a lot*
But: *the journey of a user is instantly understandable*
