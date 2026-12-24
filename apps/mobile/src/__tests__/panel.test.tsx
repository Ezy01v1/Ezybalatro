import { render, screen } from '@testing-library/react-native';
import { StyleSheet, View } from 'react-native';
import { Panel } from '@/ui/Panel';

// Jest computes no layout, so this guards the cause: with `flexGrow` inside an auto-height panel,
// Yoga stretched the sign of the home screen over the whole menu (seen on a Galaxy A56).
it('never grows its content box, whatever the tone', async () => {
  for (const tone of ['tin', 'paper', 'cream', 'night'] as const) {
    const { unmount } = await render(
      <Panel tone={tone} testID="panel">
        <View testID="content" />
      </Panel>,
    );
    for (let node = screen.getByTestId('content').parent; node; node = node.parent) {
      const style = StyleSheet.flatten(node.props.style) ?? {};
      expect(style.flexGrow ?? style.flex).toBeUndefined();
      if (node.props.testID === 'panel') break;
    }
    await unmount();
  }
});
