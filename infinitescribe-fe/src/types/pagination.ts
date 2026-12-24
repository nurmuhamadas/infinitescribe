/** A cursor-based page of resources. */
export interface CursorPage<T> {
  items: T[]
  next_cursor: string | null
  prev_cursor: string | null
}
