const isSameDay = (a, b) => a.toDateString() === b.toDateString()

// 10:45 am
export const clock = (date) => new Date(date).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })

// Today, Yesterday, or 25 Dec 2026
export const dayName = (date) => {
  const day = new Date(date)
  const today = new Date()
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000)

  if (isSameDay(day, today)) return 'Today'
  if (isSameDay(day, yesterday)) return 'Yesterday'
  return day.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

// Time for today's messages, and the day for older ones. Used in the left list.
export const shortTime = (date) => (isSameDay(new Date(date), new Date()) ? clock(date) : dayName(date))
