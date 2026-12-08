// `orca plugin check` renders the panel once per scenario with the real worker on a mock host.
import { defineCheck } from 'orca/testing'
import { sampleState } from './fixtures'

export default defineCheck({
  fresh: {},
  withLessons: { storage: { state: sampleState(Date.now()) } },
  reviewTab: {
    storage: { state: sampleState(Date.now()) },
    persisted: { plugin: { tab: 'review' } }
  },
  conceptsTab: {
    storage: { state: sampleState(Date.now()) },
    persisted: { plugin: { tab: 'concepts' } }
  },
  progressTab: {
    storage: { state: sampleState(Date.now()) },
    persisted: { plugin: { tab: 'progress' } }
  }
})
