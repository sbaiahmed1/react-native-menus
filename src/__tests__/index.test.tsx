import { asSFSymbol, CommonSFSymbols, isLikelySFSymbol } from '../sf-symbols';

describe('SF Symbol names', () => {
  it.each([...CommonSFSymbols, 'arrow.up.circle.fill', 'square.grid.2x2'])(
    'accepts %s',
    (name) => {
      expect(isLikelySFSymbol(name)).toBe(true);
    }
  );

  it.each(['', 'arrow..up', '.heart', 'heart.', 'arrow up', 'x'.repeat(129)])(
    'rejects malformed names like "%s"',
    (name) => {
      expect(isLikelySFSymbol(name)).toBe(false);
    }
  );

  it('warns in development but preserves the supplied name', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      expect(asSFSymbol('arrow up')).toBe('arrow up');
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('arrow up'));
    } finally {
      warn.mockRestore();
    }
  });
});
