interface NetlifyFunctionEvent {
  httpMethod: string
  headers: Record<string, string | undefined>
  body: string | null
}

interface NetlifyFunctionResponse {
  statusCode: number
  headers: Record<string, string>
  body: string
}

type NetlifyFunction = (event: NetlifyFunctionEvent) => NetlifyFunctionResponse | Promise<NetlifyFunctionResponse>

export function adaptNetlifyFunction(handler: NetlifyFunction) {
  return async ({ request }: { request: Request }) => {
    const headers: Record<string, string> = {}
    request.headers.forEach((value, key) => {
      headers[key] = value
    })

    const body = request.method === 'GET' || request.method === 'HEAD'
      ? null
      : await request.text()

    const response = await handler({
      httpMethod: request.method,
      headers,
      body,
    })

    return new Response(response.body, {
      status: response.statusCode,
      headers: response.headers,
    })
  }
}
