import { describe, expect, it } from 'vitest'
import { deploymentHref } from './deployment-hrefs'

describe('deployment hrefs', () => {
  it('gives a seeded Deployment its own pages', () => {
    const seeded = 'prod-us-east/checkout/checkout-api'
    expect(deploymentHref(seeded)).toBe('/deployments/prod-us-east/checkout/checkout-api')
    expect(deploymentHref(seeded, 'yaml')).toBe(
      '/deployments/prod-us-east/checkout/checkout-api/yaml',
    )
  })

  it('sends a Deployment created in the visit to the placeholder page, its key in the query', () => {
    const created = 'prod-us-east/checkout/my-api'
    expect(deploymentHref(created)).toBe(
      '/deployments/created?cluster=prod-us-east&namespace=checkout&name=my-api',
    )
    expect(deploymentHref(created, 'events')).toBe(
      '/deployments/created?cluster=prod-us-east&namespace=checkout&name=my-api&tab=events',
    )
  })

  it('keeps a slash in the name instead of dropping what follows it', () => {
    expect(deploymentHref('prod-us-east/checkout/a/b')).toBe(
      '/deployments/created?cluster=prod-us-east&namespace=checkout&name=a%2Fb',
    )
  })
})
