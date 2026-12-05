export function EmptyState({
  icon: Icon,
  title,
  description,
  actionText,
  onAction,
  className = '',
}) {
  return (
    <div className={`flex flex-col items-center justify-center text-center p-8 bg-white border border-slate-200/80 rounded-lg ${className}`}>
      {Icon && (
        <div className="w-10 h-10 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 mb-3">
          <Icon className="w-5 h-5" />
        </div>
      )}
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      {description && <p className="text-xs text-slate-500 max-w-sm mt-1 leading-relaxed">{description}</p>}
      {(actionText || props.actionLabel) && (onAction || props.onAction) && (
        <button
          onClick={onAction || props.onAction}
          className="mt-4 text-xs font-medium bg-slate-900 text-white hover:bg-slate-800 px-3 py-1.5 rounded-md transition-colors"
        >
          {actionText || props.actionLabel}
        </button>
      )}
    </div>
  )
}

export default EmptyState
