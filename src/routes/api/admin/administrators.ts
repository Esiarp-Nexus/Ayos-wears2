import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

const InviteRequest = z.object({
  email: z.string().trim().email().max(254),
}).strict()

const RevokeRequest = z.object({
  email: z.string().trim().email().max(254),
}).strict()

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

async function authorizedAdministrator(request: Request) {
  const supabaseUrl = process.env.SUPABASE_URL
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY
  const authorization = request.headers.get('authorization')
  if (!supabaseUrl || !serviceRole || !authorization?.startsWith('Bearer ')) return null

  const token = authorization.slice('Bearer '.length)
  const userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { apikey: serviceRole, Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(8_000),
  })
  if (!userResponse.ok) return null
  const user = await userResponse.json() as { id?: string }
  if (!user.id) return null

  const profileResponse = await fetch(
    `${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=role,email`,
    {
      headers: { apikey: serviceRole, Authorization: `Bearer ${serviceRole}` },
      signal: AbortSignal.timeout(8_000),
    },
  )
  if (!profileResponse.ok) return null
  const profiles = await profileResponse.json() as Array<{ role?: string; email?: string }>
  if (profiles[0]?.role !== 'administrator') return null
  return { id: user.id, email: profiles[0].email || '' }
}

export const Route = createFileRoute('/api/admin/administrators')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const supabaseUrl = process.env.SUPABASE_URL
        const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY
        if (!supabaseUrl || !serviceRole) {
          return json(503, { status: 'failed', message: 'Administrator management is not configured' })
        }

        let administrator: { id: string } | null
        try {
          administrator = await authorizedAdministrator(request)
        } catch {
          return json(502, { status: 'failed', message: 'Administrator access could not be verified' })
        }
        if (!administrator) return json(401, { status: 'failed', message: 'Unauthorized' })

        try {
          const response = await fetch(`${supabaseUrl}/rest/v1/rpc/list_administrators`, {
            method: 'POST',
            headers: { apikey: serviceRole, Authorization: `Bearer ${serviceRole}`, 'Content-Type': 'application/json' },
            body: '{}',
            signal: AbortSignal.timeout(8_000),
          })
          if (!response.ok) return json(502, { status: 'failed', message: 'Administrator list could not be loaded' })
          const data = await response.json()
          return json(200, { status: 'success', ...data })
        } catch {
          return json(502, { status: 'failed', message: 'Administrator list could not be loaded' })
        }
      },
      POST: async ({ request }) => {
        const supabaseUrl = process.env.SUPABASE_URL
        const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY
        if (!supabaseUrl || !serviceRole) {
          return json(503, { status: 'failed', message: 'Administrator management is not configured' })
        }

        let administrator: { id: string } | null
        try {
          administrator = await authorizedAdministrator(request)
        } catch {
          return json(502, { status: 'failed', message: 'Administrator access could not be verified' })
        }
        if (!administrator) return json(401, { status: 'failed', message: 'Unauthorized' })

        let input: unknown
        try {
          input = await request.json()
        } catch {
          return json(400, { status: 'failed', message: 'Invalid request' })
        }
        const parsed = InviteRequest.safeParse(input)
        if (!parsed.success) return json(400, { status: 'failed', message: 'A valid administrator email is required' })

        try {
          const response = await fetch(`${supabaseUrl}/rest/v1/rpc/manage_administrator`, {
            method: 'POST',
            headers: { apikey: serviceRole, Authorization: `Bearer ${serviceRole}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ p_email: parsed.data.email, p_inviter_id: administrator.id }),
            signal: AbortSignal.timeout(8_000),
          })
          if (!response.ok) return json(400, { status: 'failed', message: 'Administrator could not be added or invited' })
          const data = await response.json()
          return json(200, { status: 'success', ...data })
        } catch {
          return json(502, { status: 'failed', message: 'Administrator could not be added or invited' })
        }
      },
      DELETE: async ({ request }) => {
        const supabaseUrl = process.env.SUPABASE_URL
        const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY
        if (!supabaseUrl || !serviceRole) {
          return json(503, { status: 'failed', message: 'Administrator management is not configured' })
        }

        let administrator: { id: string } | null
        try {
          administrator = await authorizedAdministrator(request)
        } catch {
          return json(502, { status: 'failed', message: 'Administrator access could not be verified' })
        }
        if (!administrator) return json(401, { status: 'failed', message: 'Unauthorized' })

        let input: unknown
        try {
          input = await request.json()
        } catch {
          return json(400, { status: 'failed', message: 'Invalid request' })
        }
        const parsed = RevokeRequest.safeParse(input)
        if (!parsed.success) return json(400, { status: 'failed', message: 'A valid administrator email is required' })
        if (parsed.data.email.toLowerCase() === 'praisejahayodeji@gmail.com') {
          return json(400, { status: 'failed', message: 'The primary administrator cannot be removed' })
        }

        try {
          const response = await fetch(`${supabaseUrl}/rest/v1/rpc/revoke_administrator`, {
            method: 'POST',
            headers: { apikey: serviceRole, Authorization: `Bearer ${serviceRole}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ p_email: parsed.data.email, p_reviewer_id: administrator.id }),
            signal: AbortSignal.timeout(8_000),
          })
          if (!response.ok) return json(400, { status: 'failed', message: 'Administrator access could not be revoked' })
          const data = await response.json()
          return json(200, { status: 'success', ...data })
        } catch {
          return json(502, { status: 'failed', message: 'Administrator access could not be revoked' })
        }
      },
    },
  },
})
