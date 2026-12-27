import { capabilitiesFor, getMenuCapabilities } from '../capabilities';

describe('menu capabilities', () => {
  it('returns booleans for flags that older capability objects may omit', () => {
    expect(getMenuCapabilities()).toMatchObject({
      supportsImageIcons: expect.any(Boolean),
      supportsKeyboardTypeahead: expect.any(Boolean),
      supportsSearch: expect.any(Boolean),
      supportsAsyncMenuItems: expect.any(Boolean),
    });
  });

  it.each([
    ['15.7', false, false],
    ['16.0', true, false],
    ['17.3.1', true, false],
    ['17.4', true, true],
    ['17.10', true, true],
    ['27.0', true, true],
  ] as const)('checks the iOS %s API boundaries', (version, keep, open) => {
    expect(capabilitiesFor('ios', version)).toMatchObject({
      supportsHapticFeedback: true,
      supportsSubmenus: true,
      supportsProgrammaticOpen: open,
      supportsKeepOpenOnSelect: keep,
      supportsElementSize: keep,
      supportsImageIcons: true,
      supportsKeyboardTypeahead: false,
      supportsSearch: true,
      supportsAsyncMenuItems: true,
      supportsInlineSections: true,
    });
  });
  it('distinguishes Android and unsupported platforms', () => {
    expect(capabilitiesFor('android', 24)).toMatchObject({
      supportsHapticFeedback: true,
      supportsSubmenus: true,
      supportsProgrammaticOpen: true,
      supportsKeepOpenOnSelect: true,
      supportsMixedState: true,
      supportsCustomIcons: true,
      supportsImageIcons: true,
      supportsInlineSections: true,
      supportsKeyboardTypeahead: true,
      supportsSearch: true,
      supportsAsyncMenuItems: true,
      supportsElementSize: false,
    });
    expect(capabilitiesFor('web', 0)).toEqual({
      supportsProgrammaticOpen: true,
      supportsKeepOpenOnSelect: true,
      supportsSubmenus: true,
      supportsMixedState: true,
      supportsCustomIcons: false,
      supportsImageIcons: true,
      supportsInlineSections: true,
      supportsKeyboardTypeahead: true,
      supportsSearch: true,
      supportsAsyncMenuItems: true,
      supportsElementSize: false,
      supportsHapticFeedback: false,
    });
    expect(
      Object.values(capabilitiesFor('unknown', 0)).every((value) => !value)
    ).toBe(true);
  });
});
