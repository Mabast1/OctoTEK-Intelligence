import { brandCliMessages } from './cli-message-branding'
import { formatBrowserActionEffects } from '../browser/browser-format'
import { prepareComputerCliJsonResult } from '../computer/computer-format'
import type { RuntimeRpcSuccess } from '../../shared/remote-runtime/rpc/runtime-rpc-envelope'

export function printResult<TResult>(
  response: RuntimeRpcSuccess<TResult>,
  json: boolean,
  formatter: (value: TResult) => string
): void {
  const branded = brandCliMessages(response)
  if (json) {
    console.log(JSON.stringify(prepareComputerCliJsonResult(branded), null, 2))
    return
  }
  console.log(formatter(branded.result) + formatBrowserActionEffects(branded.result))
}
