import { useEffect, useState, type JSX } from "react";
// OctoTEK: Echo takes the monkey's place and Pip the penguin's; the class names stay upstream's.
import monkey from "@/assets/bot-mascot-cutouts/E1-cut.webp";
import penguin from "@/assets/bot-mascot-cutouts/A1-cut.webp";
import { on } from "./bots-tip-pieces";

// Why: they rise once the dialog has settled from its 200 ms open.
const RISE_AFTER_MS = 260;

const PAW_PATH =
  "M3 9c0-5 4-8 12-8s12 3 12 8c0 4-2 7-5 7-1.5 0-2.4-1-3.3-1s-1.8 1-3.7 1-2.8-1-3.7-1-1.8 1-3.3 1C5 16 3 13 3 9Z";

type Lid = { left: number; top: number; width: number; height: number };

/** Eyelids over each eye, in percent of the picture, closing together in a blink. */
function Lids({
  lids,
  color,
  delay,
}: {
  lids: Lid[];
  color: string;
  delay: string;
}): JSX.Element {
  return (
    <>
      {lids.map((lid) => (
        <i
          key={lid.left}
          className="bt-lid"
          style={{
            left: `${lid.left}%`,
            top: `${lid.top}%`,
            width: `${lid.width}%`,
            height: `${lid.height}%`,
            background: color,
            animationDelay: delay,
          }}
        />
      ))}
    </>
  );
}

function Paw({
  left,
  width,
  height,
  rotate,
  fill,
  tapping,
}: {
  left: number;
  width: number;
  height: number;
  rotate: number;
  fill: string;
  tapping: boolean;
}): JSX.Element {
  return (
    <span
      className="bt-paw"
      data-state={tapping ? "tap" : "rest"}
      style={{ left, top: 0, width, height, transform: `rotate(${rotate}deg)` }}
    >
      <span className="bt-paw-press">
        <i className="bt-paw-shadow" />
        <svg viewBox="0 0 30 18" preserveAspectRatio="none">
          <path d={PAW_PATH} fill={fill} />
          <path
            className="bt-paw-sheen"
            d="M6 6c2-2.6 5-3.6 9-3.6"
            strokeWidth="1.6"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      </span>
    </span>
  );
}

/**
 * Two of the bots peeking over the dialog's top edge: bodies behind it, paws over its edge. They
 * blink, and the monkey's paws tap as page 1's messages land. Still under reduced motion.
 */
export function BotsTipMascots({
  open,
  tapping,
  reducedMotion,
}: {
  open: boolean;
  tapping: boolean;
  reducedMotion: boolean;
}): JSX.Element {
  const [risen, setRisen] = useState(false);
  useEffect(() => {
    if (!open) {
      setRisen(false);
      return;
    }
    if (reducedMotion) {
      setRisen(true);
      return;
    }
    const id = window.setTimeout(() => setRisen(true), RISE_AFTER_MS);
    return () => window.clearTimeout(id);
  }, [open, reducedMotion]);
  return (
    <div aria-hidden>
      <div className="bt-mascot-bodies" data-mascots {...on(risen)}>
        <span className="bt-mk bt-mk-monkey">
          <img src={monkey} alt="" draggable={false} />
          <Lids
            color="#24202b"
            delay="0s"
            lids={[
              { left: 34.55, top: 35, width: 11.36, height: 13.5 },
              { left: 54.55, top: 35, width: 11.36, height: 13.5 },
            ]}
          />
        </span>
        <span className="bt-mk bt-mk-penguin">
          <img src={penguin} alt="" draggable={false} />
          <Lids
            color="#24202b"
            delay="2.3s"
            lids={[
              { left: 33.64, top: 33, width: 10.91, height: 18.5 },
              { left: 55.91, top: 31.5, width: 10.45, height: 18.5 },
            ]}
          />
        </span>
      </div>
      <div className="bt-mascot-paws" data-mascots {...on(risen)}>
        <span className="bt-mk bt-mk-monkey-paws">
          <Paw
            left={0}
            width={30}
            height={18}
            rotate={-8}
            fill="#ec5a83"
            tapping={tapping}
          />
          <Paw
            left={78}
            width={30}
            height={18}
            rotate={8}
            fill="#ec5a83"
            tapping={tapping}
          />
        </span>
        <span className="bt-mk bt-mk-penguin-paws">
          <Paw
            left={0}
            width={26}
            height={16}
            rotate={-18}
            fill="#ec5a83"
            tapping={false}
          />
        </span>
      </div>
    </div>
  );
}
