// eslint-disable-next-line @typescript-eslint/no-var-requires
const { approverKeyLabEnabled, isApproverKeyLabImport } = require('../../metro/isApproverKeyLabImport')

describe('approverKeyLabEnabled', () => {
  it('is on only for exactly 1', () => {
    expect(approverKeyLabEnabled({ KEYRING_APPROVER_TEST: '1' })).toBe(true)
  })

  it('is off when unset, empty or anything else (a default build)', () => {
    for (const value of [undefined, '', '0', 'true', 'yes', ' 1', '1 ', 'on']) {
      expect(approverKeyLabEnabled({ KEYRING_APPROVER_TEST: value })).toBe(false)
    }
    expect(approverKeyLabEnabled({})).toBe(false)
  })

  it('reads no other variable', () => {
    expect(approverKeyLabEnabled({ E2E_CLOCKS: 'short', ROOMS_SAMPLE: '1', ACTIVE_DEMO_PROFILE: 'all' })).toBe(false)
  })
})

describe('isApproverKeyLabImport', () => {
  const app = '/repo/app/App.tsx'
  const developer = '/repo/app/src/screens/Developer.tsx'

  it('matches the specifier App.tsx uses', () => {
    expect(isApproverKeyLabImport('./src/approver-key-lab', app)).toBe(true)
  })

  it('matches the Developer screen’s alias after babel has turned it into a relative path', () => {
    expect(isApproverKeyLabImport('../approver-key-lab', developer)).toBe(true)
    expect(isApproverKeyLabImport('@/approver-key-lab', developer)).toBe(true)
    expect(isApproverKeyLabImport('../approver-key-lab/index', developer)).toBe(true)
  })

  it('does not match the lab’s own files or other modules', () => {
    expect(isApproverKeyLabImport('./ApproverKeyTest', '/repo/app/src/approver-key-lab/index.tsx')).toBe(false)
    expect(isApproverKeyLabImport('../approver-key-lab', '/repo/app/src/approver-key-lab/DeveloperSection.tsx')).toBe(
      false,
    )
    expect(isApproverKeyLabImport('./src/demo-profiles', app)).toBe(false)
    expect(isApproverKeyLabImport('./src/approver-key-lab-notes', app)).toBe(false)
    expect(isApproverKeyLabImport('react', app)).toBe(false)
  })
})
