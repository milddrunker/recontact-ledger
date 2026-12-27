import {test} from 'node:test'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

test('short windows and the order scope have distinct review queues', () => {
  const output = execFileSync(process.execPath, ['field-test/verify.mjs', './recontact-preview.mjs'], {
    cwd: fileURLToPath(new URL('.', import.meta.url)), encoding: 'utf8'
  })
  assert.deepEqual(output.trim().split(/\r?\n/).slice(1), [
    '24,1,15,0,0', '48,2,24,1,9', '72,3,30,2,15', '168,4,40,3,25'
  ])
})
