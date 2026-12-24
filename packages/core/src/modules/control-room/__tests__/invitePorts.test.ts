/**
 * The port to the person's VTA works with the HCP developer switch off, so it sends the control room's two tasks only.
 */
import { HCP_GRANTS_REVOKE } from '../../connected-agents/hcp/types'
import { isHcpEnabled } from '../../connected-agents/hcp/hcpFlag'
import { vtaAgent } from '../../trust-tasks/module/vtaAgent'
import { setControlRoomEnabled } from '../controlRoomFlag'
import { HCP_GRANTS_ELECT } from '../invite/flow'
import { controlRoomVtaPort } from '../invite/ports'

jest.mock('@bifold/credo-tsp-adapter', () => ({}))

const task = jest.fn(async () => ({}))

beforeEach(() => {
  task.mockClear()
  jest.spyOn(vtaAgent, 'withAgentSession').mockImplementation(async (_agent, _vta, use) => use({ task } as never))
})
afterEach(() => {
  setControlRoomEnabled(false)
  jest.restoreAllMocks()
})

const port = () => controlRoomVtaPort({} as never, 'did:web:vta.example.org')

it('elects and revokes behind the control room switch alone, and sends nothing else', async () => {
  setControlRoomEnabled(true)
  expect(isHcpEnabled()).toBe(false)
  await port().task(HCP_GRANTS_ELECT, {})
  await port().task(HCP_GRANTS_REVOKE, {})
  expect(task).toHaveBeenCalledTimes(2)
  await expect(port().task('https://trusttasks.org/spec/hcp/entries/create/0.1', {})).rejects.toThrow()
  expect(task).toHaveBeenCalledTimes(2)
})

it('sends nothing with the control room switched off', async () => {
  await expect(port().task(HCP_GRANTS_REVOKE, {})).rejects.toThrow()
  expect(task).not.toHaveBeenCalled()
})
