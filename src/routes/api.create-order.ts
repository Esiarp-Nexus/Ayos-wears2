import { createFileRoute } from '@tanstack/react-router'
import { handler } from '../../netlify/functions/create-order'
import { adaptNetlifyFunction } from '@/lib/server/netlify-function-adapter'

const handleRequest = adaptNetlifyFunction(handler)

export const Route = createFileRoute('/api/create-order')({
  server: {
    handlers: {
      ANY: handleRequest,
    },
  },
})
