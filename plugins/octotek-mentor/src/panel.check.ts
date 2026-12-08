// `orca plugin check` renders the panel once per scenario with the real worker on a mock host.
import { defineCheck } from 'orca/testing'
import { pausedState, sampleState, tutorState } from './fixtures'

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
  paused: { storage: { state: pausedState(Date.now()) } },
  conceptPageTrace: {
    storage: { state: sampleState(Date.now()) },
    persisted: { plugin: { tab: 'concepts', concept: 'async-await' } }
  },
  conceptPageFlowAndTutor: {
    storage: { state: tutorState(Date.now()) },
    persisted: { plugin: { tab: 'concepts', concept: 'try-catch' } }
  },
  progressTab: {
    storage: { state: sampleState(Date.now()) },
    persisted: { plugin: { tab: 'progress' } }
  }
})
