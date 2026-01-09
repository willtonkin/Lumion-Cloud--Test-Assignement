'use client'

import { useEffect, useRef, useState } from 'react'

interface ResizableDividerProps {
  onResize: (width: number) => void
  initialWidth?: number
  minWidth?: number
  maxWidth?: number
  className?: string
}

export function ResizableDivider({
  onResize,
  initialWidth = 300,
  minWidth = 200,
  maxWidth = 600,
  className = '',
}: ResizableDividerProps) {
  const [isDragging, setIsDragging] = useState(false)
  const dividerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return

      const newWidth = e.clientX
      const clampedWidth = Math.max(minWidth, Math.min(maxWidth, newWidth))
      onResize(clampedWidth)
    }

    const handleTouchMove = (e: TouchEvent) => {
      if (!isDragging) return

      const touch = e.touches[0]
      if (touch) {
        const newWidth = touch.clientX
        const clampedWidth = Math.max(minWidth, Math.min(maxWidth, newWidth))
        onResize(clampedWidth)
      }
    }

    const handleMouseUp = () => {
      setIsDragging(false)
    }

    const handleTouchEnd = () => {
      setIsDragging(false)
    }

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
      document.addEventListener('touchmove', handleTouchMove, { passive: false })
      document.addEventListener('touchend', handleTouchEnd)
      document.body.style.cursor = 'col-resize'
      document.body.style.userSelect = 'none'
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
      document.removeEventListener('touchmove', handleTouchMove)
      document.removeEventListener('touchend', handleTouchEnd)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
  }, [isDragging, minWidth, maxWidth, onResize])

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  return (
    <div
      ref={dividerRef}
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
      className={`cursor-col-resize bg-border hover:bg-primary/30 active:bg-primary/50 transition-colors flex items-center justify-center group ${className} ${
        isDragging ? 'bg-primary/50' : ''
      }`}
      style={{ width: '8px', marginLeft: '-2px', marginRight: '-2px' }}
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize panels"
    >
      <div className="w-0.5 h-full bg-border group-hover:bg-primary/50 transition-colors" />
    </div>
  )
}

