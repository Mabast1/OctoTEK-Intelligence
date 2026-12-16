// Our own SKILL.md for each template skill, written into a template bot's home.
import type { BotTemplateSkill } from '../../shared/bots/bot-templates'
import { SKILL as bugReproduction } from './bot-template-skills/bug-reproduction'
import { SKILL as ciFailureTriage } from './bot-template-skills/ci-failure-triage'
import { SKILL as dependencyUpgrade } from './bot-template-skills/dependency-upgrade'
import { SKILL as feedbackThemes } from './bot-template-skills/feedback-themes'
import { SKILL as incidentTimeline } from './bot-template-skills/incident-timeline'
import { SKILL as issueTriage } from './bot-template-skills/issue-triage'
import { SKILL as prReviewChecklist } from './bot-template-skills/pr-review-checklist'
import { SKILL as releaseNotesStyle } from './bot-template-skills/release-notes-style'
import { SKILL as releaseReadiness } from './bot-template-skills/release-readiness'
import { SKILL as securityChecklist } from './bot-template-skills/security-checklist'
import { SKILL as specFormat } from './bot-template-skills/spec-format'
import { SKILL as statusBrief } from './bot-template-skills/status-brief'
import { SKILL as workspaceHygiene } from './bot-template-skills/workspace-hygiene'
// Pintella role packs.
import { SKILL as submittalReview } from './bot-template-skills/submittal-review'
import { SKILL as loadCalcCheck } from './bot-template-skills/load-calc-check'
import { SKILL as equipmentSchedule } from './bot-template-skills/equipment-schedule'
import { SKILL as rfiSubmittalLog } from './bot-template-skills/rfi-submittal-log'
import { SKILL as accountBrief } from './bot-template-skills/account-brief'
import { SKILL as followUpEmail } from './bot-template-skills/follow-up-email'
import { SKILL as pipelineHygiene } from './bot-template-skills/pipeline-hygiene'
import { SKILL as proposalOutline } from './bot-template-skills/proposal-outline'
import { SKILL as designCritique } from './bot-template-skills/design-critique'
import { SKILL as researchSynthesis } from './bot-template-skills/research-synthesis'
import { SKILL as handoffSpec } from './bot-template-skills/handoff-spec'
import { SKILL as itTicketTriage } from './bot-template-skills/it-ticket-triage'
import { SKILL as runbookFormat } from './bot-template-skills/runbook-format'
import { SKILL as accessReview } from './bot-template-skills/access-review'
import { SKILL as closeChecklist } from './bot-template-skills/close-checklist'
import { SKILL as varianceAnalysis } from './bot-template-skills/variance-analysis'
import { SKILL as filingSummary } from './bot-template-skills/filing-summary'

export const BOT_TEMPLATE_SKILL_TEXT: Record<BotTemplateSkill, string> = {
  'bug-reproduction': bugReproduction,
  'ci-failure-triage': ciFailureTriage,
  'dependency-upgrade': dependencyUpgrade,
  'feedback-themes': feedbackThemes,
  'incident-timeline': incidentTimeline,
  'issue-triage': issueTriage,
  'pr-review-checklist': prReviewChecklist,
  'release-notes-style': releaseNotesStyle,
  'release-readiness': releaseReadiness,
  'security-checklist': securityChecklist,
  'spec-format': specFormat,
  'status-brief': statusBrief,
  'workspace-hygiene': workspaceHygiene,
  'submittal-review': submittalReview,
  'load-calc-check': loadCalcCheck,
  'equipment-schedule': equipmentSchedule,
  'rfi-submittal-log': rfiSubmittalLog,
  'account-brief': accountBrief,
  'follow-up-email': followUpEmail,
  'pipeline-hygiene': pipelineHygiene,
  'proposal-outline': proposalOutline,
  'design-critique': designCritique,
  'research-synthesis': researchSynthesis,
  'handoff-spec': handoffSpec,
  'it-ticket-triage': itTicketTriage,
  'runbook-format': runbookFormat,
  'access-review': accessReview,
  'close-checklist': closeChecklist,
  'variance-analysis': varianceAnalysis,
  'filing-summary': filingSummary
}
