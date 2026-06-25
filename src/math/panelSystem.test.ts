import { describe, expect, it } from 'vitest';
import { defaultPanelOrder, movePanel, rightPanelKeys } from './panelSystem';
describe('panel ordering', () => {
  it('moves right-side panels up and down', () => {
    expect(movePanel(defaultPanelOrder, 'tangentTable', -1)[1]).toBe('tangentTable');
    expect(movePanel(defaultPanelOrder, 'timeline', 1)[2]).toBe('timeline');
  });
  it('omits the main panel from the right-side list', () => {
    expect(rightPanelKeys(defaultPanelOrder, 'crossSection')).not.toContain('crossSection');
  });
});
