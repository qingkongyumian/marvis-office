import { Container, Graphics, Text } from 'pixi.js'

export type KanbanIssue = {
  id: string
  title: string
  status: 'todo' | 'in_progress' | 'done' | 'blocked'
  assignee?: string
}

export type KanbanBoardController = {
  container: Container
  updateIssues: (issues: KanbanIssue[]) => void
}

export function useKanban() {
  const boardWidth = 600
  const boardHeight = 350
  const columnWidth = boardWidth / 3
  const padding = 16

  function createKanbanBoard(): KanbanBoardController {
    const container = new Container()
    
    // Background (Wall Board)
    const bg = new Graphics()
    bg.roundRect(0, 0, boardWidth, boardHeight, 12)
      .fill({ color: 0x222222, alpha: 0.85 })
      .stroke({ width: 4, color: 0x444444, alpha: 1 })
    container.addChild(bg)

    // Title
    const titleText = new Text({
      text: 'MULTICA TASK BOARD',
      style: {
        fontFamily: 'Arial, Helvetica, sans-serif',
        fontSize: 20,
        fontWeight: 'bold',
        fill: 0xffffff,
        letterSpacing: 2,
      }
    })
    titleText.x = boardWidth / 2 - titleText.width / 2
    titleText.y = padding
    container.addChild(titleText)

    // Columns
    const columns = [
      { id: 'todo', title: 'TODO', x: 0 },
      { id: 'in_progress', title: 'IN PROGRESS', x: columnWidth },
      { id: 'done', title: 'DONE', x: columnWidth * 2 }
    ]

    columns.forEach(col => {
      // Column Header
      const colTitle = new Text({
        text: col.title,
        style: {
          fontFamily: 'Arial',
          fontSize: 14,
          fontWeight: 'bold',
          fill: 0xaaaaaa,
        }
      })
      colTitle.x = col.x + columnWidth / 2 - colTitle.width / 2
      colTitle.y = padding + 35
      container.addChild(colTitle)

      // Column Divider
      if (col.x > 0) {
        const divider = new Graphics()
        divider.moveTo(col.x, padding + 30)
               .lineTo(col.x, boardHeight - padding)
               .stroke({ width: 2, color: 0x444444, alpha: 0.5 })
        container.addChild(divider)
      }
    })

    const cardsContainer = new Container()
    container.addChild(cardsContainer)

    function updateIssues(issues: KanbanIssue[]) {
      cardsContainer.removeChildren()
      
      const columnCounts = { todo: 0, in_progress: 0, done: 0, blocked: 0 }
      
      issues.forEach(issue => {
        let colId = issue.status
        if (colId === 'blocked') colId = 'in_progress' // Put blocked in progress column for now
        
        // Map status to column index safely
        const validColIds = ['todo', 'in_progress', 'done'] as const
        const safeColId = validColIds.includes(colId as any) ? colId as keyof typeof columnCounts : 'todo'

        const colIndex = columns.findIndex(c => c.id === safeColId)
        const count = columnCounts[safeColId]
        
        // Draw Issue Card
        const cardWidth = columnWidth - padding * 2
        const cardHeight = 40
        const card = new Container()
        
        const cardBg = new Graphics()
        const isBlocked = issue.status === 'blocked'
        const isDone = issue.status === 'done'
        const bgColor = isBlocked ? 0xaa3333 : (isDone ? 0x33aa33 : 0x3355aa)
        
        cardBg.roundRect(0, 0, cardWidth, cardHeight, 6)
              .fill({ color: bgColor, alpha: 0.9 })
        
        // Truncate title
        let displayTitle = issue.title
        if (displayTitle.length > 15) {
          displayTitle = displayTitle.substring(0, 14) + '...'
        }

        const text = new Text({
          text: displayTitle,
          style: {
            fontFamily: 'Arial',
            fontSize: 12,
            fill: 0xffffff,
          }
        })
        text.x = 8
        text.y = cardHeight / 2 - text.height / 2

        card.addChild(cardBg, text)
        card.x = columns[colIndex].x + padding
        card.y = padding + 60 + count * (cardHeight + 10)
        
        cardsContainer.addChild(card)
        columnCounts[safeColId]++
      })
    }

    return {
      container,
      updateIssues
    }
  }

  return {
    createKanbanBoard
  }
}
