const TEXT_TYPES = ['text', 'search', 'email', 'password', 'number', 'tel', 'url']

/** 焦点在能打字的地方时，单键快捷键要让路；滑块、开关、单选不算。 */
export function isTyping(event: KeyboardEvent): boolean {
  const { target } = event
  if (target instanceof HTMLElement && target.isContentEditable) return true
  return target instanceof HTMLTextAreaElement || (target instanceof HTMLInputElement && TEXT_TYPES.includes(target.type))
}
