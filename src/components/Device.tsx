import type { ReactNode, RefObject } from 'react';
import type { Tab } from '../types';
import { PixelIcon } from './PixelIcon';

interface LcdProps {
  children: ReactNode;
  label?: string;
  fixed?: boolean;
  innerRef?: RefObject<HTMLDivElement | null>;
}

export function Lcd({ children, label = 'Game screen', fixed = false, innerRef }: LcdProps) {
  return (
    <section className="lcd-bezel" aria-label={label}>
      <div className="lcd">
        <div ref={innerRef} className={fixed ? 'lcd__fixed' : 'lcd__scroll'}>
          {children}
        </div>
      </div>
    </section>
  );
}

interface DeckProps {
  children: ReactNode;
  label?: string;
  variant?: string;
}

export function Deck({ children, label = 'Controls', variant }: DeckProps) {
  return (
    <section className={`deck${variant ? ` deck--${variant}` : ''}`} aria-label={label}>
      {children}
    </section>
  );
}

export function ScreenHead({
  eyebrow,
  title,
  chip,
}: {
  eyebrow: string;
  title: string;
  chip?: ReactNode;
}) {
  return (
    <header className="screen-head">
      <div className="screen-head__text">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="screen-title">{title}</h1>
      </div>
      {chip ? <span className="screen-chip">{chip}</span> : null}
    </header>
  );
}

export function DeviceTop() {
  return (
    <header className="device-top">
      <div className="brand" role="img" aria-label="Tally">
        <span className="brand__mark" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <b />
        </span>
        <span className="brand__name">TALLY</span>
      </div>
      <span className="device-top__model" aria-hidden="true">
        HANDHELD SCOREKEEPER
      </span>
      <div className="speaker" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>
    </header>
  );
}

interface TabBarProps {
  tab: Tab;
  hasActive: boolean;
  onSelect: (tab: Tab) => void;
}

export function TabBar({ tab, hasActive, onSelect }: TabBarProps) {
  const firstLabel = hasActive ? 'GAME' : 'NEW';

  return (
    <nav className="tabs" aria-label="Main navigation">
      <button
        type="button"
        className={`tab${tab === 'play' ? ' is-active' : ''}`}
        aria-current={tab === 'play' ? 'page' : undefined}
        onClick={() => onSelect('play')}
      >
        <PixelIcon name={hasActive ? 'play' : 'plus'} size={15} />
        <span>{firstLabel}</span>
      </button>
      <button
        type="button"
        className={`tab${tab === 'history' ? ' is-active' : ''}`}
        aria-current={tab === 'history' ? 'page' : undefined}
        onClick={() => onSelect('history')}
      >
        <PixelIcon name="clock" size={15} />
        <span>HISTORY</span>
      </button>
      <button
        type="button"
        className={`tab${tab === 'ranks' ? ' is-active' : ''}`}
        aria-current={tab === 'ranks' ? 'page' : undefined}
        onClick={() => onSelect('ranks')}
      >
        <PixelIcon name="trophy" size={15} />
        <span>RANKS</span>
      </button>
    </nav>
  );
}
