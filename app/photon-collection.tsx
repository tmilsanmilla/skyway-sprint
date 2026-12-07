import type { CSSProperties } from "react";
import {
  PHOTON_CHARACTERS,
  PHOTON_WEAPONS,
  isPhotonWeaponCompatible,
  type PhotonCharacterKey,
  type PhotonWeaponKey,
} from "./photon-fury-rules";
import {
  PHOTON_SKINS,
  PHOTON_THEMES,
  PHOTON_BOX_COST,
  DEFAULT_PHOTON_THEME,
  photonThemeStyle,
} from "./photon-collection-rules";
import { PhotonAvatar } from "./photon-avatar";
export type PhotonRewardView = {
  kind: string;
  key: string;
  is_new?: boolean;
  duplicate_gems?: number;
  amount?: number;
  name?: string;
};
export function PhotonCollection({
  character,
  characters,
  weapon,
  skins,
  skinChoices,
  themes,
  theme,
  weapons,
  level,
  gems,
  photons,
  busy,
  running,
  results,
  onEquip,
  onBuyWeapon,
  onOpen,
  onSkin,
  onTheme,
}: {
  character: PhotonCharacterKey;
  characters: readonly PhotonCharacterKey[];
  weapon: PhotonWeaponKey;
  skins: readonly string[];
  skinChoices: Record<string, string>;
  themes: readonly string[];
  theme: string;
  weapons: readonly PhotonWeaponKey[];
  level: number;
  gems: number;
  photons: number;
  busy: boolean;
  running: boolean;
  results: readonly PhotonRewardView[];
  onEquip: (key: PhotonWeaponKey) => void;
  onBuyWeapon: (key: PhotonWeaponKey) => void;
  onOpen: () => void;
  onSkin: (key: string) => void;
  onTheme: (key: string) => void;
}) {
  return (
    <div className="photon-collection-extras">
      <details className="photon-category">
        <summary>MYSTERY BOX · {PHOTON_BOX_COST} PHOTONS</summary>
        <p>
          One Traditional character, bonus characters and skins, then a theme
          pack, a Simplistic skin or Stardust. All duplicate characters,
          skins and themes return 10 Gems.
        </p>
        <details>
          <summary>BOX ODDS</summary>
          <p>A: Tick 48% · Trumpet 29% · Saxophone 23%.</p>
          <p>
            B: 35% two bonus categories + one skin; 65% one bonus category + two
            skins. Categories never repeat within B.
          </p>
          <p>
            Rush: Bull 41% · Nuclear 33% · Burner 26%. Strategic: Wrench 57% ·
            Bear 32% · Magnet 11%. Wild: Oyster 26% · Static 18% · Spade 11% ·
            skin instead 45%.
          </p>
          <p>
            Skins: all 16 characters equally likely; Simplistic 2% · Intermediate 52% · Pro 34%
            · Ascendant 8% · Divine 3% · Immortal 1%. C: two themes 71% ·
            Simplistic skin 27% · 85 Stardust 2%.
          </p>
          <p>
            Themes: Common 40% · Uncommon 30% · Rare 15.2% · Epic 11.2% ·
            Legendary 3.3% · Mythic 0.3%.
          </p>
        </details>
        <button
          disabled={busy || running || photons < PHOTON_BOX_COST}
          onClick={onOpen}
        >
          {busy ? "OPENING…" : `OPEN BOX · ${PHOTON_BOX_COST} PHOTONS`}
        </button>
        {busy && (
          <div className="photon-box-opening" aria-label="Opening mystery box">
            ◇
          </div>
        )}
        {!!results.length && (
          <section
            className="photon-box-results"
            aria-label="Mystery box rewards"
          >
            {results.map((r, i) => (
              <article key={i}>
                <b>
                  {PHOTON_CHARACTERS[r.key as PhotonCharacterKey]?.name ??
                    PHOTON_SKINS.find((s) => s.key === r.key)?.name ??
                    PHOTON_THEMES.find((t) => t.key === r.key)?.name ??
                    r.name ??
                    r.key}
                </b>
                <small>
                  {r.kind === "gems" || r.kind === "stardust"
                    ? `+${r.amount} ${r.kind.toUpperCase()}`
                    : r.is_new
                      ? "NEW"
                      : `DUPLICATE · +${r.duplicate_gems ?? 0} GEMS`}
                </small>
              </article>
            ))}
          </section>
        )}
      </details>
      <details className="photon-category">
        <summary>CHARACTER SKINS</summary>
        <p>
          Skins are cosmetic only. Each character has a free Default look and
          eleven box-only looks. Equip a separate owned skin for each character.
        </p>
        {(Object.keys(PHOTON_CHARACTERS) as PhotonCharacterKey[]).map((key) => (
          <details className="photon-skin-group" key={key}>
            <summary>{PHOTON_CHARACTERS[key].name}</summary>
            <div className="photon-skin-grid" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
              <button
                disabled={busy || running || !characters.includes(key)}
                className={characters.includes(key) && !skinChoices[key] ? "selected" : ""}
                onClick={() => onSkin(`default:${key}`)}
              >
                <b>DEFAULT</b><span className="photon-skin-preview"><PhotonAvatar character={key} /></span>
                <em>{!characters.includes(key) ? "CHARACTER LOCKED" : !skinChoices[key] ? "EQUIPPED" : "EQUIP"}</em>
              </button>
              {PHOTON_SKINS.filter((s) => s.character === key).map((s) => (
                <button
                  key={s.key}
                  className={`skin-${s.tier}${skinChoices[key] === s.key ? " selected" : ""}`}
                  disabled={
                    busy ||
                    running ||
                    !characters.includes(key) ||
                    !skins.includes(s.key)
                  }
                  onClick={() => onSkin(s.key)}
                >
                  <b>{s.name}</b>
                  <span className="photon-skin-preview"><PhotonAvatar character={key} skin={s.key} /></span>
                  <small>{s.description}</small>
                  <small>{s.tier.toUpperCase()}</small>
                  <em>{!skins.includes(s.key) ? "LOCKED" : skinChoices[key] === s.key ? "EQUIPPED" : "EQUIP"}</em>
                </button>
              ))}
            </div>
          </details>
        ))}
      </details>
      <details className="photon-category">
        <summary>LASERDROME THEMES</summary>
        <p>Cosmetic environments only; no gameplay bonuses.</p>
        <div className="photon-theme-grid">
          {[DEFAULT_PHOTON_THEME, ...PHOTON_THEMES].map((t) => (
            <button
              key={t.key}
              className={theme === t.key ? "selected" : ""}
              disabled={
                busy ||
                running ||
                (t.key !== "default" && !themes.includes(t.key))
              }
              onClick={() => onTheme(t.key)}
            >
              <span
                className="photon-track photon-track-preview"
                data-track-motif={t.motif}
                style={photonThemeStyle(t) as CSSProperties}
                aria-hidden="true"
              />
              <b>{t.name}</b>
              <small>
                {t.rarity.toUpperCase()} ·{" "}
                {theme === t.key ? "EQUIPPED" : t.key === "default" || themes.includes(t.key) ? "OWNED" : "LOCKED"}
              </small>
            </button>
          ))}
        </div>
      </details>
      <details className="photon-category">
        <summary>WEAPONS · UNLOCK PURCHASES AT LEVEL 40</summary>
        <p>
          Replace the Lightsaber for this mode only. Character abilities stay
          available; weapon abilities use F. Blaster, Magnetite Sword and
          Concentrated Laser cannot be paired with Bear or Magnet.
        </p>
        <div className="photon-weapon-grid">
          {(Object.keys(PHOTON_WEAPONS) as PhotonWeaponKey[]).map((key) => {
            const w = PHOTON_WEAPONS[key],
              owned = key === "lightsaber" || weapons.includes(key),
              compatible = isPhotonWeaponCompatible(key, character);
            return (
              <article key={key}>
                <b>{w.name}</b>
                <p>{w.description}</p>
                <small>
                  {key === "lightsaber"
                    ? "DEFAULT"
                    : `${w.photons.toLocaleString()} PHOTONS + ${w.gems} GEMS`}
                </small>
                {owned ? (
                  <button
                    disabled={busy || running || !compatible || weapon === key}
                    onClick={() => onEquip(key)}
                  >
                    {!compatible
                      ? "INCOMPATIBLE"
                      : weapon === key
                        ? "EQUIPPED"
                        : "EQUIP"}
                  </button>
                ) : (
                  <button
                    disabled={
                      busy ||
                      running ||
                      level < 40 ||
                      photons < w.photons ||
                      gems < w.gems
                    }
                    onClick={() => onBuyWeapon(key)}
                  >
                    {level < 40 ? "LEVEL 40 REQUIRED" : "UNLOCK WEAPON"}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      </details>
    </div>
  );
}
