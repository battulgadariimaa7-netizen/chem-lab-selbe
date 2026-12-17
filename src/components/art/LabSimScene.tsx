import React from 'react';
import { ArtFrame, Beaker, Burette, Burner, ConicalFlask, Flame, Stand, TestTube, colors, labelText, line, steel } from './primitives';

// The bench of a lesson simulation after each step. A scene names one set-up and the state of its contents;
// the reading the student has to copy is shown on the dark display in the top right corner.

export interface SceneTube {
  fill?: string;
  precipitate?: string;
  coating?: string;
  label?: string;
  bubbles?: boolean;
}

export interface SimSceneSpec {
  setup: 'balance' | 'heat' | 'tubes' | 'cup' | 'titration' | 'cross' | 'cell' | 'ph' | 'syringe' | 'reflux' | 'distil' | 'funnel';
  /** What stands on the balance. */
  item?: 'crucible' | 'vial' | 'none';
  /** The main liquid. */
  fill?: string;
  /** A second liquid: the burette, the copper half-cell or the collected distillate. */
  fill2?: string;
  /** A solid: crystals in the crucible, or the catalyst in the flask. */
  solid?: string;
  tubes?: SceneTube[];
  /** A coloured water bath behind the tubes, with its label. */
  bath?: string;
  heat?: boolean;
  bubbles?: boolean;
  steam?: boolean;
  /** How cloudy the flask over the cross is, from 0 to 1. */
  cloud?: number;
  /** Share of the burette still full, of the syringe pushed out, or of the cup filled, from 0 to 1. */
  level?: number;
  layers?: [string, string];
  /** The salt bridge between the two half-cells. */
  bridge?: boolean;
  meter?: { label: string; text: string };
}

const Meter: React.FC<{ label: string; text: string }> = ({ label, text }) => {
  const size = text.length > 9 ? Math.max(9, 15 - (text.length - 9)) : 15;
  return (
    <g>
      <rect x="146" y="8" width="88" height="40" rx="4" fill="#020617" stroke={colors.muted} />
      <text x="190" y="21" textAnchor="middle" {...labelText}>{label}</text>
      <text className="tabular-nums" x="190" y="40" textAnchor="middle" fill="#4ade80" fontSize={size} fontWeight="700">{text}</text>
    </g>
  );
};

const Steam: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g fill="none" stroke="#e2e8f0" strokeWidth="1.5" strokeLinecap="round" opacity="0.8">
    <path d={`M${x - 7} ${y} c-4 -5 4 -9 0 -14 c-4 -5 4 -9 0 -14`} />
    <path d={`M${x + 6} ${y - 3} c-4 -5 4 -9 0 -14 c-4 -5 4 -9 0 -14`} />
  </g>
);

const BubbleSet: React.FC<{ x: number; y: number; w: number; h: number }> = ({ x, y, w, h }) => (
  <g fill="none" stroke="#f1f5f9" strokeWidth="1">
    {[[0.2, 0.8, 2], [0.45, 0.55, 1.6], [0.7, 0.75, 2.2], [0.35, 0.3, 1.4], [0.6, 0.15, 1.8], [0.8, 0.45, 1.3]].map(([a, b, r], i) => (
      <circle key={i} cx={x + w * a} cy={y + h * b} r={r} />
    ))}
  </g>
);

/** Crucible with its lid, standing on (x, y). */
const Crucible: React.FC<{ x: number; y: number; solid?: string; lidOpen?: boolean }> = ({ x, y, solid, lidOpen }) => (
  <g>
    {solid && <path d={`M${x - 11} ${y - 9} L${x + 11} ${y - 9} L${x + 9} ${y} L${x - 9} ${y} Z`} fill={solid} />}
    <path d={`M${x - 15} ${y - 22} L${x + 15} ${y - 22} L${x + 10} ${y} L${x - 10} ${y} Z`} fill="rgba(241,245,249,0.12)" stroke={colors.stroke} strokeWidth="2" strokeLinejoin="round" />
    <rect
      x={x - 17}
      y={y - 27}
      width="34"
      height="4"
      rx="1.5"
      fill="#e2e8f0"
      transform={lidOpen ? `rotate(-12 ${x - 17} ${y - 23})` : undefined}
    />
  </g>
);

const BalanceBase: React.FC = () => (
  <g>
    <rect x="62" y="146" width="116" height="24" rx="3" fill="#334155" stroke={colors.muted} strokeWidth="1.5" />
    <rect x="80" y="140" width="80" height="6" rx="1.5" {...steel} />
    <rect x="98" y="154" width="44" height="10" rx="1.5" fill="#020617" />
  </g>
);

const tubeXs = (count: number) => {
  const spacing = Math.min(44, 190 / count);
  const start = 120 - (spacing * (count - 1)) / 2;
  return Array.from({ length: count }, (_, i) => start + i * spacing);
};

const TubeScene: React.FC<{ spec: SimSceneSpec }> = ({ spec }) => {
  const tubes = spec.tubes ?? [];
  const xs = tubeXs(tubes.length);
  const top = 50;
  const y = 166;
  const height = y - top - 22;
  return (
    <g>
      {spec.bath && (
        <g>
          <rect x="22" y="104" width="196" height="54" rx="4" fill="rgba(56,189,248,0.18)" stroke="rgba(125,211,252,0.5)" />
          <text x="28" y="116" {...labelText}>{spec.bath}</text>
        </g>
      )}
      {tubes.map((tube, i) => (
        <g key={i}>
          <TestTube x={xs[i]} top={top} height={height} width={20} fill={tube.fill ?? colors.clear} precipitate={tube.precipitate} coating={tube.coating} level={0.55} />
          {tube.bubbles && <BubbleSet x={xs[i] - 7} y={top + height * 0.5} w={14} h={height * 0.42} />}
        </g>
      ))}
      <rect x={xs[0] - 24} y={top + 24} width={xs[xs.length - 1] - xs[0] + 48} height="6" rx="1.5" fill="#92400e" stroke="#b45309" strokeWidth="1.5" />
      <rect x={xs[0] - 24} y={y - 8} width={xs[xs.length - 1] - xs[0] + 48} height="8" rx="1.5" fill="#92400e" stroke="#b45309" strokeWidth="1.5" />
      {tubes.map((tube, i) =>
        tube.label ? (
          <text key={i} x={xs[i]} y={top - 6} textAnchor="middle" {...labelText} fontSize="8.5">
            {tube.label}
          </text>
        ) : null,
      )}
      {spec.heat && <Flame x={xs[Math.floor(tubes.length / 2)]} y={top + height + 16} size={8} />}
    </g>
  );
};

const CupScene: React.FC<{ spec: SimSceneSpec }> = ({ spec }) => {
  const level = spec.level ?? 0;
  const liquidY = 162 - 66 * level;
  const half = (y: number) => 28 + ((y - 92) / 74) * -6;
  return (
    <g>
      <Beaker x={110} y={170} width={112} height={100} fill="rgba(0,0,0,0)" level={0} />
      {level > 0 && <path d={`M${110 - half(liquidY)} ${liquidY} L${110 + half(liquidY)} ${liquidY} L${132} 164 L${88} 164 Z`} fill={spec.fill ?? colors.water} />}
      <path d="M78 92 L142 92 L132 166 L88 166 Z" fill="rgba(248,250,252,0.16)" stroke="#e2e8f0" strokeWidth="2" strokeLinejoin="round" />
      {spec.bubbles && level > 0 && <BubbleSet x={92} y={liquidY + 4} w={36} h={Math.max(10, 158 - liquidY)} />}
      {spec.meter && (
        <g>
          <path d="M120 30 V150 A4 4 0 1 0 126 150 V30 A3 3 0 0 0 120 30 Z" fill="rgba(226,232,240,0.12)" stroke={colors.stroke} strokeWidth="1.5" />
          <rect x="122" y={150 - 60 - 40 * level} width="2" height={60 + 40 * level} fill="#ef4444" />
          <circle cx="123" cy="154" r="3.5" fill="#ef4444" />
        </g>
      )}
    </g>
  );
};

const TitrationScene: React.FC<{ spec: SimSceneSpec }> = ({ spec }) => (
  <g>
    <Stand x={60} y={172} top={6} baseWidth={130} />
    <Burette x={120} rodX={60} top={6} bottom={100} level={14 + (1 - (spec.level ?? 1)) * 62} fill={spec.fill2 ?? colors.water} drop={false} />
    <rect x="76" y="164" width="88" height="8" fill="#f8fafc" />
    <ConicalFlask x={120} y={164} width={80} height={58} fill={spec.fill ?? colors.clear} level={spec.fill ? 0.5 : 0} />
  </g>
);

const CrossScene: React.FC<{ spec: SimSceneSpec }> = ({ spec }) => {
  // The mixture is in the flask once the scene says how cloudy it is.
  const mixed = spec.cloud !== undefined;
  const cloud = spec.cloud ?? 0;
  return (
    <g>
      <rect x="50" y="160" width="140" height="12" rx="2" fill="#f8fafc" />
      <path d="M106 120 L134 146 M134 120 L106 146" stroke="#0f172a" strokeWidth="5" strokeLinecap="round" />
      <path d="M106 120 L134 146 M134 120 L106 146" stroke="#f8fafc" strokeWidth="1" strokeLinecap="round" opacity="0.6" />
      <ConicalFlask x={120} y={160} width={96} height={112} fill={mixed ? `rgba(254,240,138,${(0.08 + 0.9 * cloud).toFixed(2)})` : 'rgba(0,0,0,0)'} level={mixed ? 0.55 : 0} />
    </g>
  );
};

const CellScene: React.FC<{ spec: SimSceneSpec }> = ({ spec }) => (
  <g>
    <Beaker x={62} y={170} width={70} height={78} fill={spec.fill ?? colors.clear} level={0.62} />
    <Beaker x={168} y={170} width={70} height={78} fill={spec.fill2 ?? 'rgba(59,130,246,0.5)'} level={0.62} />
    <rect x="57" y="70" width="10" height="90" rx="1" fill="#94a3b8" stroke="#cbd5e1" />
    <rect x="163" y="70" width="10" height="90" rx="1" fill="#c2410c" stroke="#fb923c" />
    <text x="62" y="66" textAnchor="middle" {...labelText}>Zn</text>
    <text x="168" y="66" textAnchor="middle" {...labelText}>Cu</text>
    {spec.bridge && <path d="M80 122 C88 82 142 82 150 122" fill="none" stroke="#f1f5f9" strokeWidth="6" strokeLinecap="round" opacity="0.85" />}
    {spec.meter && (
      <g fill="none" strokeWidth="1.8" strokeLinecap="round">
        <path d="M62 70 V54 H156 V48" stroke="#94a3b8" />
        <path d="M168 70 V58 H214 V48" stroke="#ef4444" />
      </g>
    )}
  </g>
);

const PhScene: React.FC<{ spec: SimSceneSpec }> = ({ spec }) => (
  <g>
    <Stand x={34} y={172} top={6} baseWidth={60} />
    <Burette x={84} rodX={34} top={14} bottom={92} level={22 + (1 - (spec.level ?? 1)) * 52} drop={false} />
    <rect x="52" y="160" width="96" height="12" rx="2" fill="#334155" stroke={colors.muted} strokeWidth="1.5" />
    <Beaker x={100} y={160} width={76} height={58} fill={spec.fill ?? colors.clear} level={spec.fill ? 0.6 : 0} />
    <rect x="118" y="70" width="6" height="80" rx="3" fill="#e2e8f0" opacity="0.9" />
    <path d="M121 70 V50 H160 V48" fill="none" stroke="#94a3b8" strokeWidth="1.8" />
    <rect x="90" y="150" width="14" height="4" rx="2" fill="#f8fafc" />
  </g>
);

const SyringeScene: React.FC<{ spec: SimSceneSpec }> = ({ spec }) => {
  const out = spec.level ?? 0;
  const head = 112 + out * 92;
  return (
    <g>
      <ConicalFlask x={64} y={168} width={70} height={84} fill={spec.fill ?? colors.clear} level={spec.fill ? 0.35 : 0} stopper />
      {spec.solid && <path d="M38 166 Q64 160 90 166 L90 168 L38 168 Z" fill={spec.solid} />}
      {spec.bubbles && <BubbleSet x={48} y={136} w={32} h={26} />}
      <path d="M64 77 V62 H110" {...line} />
      <rect x="108" y="54" width="104" height="16" rx="2" fill="rgba(148,163,184,0.1)" stroke={colors.stroke} strokeWidth="2" />
      {[0, 20, 40, 60, 80, 100].map((tick) => (
        <line key={tick} x1={112 + tick * 0.92} y1="54" x2={112 + tick * 0.92} y2="59" stroke={colors.stroke} strokeWidth="1" />
      ))}
      <rect x={head} y="56" width="5" height="12" fill="#64748b" />
      <rect x={head + 5} y="61" width={Math.max(0, 230 - head - 5)} height="3" fill="#64748b" />
    </g>
  );
};

const Mantle: React.FC<{ x: number }> = ({ x }) => (
  <path d={`M${x - 34} 172 L${x - 38} 140 Q${x} 124 ${x + 38} 140 L${x + 34} 172 Z`} fill="#334155" stroke={colors.muted} strokeWidth="1.5" />
);

const RoundFlask: React.FC<{ x: number; y: number; fill?: string; bubbles?: boolean }> = ({ x, y, fill, bubbles }) => (
  <g>
    {fill && <path d={`M${x - 22} ${y + 4} A22 22 0 0 0 ${x + 22} ${y + 4} Z`} fill={fill} />}
    <path d={`M${x - 5} ${y - 40} V${y - 20} A22 22 0 1 0 ${x + 5} ${y - 20} V${y - 40}`} fill="rgba(148,163,184,0.08)" stroke={colors.stroke} strokeWidth="2" strokeLinejoin="round" />
    {bubbles && <BubbleSet x={x - 14} y={y + 6} w={28} h={12} />}
  </g>
);

const RefluxScene: React.FC<{ spec: SimSceneSpec }> = ({ spec }) => (
  <g>
    <Mantle x={100} />
    <RoundFlask x={100} y={136} fill={spec.fill} bubbles={spec.bubbles} />
    <rect x="94" y="16" width="12" height="82" fill="rgba(148,163,184,0.08)" stroke={colors.stroke} strokeWidth="2" />
    <rect x="88" y="26" width="24" height="62" rx="3" fill={colors.water} stroke={colors.stroke} strokeWidth="1.5" />
    <path d="M112 80 H124 M88 34 H76" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
    {spec.steam && <Steam x={100} y={14} />}
  </g>
);

const DistilScene: React.FC<{ spec: SimSceneSpec }> = ({ spec }) => (
  <g>
    <Mantle x={60} />
    <RoundFlask x={60} y={136} fill={spec.fill} bubbles={spec.bubbles} />
    <path d="M55 96 V66 H65 V96" {...line} />
    <path d="M60 30 V74" stroke="#e2e8f0" strokeWidth="3" strokeLinecap="round" />
    <circle cx="60" cy="76" r="3" fill="#ef4444" />
    <path d="M65 72 L176 122" stroke={colors.stroke} strokeWidth="5" strokeLinecap="round" />
    <path d="M86 74 L162 108" stroke={colors.water} strokeWidth="12" strokeLinecap="round" opacity="0.8" />
    <Beaker x={186} y={170} width={44} height={44} fill={spec.fill2 ?? colors.clear} level={spec.fill2 ? 0.4 : 0} />
  </g>
);

const FunnelScene: React.FC<{ spec: SimSceneSpec }> = ({ spec }) => {
  const [upper, lower] = spec.layers ?? [colors.clear, colors.water];
  return (
    <g>
      <Stand x={60} y={172} top={10} baseWidth={130} />
      <rect x="60" y="62" width="44" height="4" {...steel} />
      <path d="M104 64 C96 84 96 104 120 124 C144 104 144 84 136 64 Z" fill="none" />
      <path d="M100 74 Q100 60 120 56 Q140 60 140 74 L140 76 L100 76 Z" fill={upper} />
      <path d="M100 76 L140 76 L139 96 Q132 116 120 122 Q108 116 101 96 Z" fill={lower} />
      <path d="M116 40 V50 Q98 56 98 76 L100 98 Q106 116 116 124 V148 M124 40 V50 Q142 56 142 76 L140 98 Q134 116 124 124 V148" {...line} />
      <rect x="110" y="128" width="20" height="6" rx="1.5" fill="#334155" stroke={colors.muted} strokeWidth="1.5" />
      <rect x="112" y="34" width="16" height="7" rx="1.5" fill="#334155" stroke={colors.muted} strokeWidth="1.5" />
      <Beaker x={120} y={172} width={46} height={20} level={0.3} />
    </g>
  );
};

export const LabSimScene: React.FC<{ spec: SimSceneSpec; label?: string }> = ({ spec, label }) => (
  <ArtFrame label={label}>
    {spec.setup === 'balance' && (
      <g>
        <BalanceBase />
        {spec.item === 'crucible' && <Crucible x={120} y={140} solid={spec.solid} />}
        {spec.item === 'vial' && (
          <g>
            {spec.fill && <rect x="110" y="114" width="20" height="26" rx="2" fill={spec.fill} />}
            <rect x="108" y="98" width="24" height="42" rx="3" fill="rgba(148,163,184,0.1)" stroke={colors.stroke} strokeWidth="2" />
            <rect x="110" y="92" width="20" height="7" rx="1.5" fill="#334155" />
          </g>
        )}
      </g>
    )}
    {spec.setup === 'heat' && (
      <g>
        <path d="M86 172 L100 100 M154 172 L140 100 M96 100 H144" stroke={colors.muted} strokeWidth="3" strokeLinecap="round" />
        <path d="M104 100 L120 92 L136 100" fill="none" stroke="#f8fafc" strokeWidth="2" />
        <Burner x={120} y={172} flame={!!spec.heat} />
        <Crucible x={120} y={98} solid={spec.solid} lidOpen />
        {spec.steam && <Steam x={128} y={66} />}
      </g>
    )}
    {spec.setup === 'tubes' && <TubeScene spec={spec} />}
    {spec.setup === 'cup' && <CupScene spec={spec} />}
    {spec.setup === 'titration' && <TitrationScene spec={spec} />}
    {spec.setup === 'cross' && <CrossScene spec={spec} />}
    {spec.setup === 'cell' && <CellScene spec={spec} />}
    {spec.setup === 'ph' && <PhScene spec={spec} />}
    {spec.setup === 'syringe' && <SyringeScene spec={spec} />}
    {spec.setup === 'reflux' && <RefluxScene spec={spec} />}
    {spec.setup === 'distil' && <DistilScene spec={spec} />}
    {spec.setup === 'funnel' && <FunnelScene spec={spec} />}
    {spec.meter && <Meter label={spec.meter.label} text={spec.meter.text} />}
  </ArtFrame>
);
