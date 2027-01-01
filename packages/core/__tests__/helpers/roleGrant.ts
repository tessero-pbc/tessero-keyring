/**
 * The unsigned body of a community role grant in the DTG Credentials v1 shape: a role VAC
 * (`AuthorityCredential`), which is what a community issues now.
 *
 * The older `CommunityRole` endorsement is refused from `LEGACY_DTG_SHAPE_UNTIL`, so a fixture built
 * in that shape and judged against the real clock stops working on that day. Only the suites that
 * test the old shape itself build it, each with the clock pinned (roleCardsBothShapes).
 */
export function roleGrantBody(grant: {
  id: string
  issuer: string
  subject: string
  role?: string
  validFrom: string
  validUntil: string
}) {
  return {
    '@context': ['https://www.w3.org/ns/credentials/v2', 'https://registry.trustoverip.org/dtg/context/v1'],
    type: ['VerifiableCredential', 'DTGCredential', 'AuthorityCredential'],
    id: grant.id,
    issuer: grant.issuer,
    issuerScope: 'public',
    validFrom: grant.validFrom,
    validUntil: grant.validUntil,
    credentialSubject: {
      id: grant.subject,
      authority: { scope: grant.issuer, actions: [`role:${grant.role ?? 'vetter'}`], maxAttenuation: 0 },
    },
  }
}
