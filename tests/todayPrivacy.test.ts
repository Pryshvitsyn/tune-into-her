import { readFileSync } from 'node:fs';
import vm from 'node:vm';

import ts from 'typescript';
import { expect, it, vi } from 'vitest';

type Node = { type: unknown; props: Record<string, any> };
it('keeps Today covered across a background round trip and restores it on the second tap', () => {
  const slots: unknown[] = [];
  let cursor = 0;
  const state = (initial: any) => {
    const id = cursor++;
    if (!(id in slots)) slots[id] = typeof initial === 'function' ? initial() : initial;
    return [slots[id], (value: unknown) => { slots[id] = typeof value === 'function' ? value(slots[id]) : value; }];
  };
  const jsx = (type: unknown, props: Node['props']): Node => ({ type, props });
  let foreground: ((status: string) => void) | undefined;
  const subscription = { remove() {} };
  const modules: Record<string, unknown> = {
    react: { useState: state, useEffect: (run: () => void) => run(), useMemo: (fn: () => unknown) => fn(),
      useRef: (current: unknown) => ({ current }), useCallback: (fn: unknown) => fn },
    'react/jsx-runtime': { jsx, jsxs: jsx },
    'react-native': { View: 'View', Pressable: 'Pressable', Image: 'Image', ScrollView: 'ScrollView', Modal: 'Modal',
      StyleSheet: { create: (styles: unknown) => styles }, useWindowDimensions: () => ({ fontScale: 1 }),
      AppState: { currentState: 'active', addEventListener: (_: string, cb: typeof foreground) => { foreground = cb; return subscription; } },
      AccessibilityInfo: { addEventListener: () => subscription, isReduceMotionEnabled: async () => true, isScreenReaderEnabled: async () => true } },
    'expo-router': { useFocusEffect() {}, useNavigation: () => ({ isFocused: () => true }) },
    'react-native-reanimated': { useSharedValue: (value: number) => ({ value }) },
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ top: 40, bottom: 30 }) },
    './SphereIntroSurface': { SphereIntroSurface: 'LiveSphere' },
    './introSession': { hasConsumedAppIntro: () => true },
    './HomeTransitionContext': { useHomeTransition: () => ({ pauseDestination: false }) },
    './LaunchPresentation': { useLaunchPresentation: () => ({}) },
  };
  const exports: Record<string, (props: unknown) => Node> = {};
  const src = readFileSync(new URL('../src/intro/AnimatedToday.tsx', import.meta.url), 'utf8');
  const code = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  vm.runInNewContext(code, { exports, require: (id: string) => modules[id] ?? {} });
  const part = { label: 'Support', text: 'Private text' };
  const onPrivacyChange = vi.fn();
  const render = () => { cursor = 0; return exports.AnimatedToday!({ labels: {}, mind: part, support: part, action: part, onPrivacyChange }); };
  function find(node: any, predicate: (n: Node) => boolean): Node | undefined {
    if (Array.isArray(node)) return node.map(n => find(n, predicate)).find(Boolean);
    if (!node?.props) return;
    return predicate(node) ? node : find(node.props.children, predicate);
  }
  const button = (node: Node, id: string) => find(node, n => n.props.testID === id)!;
  let tree = render();
  tree.props.onLayout({ nativeEvent: { layout: { width: 375, height: 812 } } });
  find(tree, n => n.type === 'View' && n.props.onLayout && n !== tree)!.props.onLayout({ nativeEvent: { layout: { x:20,y:200,width:335,height:150 } } });
  button(tree, 'today-sphere').props.onPress();
  foreground!('background'); tree = render();
  expect(button(tree, 'today-private-sphere').props.style.width).toBe(355);
  expect(find(tree, n => n.type === 'LiveSphere')!.props.active).toBe(false);
  foreground!('active'); tree = render();
  const live = find(tree, n => n.type === 'LiveSphere')!;
  expect(live.props.active).toBe(true);
  expect(live.props.target).toEqual({ x:187.5, y:411, radius:177.5 });
  expect(find(tree, n => n.props.accessibilityElementsHidden === true && n.props.pointerEvents === 'none')).toBeDefined();
  button(tree, 'today-private-sphere').props.onPress(); tree = render();
  expect(button(tree, 'today-private-sphere')).toBeUndefined();
  expect(button(tree, 'today-sphere')).toBeDefined();
  expect(onPrivacyChange.mock.calls).toEqual([[true], [false]]);
});
