import { createRoute } from '@tanstack/react-router'
import { rootRoute } from './__root'
import BrowseClient from '@/components/browse-client'

export const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: IndexPage,
})

function IndexPage() {
  return <BrowseClient />
}
