import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo, AppState, Modal, Pressable, ScrollView,
  StyleSheet, useWindowDimensions, View, type LayoutChangeEvent, type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { AppText as Text } from '../components/AppText';
import { BrandHomeButton } from '../components/BrandHomeButton';
import { BrandMark } from '../components/BrandMark';

import { useHomeTransition } from './HomeTransitionContext';
import { useLaunchPresentation } from './LaunchPresentation';
import { SphereIntroSurface, type SphereIntroHandle } from './SphereIntroSurface';
import { hasConsumedAppIntro, markAppIntroConsumed } from './introSession';
import { INTRO_MS, REVEAL, type RevealName } from './timeline';

export interface AdvicePart { label: string; text: string; note?: string; options?(close:()=>void): ReactNode }
export interface AnimatedTodayProps {
  /** Already localized: e.g. “12 ноября · День 10 цикла”. No invented cycle values. */
  dateLine: string;
  phaseTitle: string;
  phaseDescription?: string;
  mind: AdvicePart;
  support: AdvicePart;
  action: AdvicePart;
  gratitude: string;
  dark: boolean;
  labels: { info: string; update: string; settings: string; skip: string; close: string; sphere?: string };
  onPrivacyChange?(hidden: boolean): void;
  onInfo(): void;
  onUpdate(): void;
  onSettings(): void;
  onAbout(): void;
  /** Keep the existing DEVELOPMENT MOCK BILLING disclosure visible in QA. */
  disclosure?: string;
  /** QA preview only: mount with a new key to replay. Normal Today does not set this. */
  replay?: boolean;
  onIntroError?(message: string): void;
}

const LIGHT = {ink:'#243D50',secondary:'#62788B',edge:'#DCE3E9',center:'#F9FBFC'};
const DARK = {ink:'#EFF4FA',secondary:'#A1B3C3',edge:'#10171E',center:'#26313D'};

function Reveal({children,clock,name,done,style,onLayout}: {
  children: ReactNode; clock: SharedValue<number>; name: RevealName;
  done: boolean; style?: ViewStyle; onLayout?(event: LayoutChangeEvent): void;
}) {
  const [start,end] = REVEAL[name];
  const animation = useAnimatedStyle(() => {
    const p = Math.max(0,Math.min(1,(clock.value-start)/(end-start)));
    const fade = p*p*(3-2*p);
    // Only opacity: children reserve their final space from the first layout.
    return {opacity:fade};
  });
  return <Animated.View onLayout={onLayout} style={[style,animation]} pointerEvents={done?'auto':'none'}
    accessibilityElementsHidden={!done} importantForAccessibility={done?'auto':'no-hide-descendants'}>
    {children}
  </Animated.View>;
}

function FooterIcon({kind,color}: {kind:'info'|'update'|'settings';color:string}) {
  const paths = {
    info: 'M3 4 Q7 2 12 5 Q17 2 21 4 V20 Q17 18 12 21 Q7 18 3 20 Z M12 5 V21',
    update: 'M20 8 A8 8 0 0 0 6 4 L3 7 M3 2 V7 H8 M4 16 A8 8 0 0 0 14 20 L21 17 M21 22 V17 H16',
    settings: 'M9 3 H15 L16 6 L19 7 L22 10 L20 13 L20 17 L17 19 L14 19 L12 22 L9 20 L5 20 L3 17 L4 14 L2 11 L4 8 L7 7 Z M16 12 A4 4 0 1 1 8 12 A4 4 0 1 1 16 12',
  };
  return <Svg width={17} height={17} viewBox="0 0 24 24"><Path d={paths[kind]} fill="none" stroke={color} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" /></Svg>;
}

/** Presentation only. No purchase, phase-estimation, history or notification logic. */
export function AnimatedToday(props: AnimatedTodayProps) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { pauseDestination } = useHomeTransition();
  const [surfaceReady, setSurfaceReady] = useState(false);
  const { fontScale } = useWindowDimensions();
  const { reportScreenReady } = useLaunchPresentation();
  const palette = props.dark?DARK:LIGHT;
  const [play] = useState(() => !!props.replay || !hasConsumedAppIntro());
  const clock = useSharedValue(play ? 0 : INTRO_MS);
  const surface = useRef<SphereIntroHandle>(null);
  const [done,setDone] = useState(!play);
  const [focus,setFocus] = useState(() => navigation.isFocused());
  const [appActive,setAppActive] = useState(AppState.currentState !== 'background');
  const [access,setAccess] = useState({ready:false,reduce:false,reader:false});
  const [blocks,setBlocks] = useState<Record<string,number>>({});
  const measure = (key:string) => (event:LayoutChangeEvent) => {
    const h = Math.ceil(event.nativeEvent.layout.height);
    setBlocks(old=>old[key]===h ? old : {...old,[key]:h});
  };
  const [view,setView] = useState({width:0,height:0});
  const [slot,setSlot] = useState<{x:number;y:number;width:number;height:number}|null>(null);
  const [concealed, setConcealed] = useState(false);
  const [detail,setDetail] = useState<AdvicePart|null>(null);
  const [scrollY,setScrollY] = useState(0);
  const [footerHeight,setFooterHeight] = useState(0);

  useFocusEffect(useCallback(() => {setFocus(true); return () => setFocus(false);}, []));
  useEffect(() => {
    const appSub=AppState.addEventListener('change',state=>setAppActive(state==='active'));
    let alive=true, reduceChanged=false, readerChanged=false;
    const reduceSub=AccessibilityInfo.addEventListener('reduceMotionChanged',value=>{reduceChanged=true;setAccess(old=>({...old,reduce:value}));});
    const readerSub=AccessibilityInfo.addEventListener('screenReaderChanged',value=>{readerChanged=true;setAccess(old=>({...old,reader:value}));});
    Promise.all([AccessibilityInfo.isReduceMotionEnabled(),AccessibilityInfo.isScreenReaderEnabled()])
      .then(([reduce,reader])=>{if(alive) setAccess(old=>({ready:true,reduce:reduceChanged?old.reduce:reduce,reader:readerChanged?old.reader:reader}));})
      // On an accessibility-query failure, choose the safer static presentation.
      .catch(()=>{if(alive) setAccess(old=>({...old,ready:true,reduce:true}));});
    return ()=>{alive=false;appSub.remove();reduceSub.remove();readerSub.remove();};
  }, []);
  const finish = useCallback(() => {
    markAppIntroConsumed();
    setDone(true);
  }, []);
  const target = useMemo(() => slot ? {
    x:slot.x+slot.width/2,
    y:slot.y+slot.height/2-scrollY,
    radius:Math.max(1,Math.min(slot.width,slot.height,184)/2),
  }:null,[slot,scrollY]);
  const onRootLayout = useCallback((event: LayoutChangeEvent) => {
    const {width,height}=event.nativeEvent.layout;
    setView(old=>old.width===width && old.height===height?old:{width,height});
  }, []);
  const onSlotLayout = useCallback((event: LayoutChangeEvent) => {
    const {x,y,width,height}=event.nativeEvent.layout;
    setSlot(old=>old && old.x===x && old.y===y && old.width===width && old.height===height?old:{x,y,width,height});
  }, []);
  useEffect(() => {
    if (!surfaceReady || !focus || !appActive || pauseDestination || !target) return;
    let second: number | undefined;
    const first = requestAnimationFrame(() => { second = requestAnimationFrame(() => reportScreenReady('/today')); });
    return () => { cancelAnimationFrame(first); if (second !== undefined) cancelAnimationFrame(second); };
  }, [surfaceReady, focus, appActive, pauseDestination, target, reportScreenReady, props.dateLine, props.phaseTitle, props.mind.text, props.support.text, props.action.text]);
  // Reserve space for actual wrapped lines, insets and nav before sizing the live surface.
  const available = view.height - insets.top - footerHeight;
  const spare = available - Object.values(blocks).reduce((a,b)=>a+b,0) - 18;
  const gap = Math.max(4, Math.min(16, Math.floor((spare-68)/9)));
  const sphereLimit = Math.max(44, Math.min(184,view.width*0.48,spare - gap*6));
  const tapSize = slot ? Math.min(slot.height, slot.width, sphereLimit) : 0;
  const stackedFooter = fontScale > 1.35;
  const shortViewport = view.height > 0 && (available < 650 || view.width < 365);

  const togglePrivacy = () => {
    if (access.ready && !access.reduce && !access.reader && focus && appActive) surface.current?.pulse();
    props.onPrivacyChange?.(!concealed);
    setConcealed(!concealed);
  };
  const sphereLabel = props.labels.sphere ?? 'Sphere';
  const privateSize = Math.max(1, Math.min(view.width - 20, view.height - insets.top - insets.bottom - 8));

  function advice(part: AdvicePart, stage: 'mind'|'support'|'action') {
    return <Reveal clock={clock} name={stage} done={done} onLayout={measure(stage)}>
      <Pressable onPress={()=>setDetail(part)} accessibilityRole="button"
        accessibilityLabel={`${part.label}. ${part.text}`}>
        <Text style={[styles.label,shortViewport && {marginBottom:4},{color:palette.secondary}]}>{part.label}</Text>
        <Text style={[styles.body,shortViewport && styles.compactBody,{color:palette.ink}]}>{part.text}</Text>
      </Pressable>
    </Reveal>;
  }
  const footer = [
    {kind:'info' as const,label:props.labels.info,onPress:props.onInfo},
    {kind:'update' as const,label:props.labels.update,onPress:props.onUpdate},
    {kind:'settings' as const,label:props.labels.settings,onPress:props.onSettings},
  ];
  return <View onLayout={onRootLayout} style={[styles.root,{
    backgroundColor:palette.edge,
  }]}>
    <LinearGradient pointerEvents="none" colors={[palette.edge,palette.center,palette.edge]}
      start={{x:0,y:.5}} end={{x:1,y:.5}} locations={[0,.5,1]} style={StyleSheet.absoluteFill}/>
    {target && view.width>0 ? <View pointerEvents="none" style={[styles.surfaceClip,{
      width:view.width,height:done && !concealed?Math.max(0,view.height-footerHeight):view.height,
    }]}><View style={{width:view.width,height:view.height}}><SphereIntroSurface
      ref={surface} view={view} target={concealed ? {x:view.width / 2, y:(view.height + insets.top - insets.bottom) / 2, radius:privateSize / 2} : target} elapsed={clock} animate={play}
      active={focus && appActive && !detail && !pauseDestination} preferencesReady={access.ready}
      reducedMotion={access.reduce || access.reader} ink={palette.ink}
      onFirstFrame={() => setSurfaceReady(true)} onComplete={finish} onError={message=>{props.onIntroError?.(message);if(__DEV__) console.warn('[Tune Into Her intro]',message);}}
    /></View></View> : null}

    <View style={{flex:1, opacity:concealed ? 0 : 1}} pointerEvents={concealed ? "none" : "auto"} accessibilityElementsHidden={concealed} importantForAccessibility={concealed ? "no-hide-descendants" : "auto"}>
    <ScrollView style={styles.scroll} scrollEnabled={done} scrollEventThrottle={16}
      onScroll={event=>setScrollY(event.nativeEvent.contentOffset.y)}>
    <View style={[styles.content,{gap,paddingHorizontal:shortViewport ? 16 : 22,minHeight:Math.max(0,view.height-footerHeight),paddingTop:insets.top+6}]}>
    <Reveal clock={clock} name="chrome" done={done} onLayout={measure("header")} style={styles.header}>
      <Pressable onPress={props.onAbout} accessibilityRole="button" accessibilityLabel="THEA" style={styles.brandHit}>
        <BrandMark corporate size={27} color={palette.secondary}/>
      </Pressable>
      <Text style={[styles.date,{color:palette.ink}]}>{props.dateLine}</Text>
      <BrandHomeButton size={34} color={palette.ink} style={styles.brandHit}/>
    </Reveal>
    <Reveal clock={clock} name="phase" done={done} onLayout={measure("phase")}>
      <Text style={[styles.phase,{color:palette.ink}]}>{props.phaseTitle}</Text>
      
      {props.disclosure ? <Text style={styles.disclosure}>{props.disclosure}</Text>:null}
    </Reveal>
    {advice(props.mind,'mind')}
    {/* Text keeps its natural height; the unchanged surface follows this measured scroll slot. */}
    <View onLayout={onSlotLayout} style={[styles.sphereSlot, shortViewport && styles.compactSphere, { height: sphereLimit, maxHeight: sphereLimit }]}>
      {done && focus && appActive && !pauseDestination ? (
        <Pressable accessibilityRole="button" accessibilityLabel={sphereLabel} testID="today-sphere" onPress={togglePrivacy}
          style={{ position: 'absolute', width: tapSize, height: tapSize, borderRadius: tapSize / 2 }} />
      ) : null}
    </View>
    {advice(props.support,'support')}
    {advice(props.action,'action')}
    <Reveal clock={clock} name="action" done={done} onLayout={measure("thanks")}>
      <Text style={[styles.note,shortViewport && {lineHeight:18}, { color: palette.secondary }]}>{props.gratitude}</Text>
    </Reveal>
    </View>
    </ScrollView>
    <View onLayout={event=>setFooterHeight(event.nativeEvent.layout.height)}>
    <Reveal clock={clock} name="chrome" done={done} style={{paddingBottom:Math.max(insets.bottom,8),backgroundColor:palette.edge}}>
      <View style={[styles.footer,view.width < 380 && {paddingHorizontal:4,gap:2},stackedFooter && styles.footerStack]}>{footer.map(item=><Pressable key={item.kind} pointerEvents="box-only" onPress={() => item.onPress()}
        accessibilityRole="button" accessibilityLabel={item.label} style={[styles.footerButton,stackedFooter && styles.footerButtonStack]}>
        <FooterIcon kind={item.kind} color={palette.ink}/>
        <Text style={[styles.footerLabel,view.width < 380 && {marginLeft:3},{color:palette.ink}]}>{item.label}</Text>
      </Pressable>)}</View>
    </Reveal>
    </View>

    </View>
    {!done ? <Pressable onPress={()=>surface.current?.finish()} style={StyleSheet.absoluteFill}
      accessibilityRole="button" accessibilityLabel={props.labels.skip}/>:null}

    {concealed && <View accessibilityViewIsModal style={[StyleSheet.absoluteFill, styles.privacy, {
      paddingTop: insets.top, paddingBottom: insets.bottom}]}>
      <Pressable testID="today-private-sphere" accessibilityRole="button" accessibilityLabel={sphereLabel}
        onPress={togglePrivacy} style={{width:privateSize,height:privateSize}} />
    </View>}

    {/* The same full content remains available as an accessible focused reading view. */}
    <Modal visible={detail!==null} transparent animationType={access.reduce?'none':'fade'} onRequestClose={()=>setDetail(null)}>
      <View style={[styles.modal,{backgroundColor:palette.edge,paddingTop:insets.top+20,paddingBottom:insets.bottom+16}]}>
        <Pressable onPress={()=>setDetail(null)} style={styles.close} accessibilityRole="button">
          <Text style={{fontSize:16,color:palette.ink}}>{props.labels.close}</Text>
        </Pressable>
        <ScrollView contentContainerStyle={{padding:24}}>
          <Text style={{fontSize:21,lineHeight:26,color:palette.ink,marginBottom:18}}>{detail?.label}</Text>
          <Text style={{fontSize:19,lineHeight:29,color:palette.ink}}>{detail?.text}</Text>
          {props.phaseDescription ? <Text style={[styles.description,{color:palette.secondary}]}>{props.phaseDescription}</Text> : null}
          {detail?.note ? <Text style={{fontSize:16,lineHeight:25,color:palette.secondary,marginTop:14}}>{detail.note}</Text> : null}
          <Text style={{fontSize:16,lineHeight:23,color:palette.secondary,marginTop:14}}>{props.gratitude}</Text>
          {detail?.options?.(() => setDetail(null))}
        </ScrollView>
      </View>
    </Modal>
  </View>;
}

const styles=StyleSheet.create({
  root:{flex:1,overflow:'hidden'},
  surfaceClip:{position:'absolute',left:0,top:0,overflow:'hidden'},
  scroll:{flex:1},
  content:{paddingHorizontal:22,paddingBottom:12,gap:16,justifyContent:'space-evenly'},
  privacy:{alignItems:'center',justifyContent:'center'},
  header:{minHeight:44,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  brandHit:{width:44,height:44,justifyContent:'center',alignItems:'center'},
  date:{flex:1,textAlign:'center',fontSize:14,lineHeight:20,marginHorizontal:4},
  phase:{fontSize:21,lineHeight:26,textAlign:'center'},
  description:{fontSize:15,lineHeight:19,textAlign:'center',marginTop:2},
  label:{fontSize:12,lineHeight:16,letterSpacing:0.9,textAlign:'center',marginBottom:8},
  body:{fontSize:16,lineHeight:21,textAlign:'center'},
  compactBody:{fontSize:15,lineHeight:19},
  compactSphere:{minHeight:44},
  note:{fontSize:14,lineHeight:21,textAlign:'center',marginTop:4},
  sphereSlot:{flexShrink:1,height:'19%',minHeight:44,marginVertical:0,alignItems:'center',justifyContent:'center'},
  footer:{minHeight:48,flexDirection:'row',alignItems:'center',paddingHorizontal:9,gap:8},
  footerStack:{flexDirection:'column',alignItems:'stretch'},
  footerButtonStack:{flex:0},
  footerLabel:{fontSize:14,lineHeight:20,marginLeft:6,flexShrink:1,textAlign:'center'},
  footerButton:{flex:1,minHeight:48,paddingVertical:8,flexDirection:'row',alignItems:'center',justifyContent:'center'},
  disclosure:{fontSize:13,lineHeight:19,textAlign:'center',color:'#AA3344',marginTop:4},
  modal:{flex:1},close:{minHeight:44,justifyContent:'center',alignItems:'flex-end',paddingHorizontal:24},
});
