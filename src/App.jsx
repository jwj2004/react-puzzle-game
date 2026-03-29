import { useState, useEffect, useRef } from 'react'
import './App.css'

const storage = {
  get: (key) => {
    try { return JSON.parse(localStorage.getItem(key) || '{}') } catch { return {} }
  },
  set: (key, val) => localStorage.setItem(key, JSON.stringify(val))
}

function App() {
  const [gridSize, setGridSize] = useState(3)
  const [imageUrl] = useState('https://picsum.photos/seed/my-puzzle/800/800')
  const [tiles, setTiles] = useState([])
  const [emptyPos, setEmptyPos] = useState({ x: 2, y: 2 })
  const [isWon, setIsWon] = useState(false)
  const [time, setTime] = useState(0)
  const [moves, setMoves] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [darkMode, setDarkMode] = useState(false)
  const [bestScores, setBestScores] = useState(storage.get('puzzleBestScores'))
  const [shareTip, setShareTip] = useState('')

  const timerRef = useRef(null)
  const fileInputRef = useRef(null)

  const initPuzzle = () => {
    const size = gridSize
    const newTiles = []

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (x === size - 1 && y === size - 1) continue
        newTiles.push({
          id: y * size + x,
          currentX: x,
          currentY: y,
          targetX: x,
          targetY: y,
        })
      }
    }

    const shuffled = shuffleTiles([...newTiles], size)
    setTiles(shuffled)
    setEmptyPos({ x: size - 1, y: size - 1 })
    setIsWon(false)
    setTime(0)
    setMoves(0)
    setIsPlaying(true)

    clearInterval(timerRef.current)
    timerRef.current = setInterval(() => setTime(p => p + 1), 1000)
  }

  const shuffleTiles = (tiles, size) => {
    const total = size * size - 1
    for (let i = total - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[tiles[i], tiles[j]] = [tiles[j], tiles[i]]
      tiles[i].currentX = i % size
      tiles[i].currentY = Math.floor(i / size)
      tiles[j].currentX = j % size
      tiles[j].currentY = Math.floor(j / size)
    }
    return tiles
  }

  const moveTile = (tile) => {
    if (isWon || !isPlaying) return
    const { x: ex, y: ey } = emptyPos
    const { currentX, currentY } = tile

    const isNeighbor =
      (currentX === ex && Math.abs(currentY - ey) === 1) ||
      (currentY === ey && Math.abs(currentX - ex) === 1)
    if (!isNeighbor) return

    const newTiles = tiles.map(t =>
      t.id === tile.id ? { ...t, currentX: ex, currentY: ey } : t
    )

    setTiles(newTiles)
    setEmptyPos({ x: currentX, y: currentY })
    setMoves(p => p + 1)
    checkWin(newTiles)
  }

  const checkWin = (currentTiles) => {
    const won = currentTiles.every(t =>
      t.currentX === t.targetX && t.currentY === t.targetY
    )
    if (won) {
      setIsWon(true)
      setIsPlaying(false)
      clearInterval(timerRef.current)

      const key = `size${gridSize}`
      const newBest = { ...bestScores }
      const record = { time, moves, date: new Date().toLocaleString() }

      if (!newBest[key] || record.time < newBest[key].time || (record.time === newBest[key].time && record.moves < newBest[key].moves)) {
        newBest[key] = record
        setBestScores(newBest)
        storage.set('puzzleBestScores', newBest)
      }
    }
  }

  const changeSize = (size) => {
    setGridSize(+size)
    setEmptyPos({ x: +size - 1, y: +size - 1 })
    initPuzzle()
  }

  const handleFileUpload = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    setImageUrl(url)
    initPuzzle()
  }

  const triggerUpload = () => fileInputRef.current?.click()

  const toggleDarkMode = () => {
    setDarkMode(p => !p)
    document.documentElement.classList.toggle('dark')
  }

  const handleShare = () => {
    const text = `🧩 我完成了 React 拼图！\n难度：${gridSize}×${gridSize}\n用时：${formatTime(time)}\n步数：${moves}`
    navigator.clipboard.writeText(text).then(() => {
      setShareTip('✅ 复制成功，快去分享吧！')
    }).catch(() => {
      setShareTip('❌ 复制失败')
    })
    setTimeout(() => setShareTip(''), 2000)
  }

  const formatTime = (s) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`
  }

  const resetScores = () => {
    if (confirm('确定清空所有记录？')) {
      setBestScores({})
      storage.set('puzzleBestScores', {})
    }
  }

  useEffect(() => {
    initPuzzle()
    return () => clearInterval(timerRef.current)
  }, [])

  return (
    <div className={`app ${darkMode ? 'dark' : ''}`}>
      <h1>🧩 React 拼图游戏</h1>

      <div className="info-bar">
        <div className="stats">
          <span>⏱️ {formatTime(time)}</span>
          <span>👣 {moves} 步</span>
        </div>
        <div className="best">
          🏆 {bestScores[`size${gridSize}`]
            ? `${formatTime(bestScores[`size${gridSize}`].time)} / ${bestScores[`size${gridSize}`].moves} 步`
            : '暂无记录'}
        </div>
      </div>

      <div className="control">
        <div className="buttons">
          <button onClick={triggerUpload}>📸 上传图片</button>
          <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileUpload} style={{ display: 'none' }} />

          <select value={gridSize} onChange={(e) => changeSize(e.target.value)}>
            <option value={3}>3×3</option>
            <option value={4}>4×4</option>
            <option value={5}>5×5</option>
          </select>

          <button onClick={initPuzzle}>🔄 重新开始</button>
          <button onClick={toggleDarkMode}>{darkMode ? '☀️' : '🌙'}</button>
          <button onClick={handleShare}>📤 分享</button>
          <button onClick={resetScores}>🗑️</button>
        </div>
        {shareTip && <div className="share-tip">{shareTip}</div>}
      </div>

      <div
        className="board"
        style={{
          gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))`
        }}
      >
        {tiles.map(t => (
          <div
            key={t.id}
            className="tile"
            style={{
              backgroundImage: `url(${imageUrl})`,
              backgroundSize: `${gridSize * 100}% ${gridSize * 100}%`,
              backgroundPosition: `${(100 / (gridSize - 1)) * t.targetX}% ${(100 / (gridSize - 1)) * t.targetY}%`,
              gridColumn: t.currentX + 1,
              gridRow: t.currentY + 1
            }}
            onClick={() => moveTile(t)}
          />
        ))}
        <div className="tile empty" style={{ gridColumn: emptyPos.x + 1, gridRow: emptyPos.y + 1 }} />
      </div>

      {isWon && (
        <div className="modal">
          <div className="modal-box">
            <h2>🎉 恭喜通关！</h2>
            <p>难度：{gridSize}×{gridSize}</p>
            <p>用时：{formatTime(time)}</p>
            <p>步数：{moves}</p>
            <button onClick={initPuzzle}>再来一局</button>
            <button onClick={handleShare}>分享</button>
          </div>
        </div>
      )}
    </div>
  )
}

export default App