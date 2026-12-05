export function Badge({
  children,
  variant = 'neutral',
  size = 'md',
  className = '',
  icon: Icon,
}) {
  const base = 'inline-flex items-center font-medium rounded-md select-none'

  const variants = {
    neutral: 'bg-slate-100 text-slate-700 border border-slate-200/80',
    brand: 'bg-blue-50 text-blue-700 border border-blue-200/80',
    success: 'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
    warning: 'bg-amber-50 text-amber-800 border border-amber-200/80',
    danger: 'bg-rose-50 text-rose-700 border border-rose-200/80',
    purple: 'bg-purple-50 text-purple-700 border border-purple-200/80',
    dark: 'bg-slate-900 text-slate-100 border border-slate-800',
  }

  const sizes = {
    sm: 'text-[11px] px-1.5 py-0.5 gap-1 leading-none',
    md: 'text-xs px-2 py-0.5 gap-1.5 leading-none',
    lg: 'text-xs px-2.5 py-1 gap-1.5 leading-none',
  }

  return (
    <span className={`${base} ${variants[variant] || variants.neutral} ${sizes[size] || sizes.md} ${className}`}>
      {Icon && <Icon className="w-3 h-3 shrink-0" />}
      {children}
    </span>
  )
}

export default Badge
