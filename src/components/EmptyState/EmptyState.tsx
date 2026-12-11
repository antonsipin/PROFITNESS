import type { ReactNode } from 'react'
import styles from './EmptyState.module.scss'

export function EmptyState({ icon, children, action }: { icon: ReactNode; children: ReactNode; action?: ReactNode }) {
  return <section className={`${styles.emptyState} my-training-empty`}>{icon}<p>{children}</p>{action}</section>
}
