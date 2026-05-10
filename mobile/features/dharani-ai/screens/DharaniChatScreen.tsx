import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Animated,
  useWindowDimensions,
  Alert,
  Image,
  ScrollView,
  Modal,
  StatusBar as RNStatusBar,
} from "react-native";
import { MaterialIcons, Ionicons } from "@expo/vector-icons";
import RenderHTML from "react-native-render-html";



import { LinearGradient } from "expo-linear-gradient";



import { BlurView } from "expo-blur";



import { useThemeColors } from "@core/hooks/useThemeColors";



import { fontFamily } from "@core/theme/fonts";



import {

  dharaniApi,

  ChatMessage,

  Conversation,

  ChatLimit,

  DharaniCitation,

  filterCitationsUsedInAnswer,

  renumberDharaniCitationsForDisplay,

} from "@features/dharani-ai/api/dharaniai.api";



import { markdownToHtml } from "@features/dharani-ai/utils/markdown-to-html";



import { useAuth } from "@core/hooks/useAuth";



import { SafeAreaView } from "react-native-safe-area-context";



import MASCOT_IMG from "@assets/dharani.png";
const SUGGESTIONS = [

  { id: 1, text: "Explain with real example", icon: "lightbulb" },

  { id: 2, text: "Give 3 practice questions", icon: "quiz" },

  { id: 3, text: "Summarize 5 bullet points", icon: "format-list-bulleted" },

];



/** Calculate XP cost for queries beyond limit (matches web: 4^(2^index)) */

function calculateQueryCost(beyondIndex: number): number {

  return Math.pow(4, Math.pow(2, beyondIndex));

}



/** Format current time as HH:MM - mirrors web's nowTime */

function nowTime(): string {

  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

}



const AnimatedMessage: React.FC<{ children: React.ReactNode; isUser: boolean }> = ({

  children,

}) => {

  const fadeAnim = useMemo(() => new Animated.Value(0), []);



  const slideAnim = useMemo(() => new Animated.Value(10), []);



  useEffect(() => {

    Animated.parallel([

      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),



      Animated.timing(slideAnim, { toValue: 0, duration: 400, useNativeDriver: true }),

    ]).start();

  }, [fadeAnim, slideAnim]);



  return (

    <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>

      {children}

    </Animated.View>

  );

};



/** Split "Book › Chapter › Topic" into primary (topic) + trail (book › chapter). Mirrors web. */

function splitCitationLabel(label: string): { primary: string; secondary?: string } {

  const parts = label

    .split(" › ")

    .map((p) => p.trim())

    .filter(Boolean);

  if (parts.length === 0) return { primary: label };

  if (parts.length === 1) return { primary: parts[0]! };

  return {

    primary: parts[parts.length - 1]!,

    secondary: parts.slice(0, -1).join(" › "),

  };

}



/** Sources panel component - mirrors web's DharaniSourcesPanel */

const SourcesPanel: React.FC<{

  citations?: DharaniCitation[];

  sourcesLoading?: boolean;

  colors: ReturnType<typeof useThemeColors>;

}> = ({ citations, sourcesLoading, colors }) => {

  const [expanded, setExpanded] = useState(false);



  if (sourcesLoading) {

    return (

      <View style={[styles.sourcesPanel, { backgroundColor: colors.surface + "95", borderColor: colors.border }]}>

        <View style={styles.sourcesHeader}>

          <Ionicons name="book-outline" size={14} color={colors.primary} />

          <Text style={[styles.sourcesTitle, { color: colors.text }]}>Finding sources…</Text>

        </View>

        <View style={styles.skeletonContainer}>

          <View style={[styles.skeletonLine, { width: "88%", backgroundColor: colors.border }]} />

          <View style={[styles.skeletonLine, { width: "72%", backgroundColor: colors.border }]} />

          <View style={[styles.skeletonLine, { width: "55%", backgroundColor: colors.border }]} />

        </View>

      </View>

    );

  }



  if (!citations?.length) return null;



  return (

    <View style={[styles.sourcesPanel, { backgroundColor: colors.surface + "95", borderColor: colors.border }]}>

      <TouchableOpacity style={styles.sourcesHeader} onPress={() => setExpanded(!expanded)}>

        <Ionicons name="book-outline" size={14} color={colors.primary} />

        <Text style={[styles.sourcesTitle, { color: colors.text }]}>

          Sources <Text style={{ color: colors.textSecondary }}>({citations.length})</Text>

        </Text>

        <Ionicons

          name={expanded ? "chevron-down" : "chevron-forward"}

          size={16}

          color={colors.textSecondary}

        />

      </TouchableOpacity>

      {expanded && (

        <View style={[styles.sourcesList, { borderTopColor: colors.border }]}>

          {citations.map((c) => {

            const { primary, secondary } = splitCitationLabel(c.label);

            return (

              <View key={c.index} style={styles.citationRow}>

                <View style={[styles.citationIndexBadge, { backgroundColor: colors.primary + "15" }]}>

                  <Text style={[styles.citationIndexText, { color: colors.primary }]}>{c.index}</Text>

                </View>

                <View style={styles.citationContent}>

                  <Text style={[styles.citationPrimary, { color: colors.text }]}>{primary}</Text>

                  {secondary ? (

                    <Text style={[styles.citationSecondary, { color: colors.textSecondary }]}>

                      {secondary}

                    </Text>

                  ) : null}

                  {c.href ? (

                    <TouchableOpacity

                      style={styles.openInSyllabusBtn}

                      onPress={() => {/* Navigate to syllabus - implementation depends on navigation setup */}}

                    >

                      <Text style={[styles.openInSyllabusText, { color: colors.primary }]}>

                        Open in syllabus

                      </Text>

                      <Ionicons name="open-outline" size={12} color={colors.primary} />

                    </TouchableOpacity>

                  ) : null}

                </View>

              </View>

            );

          })}

        </View>

      )}

    </View>

  );

};



// Memoized Message Component (Moved Outside for performance)

const MessageItem = React.memo(

  ({

    item,

    width: contentWidth,

    colors,

  }: {

    item: ChatMessage;

    width: number;

    colors: ReturnType<typeof useThemeColors>;

  }) => {

    const isUser = item.role === "user";



    return (

      <AnimatedMessage isUser={isUser}>

        <View style={styles.messageRow}>

          <View style={[styles.messageWrapper, isUser ? styles.userWrapper : styles.aiWrapper]}>

            {!isUser && (

              <View style={[styles.avatarCircle, { backgroundColor: colors.primary + "15" }]}>

                <Image source={MASCOT_IMG} style={styles.avatarImg} alt="Dharani Mascot" />

              </View>

            )}



            {isUser ? (

              <LinearGradient

                colors={["#6C5CE7", "#8B3DFF"]}

                start={{ x: 0, y: 0 }}

                end={{ x: 1, y: 1 }}

                style={[styles.messageBubble, styles.userBubble]}

              >

                <Text style={[styles.userText, { fontFamily: fontFamily.nunitoSemiBold }]}>

                  {item.content}

                </Text>

              </LinearGradient>

            ) : (

              <View

                style={[

                  styles.messageBubble,

                  styles.aiBubble,

                  { backgroundColor: colors.surface, borderColor: colors.border },

                ]}

              >

                <RenderHTML

                  contentWidth={contentWidth * 0.7}

                  source={{ html: markdownToHtml(item.content) }}

                  baseStyle={{

                    color: colors.text,

                    fontFamily: fontFamily.nunitoRegular,

                    fontSize: 15,

                    lineHeight: 22,

                  }}

                  tagsStyles={{

                    p: {

                      marginBottom: 10,

                      fontFamily: fontFamily.nunitoRegular,

                      fontSize: 15,

                      lineHeight: 22,

                    },

                    strong: { fontFamily: fontFamily.nunitoBold, color: colors.primary },

                    b: { fontFamily: fontFamily.nunitoBold, color: colors.primary },

                    em: { fontFamily: fontFamily.nunitoRegular, fontStyle: "italic" },

                    i: { fontFamily: fontFamily.nunitoRegular, fontStyle: "italic" },

                    li: {

                      fontFamily: fontFamily.nunitoRegular,

                      marginBottom: 8,

                      fontSize: 15,

                      lineHeight: 22,

                    },

                    ul: { paddingLeft: 15, marginBottom: 10 },

                    ol: { paddingLeft: 15, marginBottom: 10 },

                    h1: {

                      fontFamily: fontFamily.nunitoBold,

                      marginBottom: 12,

                      fontSize: 22,

                      color: colors.text,

                    },

                    h2: {

                      fontFamily: fontFamily.nunitoBold,

                      marginBottom: 10,

                      fontSize: 20,

                      color: colors.text,

                    },

                    h3: {

                      fontFamily: fontFamily.nunitoBold,

                      marginBottom: 8,

                      fontSize: 18,

                      color: colors.text,

                    },

                    h4: {

                      fontFamily: fontFamily.nunitoBold,

                      marginBottom: 6,

                      fontSize: 16,

                      color: colors.text,

                    },

                    h5: {

                      fontFamily: fontFamily.nunitoBold,

                      marginBottom: 4,

                      fontSize: 15,

                      color: colors.text,

                    },

                    h6: {

                      fontFamily: fontFamily.nunitoBold,

                      marginBottom: 4,

                      fontSize: 14,

                      color: colors.text,

                    },

                    blockquote: {

                      backgroundColor: colors.surface + "40",

                      borderLeftWidth: 4,

                      borderLeftColor: colors.primary,

                      paddingLeft: 12,

                      paddingVertical: 8,

                      marginBottom: 10,

                      fontStyle: "italic",

                    },

                    code: {

                      backgroundColor: colors.surface + "60",

                      fontFamily: "monospace",

                      paddingHorizontal: 6,

                      paddingVertical: 2,

                      borderRadius: 4,

                      fontSize: 14,

                    },

                    pre: {

                      backgroundColor: colors.surface + "80",

                      padding: 12,

                      borderRadius: 8,

                      marginBottom: 10,

                      overflow: "hidden",

                    },

                    table: { marginBottom: 10, borderWidth: 1, borderColor: colors.border },

                    th: {

                      fontFamily: fontFamily.nunitoBold,

                      backgroundColor: colors.surface + "40",

                      padding: 8,

                      borderWidth: 1,

                      borderColor: colors.border,

                    },

                    td: { padding: 8, borderWidth: 1, borderColor: colors.border },

                    hr: { height: 1, backgroundColor: colors.border, marginVertical: 10 },

                    math: {

                      fontFamily: "serif",

                      fontSize: 16,

                      fontStyle: "italic",

                      marginVertical: 4,

                    },

                    "math-inline": {

                      fontFamily: "serif",

                      fontSize: 15,

                      fontStyle: "italic",

                    },

                    span: { fontSize: 15, lineHeight: 22 },

                    "math-block": {

                      fontFamily: "serif",

                      fontSize: 16,

                      fontStyle: "italic",

                      marginVertical: 8,

                      textAlign: "center",

                    },

                  }}

                  renderers={{

                    ul: ({ children }: any) => (

                      <View style={{ paddingLeft: 8, marginBottom: 10 }}>

                        {React.Children.map(children, (child, index) => (

                          <View

                            key={index}

                            style={{

                              flexDirection: "row",

                              alignItems: "flex-start",

                              marginBottom: 4,

                            }}

                          >

                            <Text

                              style={{

                                fontSize: 15,

                                lineHeight: 22,

                                color: colors.text,

                                marginRight: 8,

                              }}

                            >

                              {"\u2022"}

                            </Text>

                            <View style={{ flex: 1 }}>{child}</View>

                          </View>

                        ))}

                      </View>

                    ),

                    ol: ({ children }: any) => (

                      <View style={{ paddingLeft: 8, marginBottom: 10 }}>

                        {React.Children.map(children, (child, index) => (

                          <View

                            key={index}

                            style={{

                              flexDirection: "row",

                              alignItems: "flex-start",

                              marginBottom: 4,

                            }}

                          >

                            <Text

                              style={{

                                fontSize: 15,

                                lineHeight: 22,

                                color: colors.text,

                                marginRight: 8,

                                fontFamily: fontFamily.nunitoBold,

                              }}

                            >

                              {index + 1}.

                            </Text>

                            <View style={{ flex: 1 }}>{child}</View>

                          </View>

                        ))}

                      </View>

                    ),

                    li: ({ children }: any) => <View style={{ flex: 1 }}>{children}</View>,

                    math: ({ TDefaultRenderer, ...rendererProps }: any) => (

                      <TDefaultRenderer

                        {...rendererProps}

                        style={[

                          rendererProps.style,

                          {

                            fontFamily: "serif",

                            fontSize: 15,

                            fontStyle: "italic",

                          },

                        ]}

                      />

                    ),

                  }}

                />

              </View>

            )}

          </View>



          {!isUser && (

            <SourcesPanel

              citations={item.citations}

              sourcesLoading={item.sourcesLoading}

              colors={colors}

            />

          )}

          {item.time ? (

            <Text style={[styles.messageTime, { color: colors.textSecondary }]}>

              {item.time}

            </Text>

          ) : null}

        </View>

      </AnimatedMessage>

    );

  },

);



const DharaniChatScreen: React.FC = () => {

  const themeColors = useThemeColors();

  const { user } = useAuth();

  const { width } = useWindowDimensions();



  // Chat State

  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [inputText, setInputText] = useState("");

  const [isLoading, setIsLoading] = useState(false);

  const [conversationId, setConversationId] = useState<string | undefined>();



  // Chat Limit State - mirrors web

  const [chatLimit, setChatLimit] = useState<ChatLimit | null>(null);



  // History State

  const [historyModalVisible, setHistoryModalVisible] = useState(false);

  const [allConversations, setAllConversations] = useState<Conversation[]>([]);

  const [isLoadingHistory, setIsLoadingHistory] = useState(false);



  const flatListRef = useRef<FlatList>(null);

  const mascotAnim = useMemo(() => new Animated.Value(0), []);

  const abortControllerRef = useRef<AbortController | null>(null);



  /** Load chat limit - mirrors web's loadChatLimit */

  const loadChatLimit = useCallback(async () => {

    try {

      const limit = await dharaniApi.getChatLimit();

      if (limit) setChatLimit(limit);

    } catch (err) {

      console.error("Failed to load chat limit:", err);

    }

  }, []);



  /** Load latest session with proper error handling */

  const loadLatestSession = useCallback(async () => {

    try {

      const history = await dharaniApi.getConversations();

      if (history.length > 0) {

        setConversationId(history[0].id);

        // Filter out system messages and apply citation filtering like web

        const storedMessages = history[0].content.messages || [];

        const filteredMessages = storedMessages

          .filter((m: ChatMessage) => m.role !== "system")

          .map((m: ChatMessage) => {

            if (m.role === "assistant" && m.citations && m.citations.length > 0) {

              const filtered = filterCitationsUsedInAnswer(m.citations, m.content);

              return { ...m, citations: filtered.length > 0 ? filtered : undefined };

            }

            return m;

          });

        setMessages(filteredMessages);

      }

    } catch (err) {

      console.error("Failed to load latest session:", err);

      Alert.alert("Error", "Failed to load chat history. Please try again.");

    }

  }, []);



  useEffect(() => {

    Animated.loop(

      Animated.sequence([

        Animated.timing(mascotAnim, { toValue: 1, duration: 2400, useNativeDriver: true }),

        Animated.timing(mascotAnim, { toValue: 0, duration: 2400, useNativeDriver: true }),

      ]),

    ).start();



    // Load chat limit and latest session on mount - mirrors web

    loadChatLimit();

    setTimeout(() => loadLatestSession(), 0);



    // Cleanup: abort any ongoing streaming request on unmount

    return () => {

      if (abortControllerRef.current) {

        abortControllerRef.current.abort();

      }

    };

  }, [mascotAnim, loadLatestSession, loadChatLimit]);



  const handleNewChat = useCallback(() => {

    setMessages([]);



    setConversationId(undefined);



    setInputText("");

  }, []);



  const handleOpenHistory = async () => {

    setIsLoadingHistory(true);



    setHistoryModalVisible(true);



    try {

      const history = await dharaniApi.getConversations();



      setAllConversations(history);

    } catch {

      Alert.alert("Error", "Failed to load chat history");

    } finally {

      setIsLoadingHistory(false);

    }

  };



  const handleDeleteConversation = (id: string) => {

    Alert.alert("Delete Chat", "Are you sure you want to delete this conversation permanently?", [

      { text: "Cancel", style: "cancel" },



      {

        text: "Delete",

        style: "destructive",

        onPress: async () => {

          try {

            await dharaniApi.deleteConversation(id);



            setAllConversations((prev) => prev.filter((c) => c.id !== id));



            if (conversationId === id) {

              handleNewChat();

            }

          } catch {

            Alert.alert("Error", "Failed to delete");

          }

        },

      },

    ]);

  };



  const handleSelectConversation = async (conv: Conversation) => {

    setConversationId(conv.id);

    setHistoryModalVisible(false);



    // Try to use cached messages first

    let msgs = conv.content?.messages?.filter((m: ChatMessage) => m.role !== "system") || [];



    // If empty, fetch full conversation from server (mirrors web behavior)

    if (msgs.length === 0) {

      try {

        const fullConv = await dharaniApi.getConversation(conv.id);

        if (fullConv?.content?.messages?.length) {

          msgs = fullConv.content.messages.filter((m) => m.role !== "system");

          // Update cached conversation list

          setAllConversations((prev) =>

            prev.map((c) => (c.id === fullConv.id ? { ...c, ...fullConv } : c))

          );

        }

      } catch {

        // Keep empty; sidebar entry may be stale

      }

    }



    setMessages(msgs);

  };



  /** Handle send with real-time streaming - mirrors web's sendMessage */

  const handleSend = async (text: string = inputText) => {

    if (!text.trim() || isLoading) return;



    let fullPrompt = text;

    const topic = inputText.trim();



    if (text === "Explain with real example") {

      fullPrompt = topic

        ? `Explain "${topic}" with real world examples.`

        : "Explain the current topic with real world examples.";

    } else if (text === "Give 3 practice questions") {

      fullPrompt = topic

        ? `Give me 3 practice questions for "${topic}".`

        : "Give me 3 practice questions on the current topic.";

    } else if (text === "Summarize 5 bullet points") {

      fullPrompt = topic

        ? `Summarize "${topic}" in 5 concise bullet points.`

        : "Summarize the current topic in 5 concise bullet points.";

    }



    // Add user message

    const userMsg: ChatMessage = { role: "user", content: fullPrompt, time: nowTime() };

    setMessages((prev) => [...prev, userMsg]);

    setInputText("");

    setIsLoading(true);



    // Add placeholder AI message with sourcesLoading=true - mirrors web

    const aiMsg: ChatMessage = {

      role: "assistant",

      content: "",

      sourcesLoading: true,

      time: nowTime(),

    };

    setMessages((prev) => [...prev, aiMsg]);



    try {

      // Create abort controller for this request

      abortControllerRef.current = new AbortController();



      // Use streaming API for real-time updates

      const res = await dharaniApi.sendMessageStreaming(

        fullPrompt,

        conversationId,

        (chunkText) => {

          if (abortControllerRef.current?.signal.aborted) return;

          // Update message content in real-time as chunks arrive

          setMessages((prev) => {

            const lastMsg = prev[prev.length - 1];

            if (lastMsg?.role === "assistant") {

              return [

                ...prev.slice(0, -1),

                { ...lastMsg, content: chunkText, sourcesLoading: true },

              ];

            }

            return prev;

          });

        },

        abortControllerRef.current?.signal

      );



      setConversationId(res.conversationId);



      // Filter citations to only those used in answer - mirrors web

      const hasRetrievalCitations = res.citations && res.citations.length > 0;

      const filtered = hasRetrievalCitations

        ? filterCitationsUsedInAnswer(res.citations!, res.text)

        : [];



      // Renumber citations for display - mirrors web

      const { body: displayBody, citations: displayCitations } =

        filtered.length > 0

          ? renumberDharaniCitationsForDisplay(res.text, filtered)

          : { body: res.text, citations: filtered };



      // Final update with filtered citations and sourcesLoading=false

      setMessages((prev) => {

        const lastMsg = prev[prev.length - 1];

        if (lastMsg?.role === "assistant") {

          return [

            ...prev.slice(0, -1),

            {

              ...lastMsg,

              content: displayBody,

              citations: displayCitations.length > 0 ? displayCitations : undefined,

              sourcesLoading: false,

            },

          ];

        }

        return prev;

      });



      // Update chat limit if quota was consumed - mirrors web

      if (res.quotaConsumed) {

        setChatLimit((prev) => {

          if (!prev) return prev;

          const newRemaining = prev.remaining > 0 ? prev.remaining - 1 : 0;

          const newBeyondToday = prev.remaining > 0 ? prev.beyondToday : prev.beyondToday + 1;

          const nextCost = newRemaining === 0 ? calculateQueryCost(newBeyondToday) : 0;

          return { ...prev, remaining: newRemaining, beyondToday: newBeyondToday, nextCost };

        });

      }

    } catch (err: unknown) {

      const message = err instanceof Error ? err.message : "Something went wrong";



      // Update last message with error - mirrors web's error handling

      setMessages((prev) => {

        const lastMsg = prev[prev.length - 1];

        if (lastMsg?.role === "assistant") {

          return [

            ...prev.slice(0, -1),

            {

              ...lastMsg,

              content: `Sorry, I ran into an error: ${message}`,

              sourcesLoading: false,

              citations: undefined,

            },

          ];

        }

        return prev;

      });



      // Refresh actual limit after failure - mirrors web

      void loadChatLimit();

    } finally {

      setIsLoading(false);

      abortControllerRef.current = null;

    }

  };



  const renderMessage = useCallback(

    ({ item }: { item: ChatMessage }) => (

      <MessageItem item={item} width={width} colors={themeColors} />

    ),

    [width, themeColors],

  );



  const renderHistoryItem = ({ item }: { item: Conversation }) => {

    const isActive = conversationId === item.id;



    const date = new Date(item.updatedAt);



    const dateStr = date.toLocaleDateString(undefined, {

      month: "short",

      day: "numeric",

      hour: "2-digit",

      minute: "2-digit",

    });



    return (

      <View style={[styles.historyRow, { borderBottomColor: themeColors.border }]}>

        <TouchableOpacity

          style={styles.historyContent}

          onPress={() => handleSelectConversation(item)}

        >

          <View

            style={[

              styles.historyIconCircle,

              { backgroundColor: isActive ? themeColors.primary + "15" : themeColors.surface },

            ]}

          >

            <Ionicons

              name="chatbubble-outline"

              size={18}

              color={isActive ? themeColors.primary : themeColors.textSecondary}

            />

          </View>



          <View style={styles.historyTextContainer}>

            <Text

              style={[

                styles.historyTitle,

                {

                  color: isActive ? themeColors.primary : themeColors.text,

                  fontFamily: isActive ? fontFamily.nunitoBold : fontFamily.nunitoSemiBold,

                },

              ]}

              numberOfLines={1}

            >

              {item.title || "New Chat"}

            </Text>



            <Text

              style={[

                styles.historyDate,

                { color: themeColors.textMuted, fontFamily: fontFamily.nunitoRegular },

              ]}

            >

              {dateStr}

            </Text>

          </View>

        </TouchableOpacity>



        <TouchableOpacity

          style={styles.historyDeleteBtn}

          onPress={() => handleDeleteConversation(item.id)}

        >

          <MaterialIcons name="delete-outline" size={20} color="#FF5252" />

        </TouchableOpacity>

      </View>

    );

  };



  return (

    <SafeAreaView

      style={[styles.container, { backgroundColor: themeColors.background }]}

      edges={["bottom"]}

    >

      <KeyboardAvoidingView

        behavior="padding"

        style={styles.keyboardView}

        keyboardVerticalOffset={Platform.OS === "ios" ? 120 : (RNStatusBar.currentHeight || 0) + 70}

      >

        <BlurView intensity={80} style={[styles.header, { borderBottomColor: themeColors.border }]}>

          <Animated.View

            style={{

              transform: [

                {

                  translateY: mascotAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }),

                },

              ],

            }}

          >

            <View style={styles.headerMascotContainer}>

              <Image source={MASCOT_IMG} style={styles.headerMascot} alt="Dharani Mascot" />

            </View>

          </Animated.View>



          <View style={styles.headerContent}>

            <Text

              style={[

                styles.headerTitle,

                { color: themeColors.text, fontFamily: fontFamily.nunitoBold },

              ]}

            >

              Dharani AI

            </Text>



            <View style={styles.statusRow}>

              <View style={styles.onlineDot} />



              <Text

                style={[

                  styles.headerSubtitle,

                  { color: themeColors.textSecondary, fontFamily: fontFamily.nunitoRegular },

                ]}

              >

                Online Assistant

              </Text>

            </View>

          </View>



          <View style={styles.headerActions}>

            <TouchableOpacity onPress={handleNewChat} style={styles.actionIcon}>

              <MaterialIcons name="add" size={24} color={themeColors.primary} />

            </TouchableOpacity>



            <TouchableOpacity onPress={handleOpenHistory} style={styles.actionIcon}>

              <MaterialIcons name="history" size={24} color={themeColors.textSecondary} />

            </TouchableOpacity>

          </View>

        </BlurView>



        <FlatList

          ref={flatListRef}

          data={messages}

          renderItem={renderMessage}

          keyExtractor={(_, i) => i.toString()}

          contentContainerStyle={styles.listContent}

          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}

          initialNumToRender={10}

          maxToRenderPerBatch={10}

          windowSize={5}

          removeClippedSubviews={Platform.OS === "android"}

          ListEmptyComponent={

            <View style={styles.emptyContainer}>

              <Image source={MASCOT_IMG} style={styles.largeMascot} alt="Dharani Mascot" />



              <Text

                style={[

                  styles.emptyText,

                  { color: themeColors.textSecondary, fontFamily: fontFamily.nunitoRegular },

                ]}

              >

                Hi{" "}

                <Text style={{ fontFamily: fontFamily.nunitoBold, color: themeColors.primary }}>

                  {user?.name || "student"}

                </Text>

                ! 👋 {"\n"}

                I&apos;m Dharani. Ready to help with your syllabus or practice!

              </Text>

            </View>

          }

        />



        <View

          style={[

            styles.suggestionsBar,

            { backgroundColor: themeColors.card, borderTopColor: themeColors.border },

          ]}

        >

          <ScrollView

            horizontal

            showsHorizontalScrollIndicator={false}

            contentContainerStyle={styles.suggestionsScroll}

          >

            {SUGGESTIONS.map((s) => (

              <TouchableOpacity

                key={s.id}

                style={[

                  styles.suggestionChip,

                  { backgroundColor: themeColors.surface, borderColor: themeColors.border },

                ]}

                onPress={() => handleSend(s.text)}

              >

                <MaterialIcons name={s.icon as any} size={14} color={themeColors.primary} />



                <Text

                  style={[

                    styles.suggestionChipText,

                    { color: themeColors.primary, fontFamily: fontFamily.nunitoSemiBold },

                  ]}

                >

                  {s.text}

                </Text>

              </TouchableOpacity>

            ))}

          </ScrollView>

        </View>



        <View

          style={[

            styles.inputArea,

            { borderTopColor: themeColors.border, backgroundColor: themeColors.card },

          ]}

        >

          <View

            style={[

              styles.inputWrapper,

              { backgroundColor: themeColors.surface, borderColor: themeColors.border },

            ]}

          >

            <TextInput

              style={[

                styles.input,

                { color: themeColors.text, fontFamily: fontFamily.nunitoRegular },

              ]}

              placeholder="Type a question..."

              placeholderTextColor={themeColors.textSecondary}

              value={inputText}

              onChangeText={setInputText}

              multiline

            />



            <TouchableOpacity

              style={[styles.sendBtn, { backgroundColor: themeColors.primary }]}

              onPress={() => handleSend()}

              disabled={isLoading || !inputText.trim()}

            >

              {isLoading ? (

                <ActivityIndicator size="small" color="#FFF" />

              ) : (

                <Ionicons name="sparkles" size={18} color="#FFF" />

              )}

            </TouchableOpacity>

          </View>

        </View>



        <Modal

          visible={historyModalVisible}

          animationType="slide"

          transparent={true}

          onRequestClose={() => setHistoryModalVisible(false)}

        >

          <View style={styles.modalOverlay}>

            <TouchableOpacity

              style={styles.dismissOverlay}

              onPress={() => setHistoryModalVisible(false)}

            />



            <View style={[styles.historyModal, { backgroundColor: themeColors.card }]}>

              <View style={styles.modalHeader}>

                <View style={styles.modalIndicator} />



                <View style={styles.modalHeaderRow}>

                  <Text

                    style={[

                      styles.modalTitle,

                      { color: themeColors.text, fontFamily: fontFamily.nunitoBold },

                    ]}

                  >

                    Chat History

                  </Text>



                  <TouchableOpacity onPress={() => setHistoryModalVisible(false)}>

                    <MaterialIcons name="close" size={24} color={themeColors.textSecondary} />

                  </TouchableOpacity>

                </View>

              </View>



              {isLoadingHistory ? (

                <View style={styles.historyLoader}>

                  <ActivityIndicator color={themeColors.primary} />

                </View>

              ) : (

                <FlatList

                  data={allConversations}

                  renderItem={renderHistoryItem}

                  keyExtractor={(item) => item.id}

                  contentContainerStyle={styles.historyListPadding}

                  ListEmptyComponent={

                    <View style={styles.emptyHistory}>

                      <MaterialIcons

                        name="history-toggle-off"

                        size={48}

                        color={themeColors.textMuted}

                      />



                      <Text

                        style={[

                          styles.emptyHistoryText,

                          {

                            color: themeColors.textSecondary,

                            fontFamily: fontFamily.nunitoRegular,

                          },

                        ]}

                      >

                        No chat history yet.

                      </Text>

                    </View>

                  }

                />

              )}

            </View>

          </View>

        </Modal>

      </KeyboardAvoidingView>

    </SafeAreaView>

  );

};



export default DharaniChatScreen;



const styles = StyleSheet.create({

  container: { flex: 1 },



  keyboardView: { flex: 1 },



  header: {

    flexDirection: "row",

    alignItems: "center",

    padding: 16,

    paddingTop: Platform.OS === "ios" ? 24 : 12,

    gap: 12,

    borderBottomWidth: 1,

    zIndex: 10,

  },



  headerMascotContainer: {

    width: 44,

    height: 44,

    borderRadius: 22,

    overflow: "hidden",

    backgroundColor: "#F3E8FF",

  },



  headerMascot: { width: "100%", height: "100%" },



  headerContent: { flex: 1 },



  headerTitle: { fontSize: 18 },



  headerSubtitle: { fontSize: 12 },



  statusRow: { flexDirection: "row", alignItems: "center", gap: 6 },



  onlineDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#10B981" },



  headerActions: { flexDirection: "row", gap: 8 },



  actionIcon: { padding: 6 },



  listContent: { padding: 16, paddingBottom: 32, gap: 14 },



  messageRow: { marginBottom: 12 },



  messageWrapper: { flexDirection: "row", gap: 10, maxWidth: "85%" },



  userWrapper: { alignSelf: "flex-end", flexDirection: "row-reverse" },



  aiWrapper: { alignSelf: "flex-start" },



  avatarCircle: { width: 32, height: 32, borderRadius: 16, overflow: "hidden", marginTop: 10 },



  avatarImg: { width: "100%", height: "100%" },



  messageBubble: { padding: 14, borderRadius: 20 },



  userBubble: {

    borderBottomRightRadius: 4,

    shadowColor: "#6C5CE7",

    shadowOffset: { width: 0, height: 3 },

    shadowOpacity: 0.2,

    shadowRadius: 5,

  },



  aiBubble: { borderBottomLeftRadius: 4, borderWidth: 1 },



  userText: { color: "#FFF", fontSize: 15, lineHeight: 22 },



  citationsContainer: { marginLeft: 42, marginTop: 6 },



  citationsList: { flexDirection: "row", flexWrap: "wrap", gap: 6 },



  citationBadge: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1 },



  citationText: { fontSize: 11 },



  emptyContainer: {

    flex: 1,

    alignItems: "center",

    justifyContent: "center",

    marginTop: 40,

    paddingHorizontal: 40,

  },



  largeMascot: { width: 120, height: 120, marginBottom: 20 },



  emptyText: { textAlign: "center", fontSize: 16, lineHeight: 26 },



  suggestionsBar: { borderTopWidth: 1, paddingVertical: 10 },



  suggestionsScroll: { paddingHorizontal: 16, gap: 10 },



  suggestionChip: {

    flexDirection: "row",

    alignItems: "center",

    gap: 6,

    paddingVertical: 8,

    paddingHorizontal: 14,

    borderRadius: 20,

    borderWidth: 1,

  },



  suggestionChipText: { fontSize: 13 },



  inputArea: { padding: 12, paddingBottom: Platform.OS === "ios" ? 32 : 12, borderTopWidth: 1 },



  inputWrapper: {

    flexDirection: "row",

    alignItems: "center",

    borderRadius: 30,

    borderWidth: 1,

    paddingHorizontal: 14,

    paddingVertical: 4,

  },



  input: { flex: 1, fontSize: 15, maxHeight: 100, paddingVertical: 10 },



  sendBtn: {

    width: 40,

    height: 40,

    borderRadius: 20,

    alignItems: "center",

    justifyContent: "center",

    marginLeft: 8,

  },



  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },



  dismissOverlay: { flex: 1 },



  historyModal: {

    height: "70%",

    borderTopLeftRadius: 32,

    borderTopRightRadius: 32,

    paddingBottom: 20,

    elevation: 20,

    shadowColor: "#000",

    shadowOffset: { width: 0, height: -4 },

    shadowOpacity: 0.1,

    shadowRadius: 10,

  },



  modalHeader: { padding: 20, alignItems: "center" },



  modalIndicator: {

    width: 40,

    height: 5,

    borderRadius: 3,

    backgroundColor: "rgba(0,0,0,0.1)",

    marginBottom: 20,

  },



  modalHeaderRow: {

    flexDirection: "row",

    justifyContent: "space-between",

    width: "100%",

    alignItems: "center",

  },



  modalTitle: { fontSize: 22 },



  historyListPadding: { paddingHorizontal: 20, paddingBottom: 40 },



  historyRow: {

    flexDirection: "row",

    alignItems: "center",

    paddingVertical: 16,

    borderBottomWidth: 1,

  },



  historyContent: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },



  historyIconCircle: {

    width: 40,

    height: 40,

    borderRadius: 20,

    alignItems: "center",

    justifyContent: "center",

  },



  historyTextContainer: { flex: 1 },



  historyTitle: { fontSize: 16 },



  historyDate: { fontSize: 12, marginTop: 2 },



  historyDeleteBtn: { padding: 10, marginLeft: 10 },



  historyLoader: { flex: 1, justifyContent: "center", alignItems: "center" },



  emptyHistory: { alignItems: "center", justifyContent: "center", marginTop: 80, gap: 15 },



  emptyHistoryText: { fontSize: 16 },



  // Sources panel styles - mirrors web's DharaniSourcesPanel

  sourcesPanel: {

    marginTop: 12,

    marginLeft: 42,

    borderRadius: 12,

    borderWidth: 1,

    overflow: "hidden",

  },

  sourcesHeader: {

    flexDirection: "row",

    alignItems: "center",

    gap: 8,

    paddingHorizontal: 12,

    paddingVertical: 10,

  },

  sourcesTitle: {

    flex: 1,

    fontSize: 12,

    fontFamily: fontFamily.nunitoSemiBold,

  },

  skeletonContainer: {

    paddingHorizontal: 12,

    paddingBottom: 12,

    gap: 8,

  },

  skeletonLine: {

    height: 8,

    borderRadius: 4,

  },

  sourcesList: {

    borderTopWidth: 1,

    paddingHorizontal: 12,

    paddingVertical: 12,

    gap: 12,

  },

  citationRow: {

    flexDirection: "row",

    gap: 10,

  },

  citationIndexBadge: {

    width: 24,

    height: 24,

    borderRadius: 6,

    alignItems: "center",

    justifyContent: "center",

  },

  citationIndexText: {

    fontSize: 11,

    fontFamily: fontFamily.nunitoBold,

  },

  citationContent: {

    flex: 1,

    gap: 2,

  },

  citationPrimary: {

    fontSize: 12,

    fontFamily: fontFamily.nunitoSemiBold,

  },

  citationSecondary: {

    fontSize: 11,

    fontFamily: fontFamily.nunitoRegular,

  },

  openInSyllabusBtn: {

    flexDirection: 'row',

    alignItems: 'center',

    gap: 4,

    marginTop: 4,

  },

  openInSyllabusText: {

    fontSize: 11,

    fontFamily: fontFamily.nunitoMedium,

    textDecorationLine: 'underline',

  },

  messageTime: {

    fontSize: 11,

    fontFamily: fontFamily.nunitoRegular,

    marginTop: 4,

    alignSelf: 'flex-end',

  },

});

