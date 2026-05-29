import {
  useRef,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Animated,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, space } from '@parentassist/config';
import { Ionicons } from '@expo/vector-icons';
import { useRecipeStore } from '../store/recipe-store';
import { useVoiceAssistant } from '../hooks/useVoiceAssistant';

// ── Design tokens ─────────────────────────────────────────────────────────────
const C = {
  bg: '#FDFCFA',
  accentLight: colors.accent,
  accentFaint: colors.accentLight,
  white: '#FFFFFF',
  userBubble: colors.primary,
  topBarText: colors.textSecondary,
  inputBg: colors.bgSurface,
  inputBorder: colors.borderDefault,
  divider: colors.borderDefault,
  safetyBg: '#FFF3E0',
  safetyText: '#E65100',
} as const;

// ── Types ─────────────────────────────────────────────────────────────────────

interface Bubble {
  id: string;
  role: 'ai' | 'user';
  text: string;
}

const COOK_CHIPS = [
  'Start cooking',
  'What ingredients do I need?',
  'How spicy is this?',
  'Can I substitute cream?',
];

const GENERAL_CHIPS = [
  'What should I cook tonight?',
  'Kids activity ideas',
  'Plan for Diwali',
  'Quick breakfast ideas',
];

// ── Mic ring animation ────────────────────────────────────────────────────────

function MicRings({ isListening }: { isListening: boolean }) {
  const pulse1 = useRef(new Animated.Value(1)).current;
  const pulse2 = useRef(new Animated.Value(1)).current;
  const pulse3 = useRef(new Animated.Value(1)).current;
  const opacity1 = useRef(new Animated.Value(0.12)).current;
  const opacity2 = useRef(new Animated.Value(0.2)).current;
  const opacity3 = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const makeLoop = (scale: Animated.Value, opacity: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.parallel([
            Animated.timing(scale, {
              toValue: 1.06,
              duration: 1000,
              useNativeDriver: true,
            }),
            Animated.timing(opacity, {
              toValue: isListening ? 0.55 : 0.35,
              duration: 1000,
              useNativeDriver: true,
            }),
          ]),
          Animated.parallel([
            Animated.timing(scale, {
              toValue: 1,
              duration: 1000,
              useNativeDriver: true,
            }),
            Animated.timing(opacity, {
              toValue: isListening ? 0.3 : 0.12,
              duration: 1000,
              useNativeDriver: true,
            }),
          ]),
        ]),
      );

    const loop1 = makeLoop(pulse1, opacity1, 0);
    const loop2 = makeLoop(pulse2, opacity2, 300);
    const loop3 = makeLoop(pulse3, opacity3, 600);

    loop1.start();
    loop2.start();
    loop3.start();

    return () => {
      loop1.stop();
      loop2.stop();
      loop3.stop();
    };
  }, [isListening, pulse1, pulse2, pulse3, opacity1, opacity2, opacity3]);

  return (
    <View style={styles.ringContainer}>
      {/* Outer ring */}
      <Animated.View
        style={[
          styles.ring,
          styles.ringOuter,
          { transform: [{ scale: pulse1 }], opacity: opacity1 },
        ]}
      />
      {/* Middle ring */}
      <Animated.View
        style={[
          styles.ring,
          styles.ringMiddle,
          { transform: [{ scale: pulse2 }], opacity: opacity2 },
        ]}
      />
      {/* Inner ring */}
      <Animated.View
        style={[
          styles.ring,
          styles.ringInner,
          { transform: [{ scale: pulse3 }], opacity: opacity3 },
        ]}
      />
    </View>
  );
}

// ── Typing indicator ──────────────────────────────────────────────────────────

function TypingIndicator() {
  const [dots, setDots] = useState('.');
  useEffect(() => {
    const t = setInterval(() => {
      setDots((d) => (d.length >= 3 ? '.' : d + '.'));
    }, 500);
    return () => clearInterval(t);
  }, []);
  return (
    <View style={[styles.bubble, styles.aiBubble]}>
      <Text style={styles.aiBubbleText}>Thinking{dots}</Text>
    </View>
  );
}

// ── Conversation bubbles ──────────────────────────────────────────────────────

function ChatBubble({ bubble }: { bubble: Bubble }) {
  if (bubble.role === 'user') {
    return (
      <View style={[styles.bubble, styles.userBubble]}>
        <Text style={styles.userBubbleText}>{bubble.text}</Text>
      </View>
    );
  }
  return (
    <View style={[styles.bubble, styles.aiBubble]}>
      <Text style={styles.aiBubbleText}>{bubble.text}</Text>
    </View>
  );
}

// ── Next step preview card ────────────────────────────────────────────────────

function NextStepCard({ text }: { text: string }): ReactNode {
  return (
    <View style={styles.nextStepCard}>
      <Text style={styles.nextStepLabel}>NEXT UP</Text>
      <Text style={styles.nextStepText}>{text}</Text>
    </View>
  );
}

// ── Status text with dots ─────────────────────────────────────────────────────

function StatusText({ isListening }: { isListening: boolean }) {
  const [dots, setDots] = useState('');
  useEffect(() => {
    if (!isListening) {
      setDots('');
      return;
    }
    const t = setInterval(() => {
      setDots((d) => (d.length >= 3 ? '' : d + '.'));
    }, 600);
    return () => clearInterval(t);
  }, [isListening]);
  return (
    <Text style={styles.statusText}>
      {isListening ? `Listening${dots}` : 'Tap to speak'}
    </Text>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────

export function VoiceScreen() {
  
  const router = useRouter();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const isGeneralMode = mode === 'general';

  const recipe = useRecipeStore((s) => s.activeRecipe);
  const { mutate: sendVoice, isPending } = useVoiceAssistant();

  const quickChips = isGeneralMode ? GENERAL_CHIPS : COOK_CHIPS;
  const screenTitle = isGeneralMode ? 'Family AI' : 'Cooking assistant';
  const backLabel = isGeneralMode ? '← Home' : '← Recipe';

  const openingMessage = isGeneralMode
    ? "Hi! What would you like to know? I can help with meals, kids activities, festival planning and more."
    : `I'm ready to guide you through ${recipe?.name ?? 'your recipe'} step by step. Say 'start cooking' when you're ready, or ask me anything about the recipe.`;

  const [currentStep, setCurrentStep] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const [inputText, setInputText] = useState('');
  const [safetyBanner, setSafetyBanner] = useState<string | null>(null);
  const [nextStepPreview, setNextStepPreview] = useState<string | null>(null);
  const [bubbles, setBubbles] = useState<Bubble[]>(() => [
    { id: 'opening', role: 'ai', text: openingMessage },
  ]);
  const hasStartedChat = bubbles.length > 1;

  const scrollRef = useRef<ScrollView>(null);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, []);

  const addBubble = useCallback((role: 'ai' | 'user', text: string) => {
    setBubbles((prev) => [...prev, { id: `${role}-${Date.now()}`, role, text }]);
  }, []);

  const sendMessage = useCallback(
    (text: string) => {
      if (!text.trim()) return;
      if (!isGeneralMode && !recipe) return;

      addBubble('user', text.trim());
      setInputText('');
      setSafetyBanner(null);
      setNextStepPreview(null);
      scrollToBottom();

      const requestPayload = isGeneralMode
        ? { speech: text.trim() }
        : { speech: text.trim(), recipeId: recipe!.id, currentStep, kidsPresent: false };

      sendVoice(requestPayload, {
        onSuccess: (response) => {
          addBubble('ai', response.spoken);
          if (response.safetyFlag) setSafetyBanner(response.safetyFlag);
          if (!isGeneralMode && response.stepComplete) {
            setCurrentStep((s) => s + 1);
            setNextStepPreview(response.nextStepPreview);
          } else {
            setNextStepPreview(null);
          }
          scrollToBottom();
        },
        onError: (error) => {
          const isOffline =
            !globalThis.navigator?.onLine ||
            (error instanceof Error && error.message?.includes('Network'));
          const msg = isOffline
            ? "I'm having trouble connecting. Please check your internet and try again."
            : "Something went wrong. Please try again.";
          addBubble('ai', msg);
          scrollToBottom();
        },
      });
    },
    [isGeneralMode, recipe, currentStep, sendVoice, scrollToBottom, addBubble],
  );

  const handleMicPress = useCallback(() => {
    setIsListening((l) => !l);
  }, []);

  const handleChipPress = useCallback(
    (chip: string) => {
      sendMessage(chip);
    },
    [sendMessage],
  );

  const handleSend = useCallback(() => {
    sendMessage(inputText);
  }, [inputText, sendMessage]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* ── Top bar ── */}
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Text style={styles.topBarBack}>{backLabel}</Text>
          </TouchableOpacity>
          <Text style={styles.topBarTitle}>{screenTitle}</Text>
          <View style={styles.topBarSpacer} />
        </View>

      {/* ── AI Chat hero — compact when chat starts ── */}
      <View style={[styles.micHero, hasStartedChat && styles.micHeroCompact]}>
        <View style={styles.micButton}>
          <Ionicons name="sparkles" size={24} color={colors.textOnPrimary} />
        </View>
        <View style={styles.heroText}>
          <Text style={styles.statusText}>Your family AI assistant</Text>
            <Text style={styles.heroHint}>Meals · Kids activities · Festivals</Text>
        </View>
      </View>     

        {/* ── Safety banner ── */}
        {safetyBanner ? (
          <View style={styles.safetyBanner}>
            <Text style={styles.safetyBannerText}>⚠️ {safetyBanner}</Text>
          </View>
        ) : null}

        {/* ── Conversation ── */}
        <ScrollView
          ref={scrollRef}
          style={styles.chatScroll}
          contentContainerStyle={styles.chatContent}
          showsVerticalScrollIndicator={false}
        >
          {bubbles.map((b) => (
            <ChatBubble key={b.id} bubble={b} />
          ))}
          {isPending ? <TypingIndicator /> : null}
          {nextStepPreview ? <NextStepCard text={nextStepPreview} /> : null}
        </ScrollView>

        {/* ── Quick suggestion chips ── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
          style={{ flexGrow: 0 }}
        >
          {quickChips.map((chip) => (
            <TouchableOpacity
              key={chip}
              style={styles.chip}
              onPress={() => handleChipPress(chip)}
              activeOpacity={0.75}
            >
              <Text style={styles.chipText}>{chip}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* ── Input row ── */}
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={inputText}
            onChangeText={setInputText}
            placeholder="Type or speak…"
            placeholderTextColor="rgba(0,0,0,0.35)"
            onSubmitEditing={handleSend}
            returnKeyType="send"
            blurOnSubmit={false}
          />
          <TouchableOpacity
            style={styles.sendBtn}
            onPress={handleSend}
            activeOpacity={0.85}
            disabled={!inputText.trim()}
            accessibilityRole="button"
            accessibilityLabel="Send message"
          >
            <Text style={styles.sendBtnIcon}>➤</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  flex: { flex: 1 },

  // Top bar
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.pagePad,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.divider,
  },
  topBarBack: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: C.accentLight,
    minWidth: 70,
  },
  topBarTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.body,
    fontSize: 12,
    color: C.topBarText,
  },
  topBarSpacer: { minWidth: 70 },

  // Mic hero

   micHero: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderDefault,
    },
      micHeroCompact: {
      paddingTop: 8,
      paddingBottom: 8,
    },
    heroText: {
    flex: 1,
    gap: 2,
   },
    statusText: {
      fontFamily: fonts.bodyMed,
      fontSize: 14,
      color: colors.textPrimary,
    },
    heroHint: {
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.textSecondary,
    },
  ringContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    width: 120,
    height: 120,
  },
  ring: {
    position: 'absolute',
    borderStyle: 'solid',
    borderColor: colors.accent,
    borderRadius: 1000,
  },
  ringOuter: {
    width: 120,
    height: 120,
    borderWidth: 1.5,
  },
  ringMiddle: {
    width: 96,
    height: 96,
    borderWidth: 1.5,
  },
  ringInner: {
    width: 72,
    height: 72,
    borderWidth: 1.5,
  },
  micButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.accent,
    borderWidth: 3,
    borderColor: C.white,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  micButtonIcon: {
    fontSize: 26,
  },

  // Safety banner
  safetyBanner: {
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: C.safetyBg,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  safetyBannerText: {
    fontFamily: fonts.body,
    fontSize: 12.5,
    color: C.safetyText,
    lineHeight: 18,
},

  // Chat
  chatScroll: { flex: 1 },
  chatContent: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 10,
  },
  bubble: {
    maxWidth: '85%',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  aiBubble: {
    alignSelf: 'flex-start',
    backgroundColor: C.white,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
  },
  aiBubbleText: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.textPrimary,
    lineHeight: 20,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: C.userBubble,
    borderRadius: 16,
    borderBottomRightRadius: 4,
  },
  // userBubbleText — was white, now light bg so needs white since bubble is primary green
  userBubbleText: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.textOnPrimary,  // keep white — bubble is still colored
    lineHeight: 20,
  },

  nextStepCard: {
    backgroundColor: 'rgba(233,113,85,0.12)',
    borderRadius: 12,
    borderLeftWidth: 3,
    borderLeftColor: colors.accent,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 4,
  },
  nextStepLabel: {
    fontFamily: fonts.body,
    fontSize: 9,
    color: C.accentLight,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  nextStepText: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: C.white,
    lineHeight: 18,
  },

  chipsRow: {
    paddingHorizontal: 16,
    paddingVertical: 2,
    gap: 6,
    alignItems: 'center',
  },
  chip: {
    borderWidth: 1,
    borderColor: colors.borderActivePill,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    maxHeight: 30,
    justifyContent: 'center',
  },
  chipText: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.accentDark,
  },

  // Input row
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: C.divider,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  input: {
    flex: 1,
    backgroundColor: C.inputBg,
    borderWidth: 1,
    borderColor: C.inputBorder,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.textPrimary,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnIcon: {
    fontSize: 15,
    color: C.white,
  },
});
