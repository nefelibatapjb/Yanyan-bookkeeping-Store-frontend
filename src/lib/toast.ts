import { AlertCircle } from 'lucide-react'
import React from 'react'
import { toast as sonnerToast } from 'sonner'

export const toast = {
  success: (msg: string) => sonnerToast.success(msg, {
    style: { backgroundColor: '#ecfdf5', color: '#065f46', border: '1px solid #6ee7b7' }
  }),
  error: (msg: string) => sonnerToast.error(msg, {
    style: { backgroundColor: '#fff1f2', color: '#9f1239', border: '1px solid #fda4af' }
  }),
  warning: (msg: string) => sonnerToast(msg, {
    icon: React.createElement(AlertCircle, { className: 'text-amber-800' }),
    style: { backgroundColor: '#fffbeb', color: '#92400e', border: '1px solid #fcd34d' }
  })
}