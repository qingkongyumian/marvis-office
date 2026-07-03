import { ref, onMounted, onUnmounted } from 'vue'
export interface KanbanIssue {
  id: string
  title: string
  status: 'todo' | 'in_progress' | 'done' | 'blocked'
  assignee?: string
}

export function useMulticaSync(onIssueEvent?: (issue: KanbanIssue, eventName: string) => void) {
  const issues = ref<KanbanIssue[]>([])
  const ws = ref<WebSocket | null>(null)
  
  function connect() {
    // Connect to the Go Sync Gateway
    const socket = new WebSocket('ws://localhost:8081/ws')
    ws.value = socket

    socket.onopen = () => {
      console.log('[Multica Sync] Connected to Office Sync Gateway')
    }

    socket.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data)
        if (message.type === 'MULTICA_SYNC_EVENT') {
          const payload = message.payload
          console.log('[Multica Sync] Event:', payload)
          
          if (payload.event?.startsWith('issue.')) {
            handleIssueEvent(payload)
          }
        }
      } catch (e) {
        console.error('[Multica Sync] Error parsing message:', e)
      }
    }

    socket.onclose = () => {
      console.log('[Multica Sync] Disconnected. Reconnecting in 3s...')
      setTimeout(connect, 3000)
    }
  }

  function handleIssueEvent(payload: any) {
    const data = payload.Data || payload.data
    if (!data) return

    // Transform multica issue to kanban issue
    const issue: KanbanIssue = {
      id: data.id || String(Date.now()),
      title: data.title || data.name || 'Untitled Issue',
      status: mapStatus(data.status || data.state),
      assignee: data.assignee_id
    }

    if (payload.event === 'issue.created') {
      issues.value.push(issue)
    } else if (payload.event === 'issue.updated') {
      const idx = issues.value.findIndex(i => i.id === issue.id)
      if (idx !== -1) {
        issues.value[idx] = issue
      } else {
        issues.value.push(issue)
      }
    } else if (payload.event === 'issue.deleted') {
      issues.value = issues.value.filter(i => i.id !== issue.id)
    }
    
    if (onIssueEvent) {
      onIssueEvent(issue, payload.event)
    }
    
    // Trigger reactivity manually if needed, or vue ref array handles it
    issues.value = [...issues.value]
  }

  function mapStatus(rawStatus: string): KanbanIssue['status'] {
    const s = String(rawStatus).toLowerCase()
    if (s.includes('done') || s.includes('complete') || s.includes('closed')) return 'done'
    if (s.includes('progress') || s.includes('doing') || s.includes('active')) return 'in_progress'
    if (s.includes('block')) return 'blocked'
    return 'todo'
  }

  // Initial Mock Data removed since real data is flowing
  async function loadInitialData() {
    try {
      const res = await fetch('http://localhost:8081/api/v1/issues')
      const data = await res.json()
      if (Array.isArray(data)) {
        issues.value = data.map(item => ({
          id: item.id || String(Date.now()),
          title: item.title || 'Untitled Issue',
          status: mapStatus(item.status),
          assignee: item.assignee_id
        }))
      }
    } catch (e) {
      console.error('[Multica Sync] Error loading initial data:', e)
    }
  }

  onMounted(() => {
    loadInitialData()
    connect() // Connect to live WS
  })

  onUnmounted(() => {
    if (ws.value) {
      ws.value.close()
    }
  })

  return {
    issues
  }
}
