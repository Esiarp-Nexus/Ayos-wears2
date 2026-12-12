import { createFileRoute } from '@tanstack/react-router'
import { handler } from '../../netlify/functions/notifications'
import { adaptNetlifyFunction } from '@/lib/server/netlify-function-adapter'

const handleRequest = adaptNetlifyFunction(handler)

export const Route = createFileRoute('/api/notifications')({
  server: {
    handlers: {
      ANY: handleRequest,
    },
  },
})
