// Pintella: a colleague's Meetings tab. Send it to a Zoom, Google Meet or Microsoft Teams call by
// link, or give out its invite address so calendar invites bring it; follow the live transcript and
// read the notes it wrote after each call.
import { useEffect, useState } from "react";
import { ArrowLeft, Copy, Loader2, Video } from "lucide-react";
import { toast } from "sonner";
import { useAppStoreKey } from "@/store/use-app-store-keys";
import {
  useIntlLocale,
  useTranslate,
  type Translate,
} from "@/i18n/use-translate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Bot } from "../../../../../shared/bot-types";
import {
  isLiveMeeting,
  isPastMeeting,
  type ColleagueMeetingsStatus,
  isInvitePolicy,
  type InvitePolicy,
  type MeetingSummary,
} from "../../../../../shared/octotek/meetings";
import { useBotForWorkspace } from "../bot-workspace";
import { drawBotIconForMeetings } from "../use-bot-slack-icons";
import { MeetingRow, MeetingSectionLabel } from "./MeetingRow";
import { LiveMeetingCard } from "./LiveMeetingCard";
import { MeetingDetailView } from "./MeetingDetailView";
import { useColleagueMeetings } from "./use-colleague-meetings";

export default function BotMeetingsPanel(): React.JSX.Element | null {
  const workspaceId = useAppStoreKey("activeWorktreeId");
  const bot = useBotForWorkspace(workspaceId);
  return bot ? <BotMeetingsBody key={bot.id} bot={bot} /> : null;
}

function unavailableText(reason: string, t: Translate): string {
  switch (reason) {
    case "signed-out":
      return t(
        "bots.meetings.signedOut",
        "Sign in to Pintella™ to bring colleagues to your calls.",
      );
    case "offline":
      return t(
        "bots.meetings.offline",
        "Meetings could not be reached. Check your connection.",
      );
    case "unsupported":
      return t(
        "bots.meetings.unsupported",
        "Only colleagues on this computer can join calls.",
      );
    default:
      return t(
        "bots.meetings.unavailable",
        "Meetings are not available right now.",
      );
  }
}

export function joinErrorText(error: string, t: Translate): string {
  switch (error) {
    case "invalid_link":
      return t(
        "bots.meetings.error.link",
        "That is not a Zoom, Google Meet or Microsoft Teams link.",
      );
    case "signed_out":
      return t("bots.meetings.error.signedOut", "Sign in to Pintella™ first.");
    case "offline":
      return t(
        "bots.meetings.error.offline",
        "Meetings could not be reached. Check your connection.",
      );
    default:
      return t(
        "bots.meetings.error.failed",
        "Something went wrong. Try again.",
      );
  }
}

function BotMeetingsBody({ bot }: { bot: Bot }): React.JSX.Element {
  const t = useTranslate();
  const meetings = useColleagueMeetings(bot.id);
  const [openId, setOpenId] = useState<string | null>(null);
  const { reload } = meetings;
  // Its call tile shows its picture: drawn here if no connector drew it yet, then sent on by a reload.
  useEffect(
    () => drawBotIconForMeetings(bot, () => void reload()),
    [bot, reload],
  );
  const status = meetings.status;

  if (status === null) {
    return (
      <div className="flex flex-1 items-center justify-center py-8 text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
      </div>
    );
  }
  if (!status.available) {
    return (
      <div className="flex flex-col items-start gap-2 px-4 py-6 text-xs text-muted-foreground">
        <p>{unavailableText(status.reason, t)}</p>
        {status.reason === "offline" || status.reason === "unavailable" ? (
          <Button
            variant="outline"
            size="xs"
            onClick={() => void meetings.reload()}
          >
            {t("bots.meetings.retry", "Try again")}
          </Button>
        ) : null}
      </div>
    );
  }
  const open = openId
    ? status.meetings.find((entry) => entry.id === openId)
    : undefined;
  if (open) {
    return (
      <div className="scrollbar-sleek flex min-h-0 flex-1 flex-col overflow-y-auto px-3 py-3">
        <Button
          variant="ghost"
          size="xs"
          className="mb-2 self-start"
          onClick={() => setOpenId(null)}
        >
          <ArrowLeft />
          {t("bots.meetings.back", "All meetings")}
        </Button>
        <MeetingDetailView
          key={open.id}
          bot={bot}
          meeting={open}
          onRemoved={() => {
            meetings.dropMeeting(open.id);
            setOpenId(null);
          }}
        />
      </div>
    );
  }

  const needsYou = status.meetings.filter(
    (entry) => entry.state === "needs_approval",
  );
  const liveNow = status.meetings.filter((entry) => isLiveMeeting(entry.state));
  const upcoming = status.meetings
    .filter((entry) => entry.state === "scheduled")
    .sort((a, b) => a.start - b.start);
  const past = status.meetings.filter((entry) => isPastMeeting(entry.state));

  return (
    <div className="scrollbar-sleek flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-3 py-3">
      <JoinByLink bot={bot} onJoined={meetings.replaceMeeting} />
      {liveNow.map((meeting) => (
        <LiveMeetingCard
          key={meeting.id}
          bot={bot}
          meeting={meeting}
          live={meetings.live[meeting.id]}
          onChanged={meetings.replaceMeeting}
        />
      ))}
      {needsYou.length > 0 ? (
        <section className="flex flex-col gap-1">
          <MeetingSectionLabel>
            {t("bots.meetings.needsYou", "Needs your OK")}
          </MeetingSectionLabel>
          {needsYou.map((meeting) => (
            <ApprovalRow
              key={meeting.id}
              meeting={meeting}
              onChanged={meetings.replaceMeeting}
            />
          ))}
        </section>
      ) : null}
      {upcoming.length > 0 ? (
        <section className="flex flex-col gap-0.5">
          <MeetingSectionLabel>
            {t("bots.meetings.upcoming", "Upcoming")}
          </MeetingSectionLabel>
          {upcoming.map((meeting) => (
            <MeetingRow
              key={meeting.id}
              bot={bot}
              meeting={meeting}
              onOpen={() => setOpenId(meeting.id)}
            />
          ))}
        </section>
      ) : null}
      <InviteAddress bot={bot} status={status} onStatus={meetings.setStatus} />
      <section className="flex flex-col gap-0.5">
        <MeetingSectionLabel>
          {t("bots.meetings.past", "Past meetings")}
        </MeetingSectionLabel>
        {past.length === 0 ? (
          <p className="px-2 py-1 text-xs text-muted-foreground">
            {t(
              "bots.meetings.none",
              "Notes from calls {{name}} joins show up here.",
              {
                name: bot.name,
              },
            )}
          </p>
        ) : (
          past.map((meeting) => (
            <MeetingRow
              key={meeting.id}
              bot={bot}
              meeting={meeting}
              onOpen={() => setOpenId(meeting.id)}
            />
          ))
        )}
      </section>
    </div>
  );
}

function JoinByLink({
  bot,
  onJoined,
}: {
  bot: Bot;
  onJoined: (meeting: MeetingSummary) => void;
}): React.JSX.Element {
  const t = useTranslate();
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = () => {
    const link = url.trim();
    if (!link || busy) {
      return;
    }
    setBusy(true);
    setError(null);
    void window.api.orcaProfiles
      .joinMeeting({ botIds: [bot.id], url: link })
      .then((answer) => {
        setBusy(false);
        if (answer.ok) {
          setUrl("");
          onJoined(answer.value);
          toast.success(
            t("bots.meetings.joining", "{{name}} is joining the call.", {
              name: bot.name,
            }),
          );
        } else {
          setError(joinErrorText(answer.error, t));
        }
      })
      .catch(() => {
        setBusy(false);
        setError(joinErrorText("failed", t));
      });
  };
  return (
    <section className="flex flex-col gap-2">
      <MeetingSectionLabel>
        {t("bots.meetings.bring", "Bring {{name}} to a call", {
          name: bot.name,
        })}
      </MeetingSectionLabel>
      <form
        className="flex items-center gap-1.5"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <Input
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder={t(
            "bots.meetings.linkPlaceholder",
            "Paste a meeting link",
          )}
          aria-label={t("bots.meetings.linkLabel", "Meeting link")}
          aria-invalid={error ? true : undefined}
          className="h-8 min-w-0 flex-1"
          spellCheck={false}
        />
        <Button
          type="submit"
          size="sm"
          className="h-8 w-[76px]"
          disabled={!url.trim() || busy}
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Video />}
          {busy ? null : t("bots.meetings.join", "Join")}
        </Button>
      </form>
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </section>
  );
}

function ApprovalRow({
  meeting,
  onChanged,
}: {
  meeting: MeetingSummary;
  onChanged: (meeting: MeetingSummary) => void;
}): React.JSX.Element {
  const t = useTranslate();
  const locale = useIntlLocale();
  const [busy, setBusy] = useState(false);
  const act = (action: "approveMeeting" | "declineMeeting") => {
    setBusy(true);
    void window.api.orcaProfiles[action](meeting.id)
      .then((answer) => {
        setBusy(false);
        if (answer.ok) {
          onChanged(answer.value);
        } else {
          toast.error(joinErrorText(answer.error, t));
        }
      })
      .catch(() => setBusy(false));
  };
  const when = new Date(meeting.start).toLocaleString(locale, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
  return (
    <div className="flex flex-col gap-2 rounded-md border border-border px-3 py-2.5">
      <div className="min-w-0">
        <p className="truncate text-[13px] font-medium">{meeting.title}</p>
        <p className="text-xs text-muted-foreground">
          {t("bots.meetings.invitedBy", "{{when}} · invited by {{from}}", {
            when,
            from:
              meeting.organizer?.name ||
              meeting.invite?.from ||
              meeting.organizer?.email ||
              "",
          })}
        </p>
        {meeting.problem ? (
          <p className="mt-1 text-xs text-muted-foreground">
            {meeting.problem}
          </p>
        ) : null}
      </div>
      <div className="flex gap-1.5">
        <Button size="xs" disabled={busy} onClick={() => act("approveMeeting")}>
          {t("bots.meetings.approve", "Let it join")}
        </Button>
        <Button
          size="xs"
          variant="ghost"
          disabled={busy}
          onClick={() => act("declineMeeting")}
        >
          {t("bots.meetings.decline", "Decline")}
        </Button>
      </div>
    </div>
  );
}

function InviteAddress({
  bot,
  status,
  onStatus,
}: {
  bot: Bot;
  status: Extract<ColleagueMeetingsStatus, { available: true }>;
  onStatus: (status: ColleagueMeetingsStatus) => void;
}): React.JSX.Element {
  const t = useTranslate();
  const [saving, setSaving] = useState(false);
  const setPolicy = (invitePolicy: InvitePolicy) => {
    setSaving(true);
    void window.api.orcaProfiles
      .saveColleagueMeetings(bot.id, { invitePolicy })
      .then((next) => {
        setSaving(false);
        onStatus(next);
      })
      .catch(() => setSaving(false));
  };
  return (
    <section className="flex flex-col gap-2">
      <MeetingSectionLabel>
        {t("bots.meetings.inviteTitle", "Invite by email")}
      </MeetingSectionLabel>
      <p className="text-xs text-muted-foreground">
        {t(
          "bots.meetings.inviteHelp",
          "Add this address to a calendar invite and {{name}} joins on time, with its name and picture.",
          { name: bot.name },
        )}
      </p>
      <div className="flex items-center gap-1 rounded-md border border-border bg-muted/40 py-1 pr-1 pl-2.5">
        <span className="min-w-0 flex-1 font-mono text-xs [overflow-wrap:anywhere]">
          {status.address.split("@")[0]}
          <wbr />@{status.address.split("@")[1]}
        </span>
        <Button
          variant="ghost"
          size="xs"
          aria-label={t("bots.meetings.copyAddress", "Copy address")}
          onClick={() =>
            void window.api.ui
              .writeClipboardText(status.address)
              .then(() =>
                toast.success(t("bots.meetings.copied", "Address copied.")),
              )
              .catch(() => undefined)
          }
        >
          <Copy />
          {t("bots.meetings.copy", "Copy")}
        </Button>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-xs">
          {t("bots.meetings.whoCanInvite", "Who can invite it")}
        </span>
        <Select
          value={status.invitePolicy}
          onValueChange={(value) => {
            if (isInvitePolicy(value)) {
              setPolicy(value);
            }
          }}
          disabled={saving}
        >
          <SelectTrigger size="sm" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="me">
              {t("bots.meetings.policy.me", "Only me")}
            </SelectItem>
            <SelectItem value="my_domain">
              {t("bots.meetings.policy.domain", "People at my company")}
            </SelectItem>
            <SelectItem value="anyone">
              {t("bots.meetings.policy.anyone", "Anyone")}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
      <p className="text-2xs text-muted-foreground">
        {t(
          "bots.meetings.policyHelp",
          "Invites from anyone else wait here for your OK before {{name}} joins.",
          { name: bot.name },
        )}
      </p>
    </section>
  );
}
