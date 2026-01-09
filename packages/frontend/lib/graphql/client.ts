/**
 * GraphQL client utility for making requests
 * Replaces Apollo Client with a simple fetch-based approach
 */

const GRAPHQL_ENDPOINT = 'http://localhost:3001/api/graphql'

export interface GraphQLResponse<T = any> {
  data?: T
  errors?: Array<{ message: string; extensions?: any }>
}

export interface GraphQLRequest {
  query: string
  variables?: Record<string, any>
}

/**
 * Execute a GraphQL query or mutation
 */
export async function graphqlRequest<T = any>(
  query: string,
  variables?: Record<string, any>
): Promise<GraphQLResponse<T>> {
  const response = await fetch(GRAPHQL_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include', // Include cookies for authentication
    body: JSON.stringify({
      query,
      variables,
    }),
  })

  if (!response.ok) {
    throw new Error(`GraphQL request failed: ${response.statusText}`)
  }

  return response.json()
}

