import { decodeBenefitsCode, encodeBenefitsCode, encodeBoardState } from './benefitsCodeUtils';

const VALID_IDS = [1, 2, 3, 4];

describe('Benefits Code', () => {
  it('round-trips the board and the ranked needs', () => {
    const code = encodeBenefitsCode({ 1: 'receiving', 2: 'reapply', 3: 'ineligible', 4: 'applied' }, [
      'food',
      'housing',
    ]);

    expect(decodeBenefitsCode(code, VALID_IDS)).toEqual({
      board: { 1: 'receiving', 2: 'reapply', 3: 'ineligible', 4: 'applied' },
      needs: ['food', 'housing'],
    });
  });

  it('still restores an older code, leaving the needs alone', () => {
    const legacy = encodeBoardState({ 1: 'receiving', 2: 'eligible' });

    expect(decodeBenefitsCode(legacy, VALID_IDS)).toEqual({
      board: { 1: 'receiving', 2: 'eligible', 3: 'eligible', 4: 'eligible' },
      needs: null,
    });
  });

  it('puts programs from the old single Rejected column into Ineligible', () => {
    // The old format used index 3 for "rejected".
    const legacy = btoa(JSON.stringify({ 1: 3 }));

    expect(decodeBenefitsCode(legacy, VALID_IDS)?.board[1]).toBe('ineligible');
  });

  it('drops programs the household no longer qualifies for', () => {
    const code = encodeBenefitsCode({ 1: 'applied', 99: 'receiving' }, []);

    expect(decodeBenefitsCode(code, VALID_IDS)?.board).toEqual({
      1: 'applied',
      2: 'eligible',
      3: 'eligible',
      4: 'eligible',
    });
  });

  it('rejects codes that are not valid', () => {
    expect(decodeBenefitsCode('not a code', VALID_IDS)).toBeNull();
    expect(decodeBenefitsCode(btoa('[1,2]'), VALID_IDS)).toBeNull();
    expect(decodeBenefitsCode(btoa(JSON.stringify({ 1: 42 })), VALID_IDS)).toBeNull();
  });
});
