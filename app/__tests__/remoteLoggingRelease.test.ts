/**
 * The legal texts and the store forms say a release build sends no remote logs. The logger is the one place that is
 * given the endpoint, so a release build (`__DEV__` false) must not give it one, whatever REMOTE_LOGGING_URL holds.
 */
const mockOptions = jest.fn()
const mockLoki = jest.fn()

jest.mock('react-native-config', () => ({
  __esModule: true,
  default: { REMOTE_LOGGING_URL: 'https://u:p@loki.example.com/push' },
}))
jest.mock('react-native-device-info', () => ({
  getApplicationName: () => 'Tessero Keyring',
  getBuildNumber: () => '1',
  getSystemName: () => 'iOS',
  getSystemVersion: () => '18',
  getVersion: () => '1.0',
}))
jest.mock('@bifold/remote-logs', () => ({
  RemoteLogger: class {
    // On, as a state restored from a development build would have it: the endpoint is still missing.
    remoteLoggingEnabled = true
    sessionId = 123456
    error = jest.fn()
    constructor(options: unknown) {
      mockOptions(options)
    }
  },
  lokiTransport: (...args: unknown[]) => mockLoki(...args),
}))
jest.mock('../src/utils/problemReport', () => ({ offerProblemReport: jest.fn() }))

const flags = global as unknown as { __DEV__: boolean }

const loadLogger = (dev: boolean): typeof import('../src/utils/logger') => {
  flags.__DEV__ = dev
  let loaded: unknown
  jest.isolateModules(() => {
    loaded = require('../src/utils/logger')
  })
  return loaded as typeof import('../src/utils/logger')
}

const error = { title: 'T', description: 'D', code: 1, message: 'M' } as never

describe('remote logging by build type', () => {
  const dev = flags.__DEV__
  beforeEach(() => jest.clearAllMocks())
  afterEach(() => {
    flags.__DEV__ = dev
  })

  it('gives a release build no endpoint, so a problem report sends nothing', () => {
    const { reportProblem } = loadLogger(false)
    expect(mockOptions).toHaveBeenCalledWith(expect.objectContaining({ lokiUrl: undefined }))
    reportProblem(error)
    expect(mockLoki).not.toHaveBeenCalled()
  })

  it('keeps the endpoint in a development build', () => {
    const { reportProblem } = loadLogger(true)
    expect(mockOptions).toHaveBeenCalledWith(expect.objectContaining({ lokiUrl: 'https://u:p@loki.example.com/push' }))
    reportProblem(error)
    expect(mockLoki).toHaveBeenCalledTimes(1)
  })
})
