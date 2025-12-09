import { useColorScheme } from '../useColorScheme';

// This is a simple re-export, so we test that it's properly exposed
describe('useColorScheme', () => {
  it('should be a function', () => {
    expect(typeof useColorScheme).toBe('function');
  });

  it('should be exported from react-native', () => {
    // This hook is directly re-exported from react-native
    // We verify it's available
    expect(useColorScheme).toBeDefined();
  });
});
