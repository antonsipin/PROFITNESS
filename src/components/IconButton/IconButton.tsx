import type { ButtonHTMLAttributes, ReactNode } from 'react'
import styles from './IconButton.module.scss'

type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> & {
  label: string
  children: ReactNode
}

export function IconButton({ children, label, className = '', type = 'button', ...props }: IconButtonProps) {
  return <button {...props} type={type} className={`${styles.button} icon-button ${className}`.trim()} aria-label={label}>{children}</button>
}
