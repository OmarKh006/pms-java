import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { CircleAlert, CircleCheck } from 'lucide-react'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [items, setItems] = useState([])

  const push = useCallback((type, message) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`
    setItems((list) => [...list, { id, type, message }])
    setTimeout(() => setItems((list) => list.filter((i) => i.id !== id)), 4500)
  }, [])

  const toast = useMemo(
    () => ({ success: (m) => push('success', m), error: (m) => push('error', m) }),
    [push],
  )

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-6">
        {items.map((i) => (
          <div
            key={i.id}
            role="status"
            className="pointer-events-auto flex max-w-sm items-start gap-2.5 rounded-xl border border-line bg-white px-4 py-3 text-sm shadow-xl"
          >
            {i.type === 'success' ? (
              <CircleCheck size={18} className="mt-0.5 shrink-0 text-ok" />
            ) : (
              <CircleAlert size={18} className="mt-0.5 shrink-0 text-high" />
            )}
            <span>{i.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
