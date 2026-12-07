export type AttributeType = 'single' | 'multi' | 'number'

export interface Attribute {
  id: string
  label: string
  type: AttributeType
  /** Shown after numbers, e.g. "cm" */
  unit?: string
  /** Numbers only: a guess within this distance shows orange instead of red */
  tolerance?: number
}

export type AttributeValue = string | string[] | number

export interface Friend {
  id: string
  name: string
  nicknames: string[]
  /** Path relative to the site root, e.g. "friends/yassine.webp?v=123" */
  photo?: string
  values: Record<string, AttributeValue | undefined>
}

export interface Settings {
  /** YYYY-MM-DD — puzzle #1 */
  startDate: string
  /** IANA timezone used to decide when the day changes, e.g. "Africa/Casablanca" */
  timezone: string
}

export interface GameData {
  settings: Settings
  attributes: Attribute[]
  friends: Friend[]
}

export type TileStatus = 'correct' | 'partial' | 'wrong' | 'unknown'

export interface TileResult {
  status: TileStatus
  /** Numbers only: where the answer is relative to the guess */
  arrow?: 'up' | 'down'
}
