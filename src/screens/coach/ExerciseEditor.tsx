import { useState } from 'react';
import { EQUIPMENT_WORDS, MUSCLE_WORDS, PATTERN_WORDS, POSITION_WORDS } from '../../app/labels';
import { Button, Switch } from '../../components/ui';
import { MOVES } from '../../figure/moves';
import { EQUIPMENT, FIGURES, MUSCLES, PATTERNS, POSITIONS, type CoreLoad, type Exercise, type Variation, type Video } from '../../types';
import { ChipField, DoseFields, SelectField, TextField } from './fields';
import { parseYouTubeLink } from './youtube';

const LOADS: { value: CoreLoad; label: string }[] = [{ value: 'low', label: 'Low' }, { value: 'medium', label: 'Medium' }, { value: 'high', label: 'High' }];
const options = <T extends string>(words: Record<T, string>, all: readonly T[]) => all.map((value) => ({ value, label: words[value] }));

type Which = 'standard' | 'easier' | 'harder';

export function ExerciseEditor({ exercise: e, onChange, showing, onShow }: {
  exercise: Exercise; onChange: (e: Exercise) => void; showing: Which; onShow: (w: Which) => void;
}) {
  const set = (patch: Partial<Exercise>) => onChange({ ...e, ...patch });
  const variation = (which: 'easier' | 'harder', v: Variation) => {
    const vset = (patch: Partial<Variation>) => set({ [which]: { ...v, ...patch } });
    return (
      <div className="stack">
        <TextField label="Name" value={v.name} onChange={(name) => vset({ name })} />
        <TextField label="How to do it" rows={2} value={v.how} onChange={(how) => vset({ how })} />
        <label className="field">
          How far the figure moves: {Math.round((v.range ?? 1) * 100)}%
          <input type="range" min={0.3} max={1} step={0.05} value={v.range ?? 1}
            onFocus={() => onShow(which)} onChange={(x) => { onShow(which); vset({ range: Number(x.target.value) }); }} />
        </label>
        <Button look="plain" className="coach-start coach-flush" onClick={() => onShow(showing === which ? 'standard' : which)}>
          {showing === which ? 'Show the standard movement' : 'Show this version on the figure'}
        </Button>
        <Switch label="Has impact" checked={v.impact} onChange={(impact) => vset({ impact })} />
        <SelectField label="Core load" value={v.coreLoad} options={LOADS} onChange={(coreLoad) => vset({ coreLoad })} />
      </div>
    );
  };

  return (
    <div className="stack">
      <TextField label="Name" value={e.name} onChange={(name) => set({ name })} />
      {[0, 1, 2].map((i) => (
        <TextField key={i} label={`Cue ${i + 1}`} value={e.cues[i] ?? ''} onChange={(v) => set({ cues: [0, 1, 2].map((n) => (n === i ? v : e.cues[n] ?? '')) })} />
      ))}
      <TextField label="Breathing" rows={3} value={e.breathing} onChange={(breathing) => set({ breathing })} />
      <TextField label="Common mistake" rows={3} value={e.mistake} onChange={(mistake) => set({ mistake })} />

      <details className="coach-more">
        <summary>Muscles and setup</summary>
        <div className="stack">
          <ChipField label="Muscles" all={MUSCLES} words={MUSCLE_WORDS} value={e.muscles} onChange={(muscles) => set({ muscles })} />
          <SelectField label="Pattern" value={e.pattern} options={options(PATTERN_WORDS, PATTERNS)} onChange={(pattern) => set({ pattern })} />
          <ChipField label="Equipment" all={EQUIPMENT} words={EQUIPMENT_WORDS} value={e.equipment} onChange={(equipment) => set({ equipment })} />
          <SelectField label="Position" value={e.position} options={options(POSITION_WORDS, POSITIONS)} onChange={(position) => set({ position })} />
          <Switch label="Has impact" checked={e.impact} onChange={(impact) => set({ impact })} />
          <SelectField label="Core load" value={e.coreLoad} options={LOADS} onChange={(coreLoad) => set({ coreLoad })} />
        </div>
      </details>

      <details className="coach-more">
        <summary>Usual dose</summary>
        <div className="stack">
          <DoseFields dose={e.dose} onChange={(dose) => set({ dose })} />
          <Switch label="Each side" hint="Reps or seconds are done on both sides." checked={e.perSide} onChange={(perSide) => set({ perSide })} />
        </div>
      </details>

      <details className="coach-more">
        <summary>Easier version</summary>
        {variation('easier', e.easier)}
      </details>

      <details className="coach-more">
        <summary>Harder version</summary>
        <div className="stack">
          <Switch label="Has a harder version" checked={!!e.harder} onChange={(on) => {
            onShow('standard');
            set({ harder: on ? { name: `Harder ${e.name.toLowerCase()}`, how: '', impact: false, coreLoad: e.coreLoad } : null });
          }} />
          {e.harder && variation('harder', e.harder)}
        </div>
      </details>

      <details className="coach-more">
        <summary>Figure</summary>
        <div className="stack">
          <SelectField label="Figure" value={e.figure} options={FIGURES.map((f) => ({ value: f, label: MOVES[f].label }))}
            // A different figure has not been checked for this exercise.
            onChange={(figure) => set({ figure, formChecked: false })} />
          <Switch label="Form checked" hint="A published phase can only use checked figures." checked={e.formChecked} onChange={(formChecked) => set({ formChecked })} />
        </div>
      </details>

      <details className="coach-more">
        <summary>Video <span className="muted">{e.video ? 'Added' : 'None'}</span></summary>
        <VideoFields video={e.video} onChange={(video) => set({ video })} />
      </details>
      <p className="muted coach-id">ID {e.id}</p>
    </div>
  );
}

function VideoFields({ video, onChange }: { video: Video | null; onChange: (v: Video | null) => void }) {
  const [link, setLink] = useState('');
  const [failed, setFailed] = useState(false);
  const use = () => {
    const found = parseYouTubeLink(link);
    setFailed(!found);
    if (!found) return;
    onChange({ title: video?.title ?? '', channel: video?.channel ?? '', end: null, ...found });
    setLink('');
  };
  const time = (label: string, value: number | null, set: (n: number | null) => void) => (
    <label className="field">
      {label}
      <input type="number" inputMode="numeric" min={0} value={value ?? ''} onChange={(e) => set(e.target.value === '' ? null : Math.max(0, Math.floor(Number(e.target.value))))} />
    </label>
  );
  return (
    <div className="stack">
      <TextField label={video ? 'Replace with another YouTube link' : 'YouTube link'} value={link} onChange={(v) => { setLink(v); setFailed(false); }} />
      <Button disabled={!link.trim()} onClick={use}>Use this link</Button>
      {failed && <p role="alert" className="strong">That doesn’t look like a YouTube video link. Copy the address of one video, such as a watch, youtu.be or shorts link.</p>}
      {video && (
        <>
          <p>Video ID <code>{video.youtubeId}</code></p>
          <TextField label="Video title" value={video.title} onChange={(title) => onChange({ ...video, title })} />
          <TextField label="Channel" value={video.channel} onChange={(channel) => onChange({ ...video, channel })} />
          {time('Start, seconds', video.start, (start) => onChange({ ...video, start: start ?? 0 }))}
          {time('End, seconds (leave empty to play to the end)', video.end, (end) => onChange({ ...video, end }))}
          <Button look="plain" icon="trash" onClick={() => onChange(null)}>Remove video</Button>
        </>
      )}
    </div>
  );
}
