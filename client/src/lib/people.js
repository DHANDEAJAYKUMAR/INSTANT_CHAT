// People with new messages come first, like any chat app.
export const newestFirst = (a, b) => {
  const timeOf = (person) => new Date(person.lastMessage?.createdAt || 0).getTime()
  return timeOf(b) - timeOf(a) || Number(b.online) - Number(a.online) || a.fullName.localeCompare(b.fullName)
}
