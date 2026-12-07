import { PLAYTIME, playtimeLabel } from "./account-playtime";
import { LevelProgress } from "./level-progress";

const milestones = [
  { name: "Endless and the starter roster", seconds: 0, detail: "10 characters per class in the starting roster." },
  { name: "1v1 and Quests", seconds: PLAYTIME.social, detail: "Challenge a rival in Casual 1v1 or start character mastery quests and trials." },
  { name: "Ranked 1v1", seconds: PLAYTIME.ranked, detail: "Queue for ranked matches." },
  { name: "Photon Fury, Game Modes and the full roster", seconds: PLAYTIME.full, detail: "Enter the Laserdrome, play rotating game modes and collect the remaining characters." },
];

type ProgressPanelProps = {
  savedSeconds: number;
  level: number;
  xp: number;
  requiredXp: number;
  guest: boolean;
  onSignIn: () => void;
};

export function ProgressPanel({
  savedSeconds, level, xp, requiredXp, guest, onSignIn,
}: ProgressPanelProps) {
  const seconds = guest ? 0 : Math.min(PLAYTIME.full, Math.max(0, savedSeconds));
  const next = milestones.find((milestone) => seconds < milestone.seconds);
  return (
    <section className="progress-panel" id="unlocks-panel" aria-labelledby="unlocks-title">
      <header>
        <h1 id="unlocks-title">Unlocks</h1>
        <div className="progress-summary">
          <div className="progress-playtime">
            <span>Playtime saved</span>
            <strong>{seconds === PLAYTIME.full ? "6h+" : playtimeLabel(seconds)}</strong>
          </div>
          {guest ? (
            <button type="button" className="progress-sign-in" onClick={onSignIn}>
              Sign in to save playtime
            </button>
          ) : (
            <LevelProgress level={level} xp={xp} required={requiredXp} />
          )}
        </div>
      </header>
      <div className="progress-unlocks">
        <h2>Playtime milestones</h2>
        <p>
          {next
            ? `${playtimeLabel(Math.ceil((next.seconds - seconds) / 60) * 60)} until ${next.name}`
            : "All playtime milestones unlocked"}
        </p>
        <ol>
          {milestones.map(({ name, seconds: target, detail }) => {
            const unlocked = seconds >= target;
            return (
              <li key={target} data-unlocked={unlocked}>
                <div className="progress-milestone">
                  <strong>{name}</strong>
                  <span>{target === 0 ? "Available from the start" : `${unlocked ? "Unlocked" : "Locked"} · ${playtimeLabel(target)}`}</span>
                </div>
                <p>{detail}</p>
                {target > 0 && <progress aria-label={`Playtime toward ${name}`} value={Math.min(seconds, target)} max={target} />}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
