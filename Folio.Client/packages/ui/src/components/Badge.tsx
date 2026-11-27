import { Pill, type PillProps } from './Pill'

/** Badge is a Pill with the same sizing and layout across every screen. */
export type BadgeProps = PillProps

export function Badge(props: BadgeProps) {
  return <Pill {...props} />
}
