import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { DofOverlay } from './DofOverlay';
import { PreviewOverlay } from './PreviewOverlay';
import { dofForProfile } from '../core/dofSummary';
import { DEFAULT_PROFILE } from '../core/profile';

describe('DofOverlay', () => {
  it('renders the sharp zone with both limits and an approximate label', () => {
    const summary = dofForProfile(DEFAULT_PROFILE, 8, 3000).summary!;
    const html = renderToStaticMarkup(<DofOverlay summary={summary} subjectMm={3000} />);
    expect(html).toContain('2.4 m');
    expect(html).toContain('3.9 m');
    expect(html).toContain('approximate');
    expect(html).toContain('dof-band');
  });

  it('renders an infinite far limit without producing invalid CSS', () => {
    const summary = dofForProfile(DEFAULT_PROFILE, 1.8, 100000).summary!;
    const html = renderToStaticMarkup(<DofOverlay summary={summary} subjectMm={100000} />);
    expect(html).toContain('∞');
    expect(html).not.toContain('NaN');
  });
});

describe('PreviewOverlay', () => {
  it('renders a blur layer and a sharp-zone outline', () => {
    const html = renderToStaticMarkup(
      <PreviewOverlay blurPx={12.5} sharpRadiusPx={90} centerX={40} centerY={60} />,
    );
    expect(html).toContain('preview-sim-blur');
    expect(html).toContain('preview-sim-sharp');
    expect(html).toContain('blur(12.5px)');
    expect(html).toContain('blur only');
    expect(html).not.toContain('NaN');
  });

  it('handles a zero blur without producing invalid CSS', () => {
    const html = renderToStaticMarkup(
      <PreviewOverlay blurPx={0} sharpRadiusPx={0} centerX={50} centerY={50} />,
    );
    expect(html).toContain('blur(0.0px)');
    expect(html).not.toContain('NaN');
  });
});
