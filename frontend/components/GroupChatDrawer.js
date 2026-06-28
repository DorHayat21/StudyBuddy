import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Animated,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { connectSocket } from '../services/socket';
import { COLORS, RADIUS, SPACING } from '../constants/theme';

const formatTime = (dateStr) => {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleTimeString('he-IL', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

const ChatBubble = ({ msg, isMine, currentUserName }) => {
  if (msg.isSystem) {
    return (
      <View style={styles.systemWrap}>
        <Text style={styles.systemText}>{msg.text}</Text>
      </View>
    );
  }

  const senderName = isMine ? `${currentUserName} (את/ה)` : msg.user?.name || 'משתמש';

  return (
    <View style={[styles.bubbleRow, isMine ? styles.bubbleRowMine : styles.bubbleRowOther]}>
      {!isMine ? (
        <View style={styles.msgAvatar}>
          <Text style={styles.msgAvatarText}>{(msg.user?.name || '?').charAt(0).toUpperCase()}</Text>
        </View>
      ) : null}
      <View style={[styles.bubbleColumn, isMine ? styles.bubbleColumnMine : styles.bubbleColumnOther]}>
        <Text style={[styles.senderLabel, isMine && styles.senderLabelMine]}>{senderName}</Text>
        <View style={[styles.bubble, isMine ? styles.myBubble : styles.otherBubble]}>
          <Text style={[styles.bubbleText, isMine && styles.myBubbleText]}>{msg.text}</Text>
        </View>
        <Text style={[styles.msgTime, isMine && styles.msgTimeMine]}>{formatTime(msg.createdAt)}</Text>
      </View>
      {isMine ? (
        <View style={[styles.msgAvatar, styles.msgAvatarMine]}>
          <Text style={styles.msgAvatarText}>{currentUserName.charAt(0).toUpperCase()}</Text>
        </View>
      ) : null}
    </View>
  );
};

const GroupChatDrawer = ({ isOpen, onToggle, groupId, user, isMember }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [typingUser, setTypingUser] = useState('');
  const [connected, setConnected] = useState(false);
  const [inputFocused, setInputFocused] = useState(false);
  const slideAnim = useRef(new Animated.Value(0)).current;
  const scrollRef = useRef(null);
  const typingTimeout = useRef(null);

  const userPayload = {
    id: user?.id || user?._id,
    name: user?.name || 'משתמש',
  };

  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: isOpen ? 1 : 0,
      duration: 280,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [isOpen, slideAnim]);

  useEffect(() => {
    if (!isOpen || !groupId || !isMember) return undefined;

    const socket = connectSocket();

    const onConnect = () => {
      setConnected(true);
      socket.emit('join_group', { groupId, user: userPayload });
    };
    const onDisconnect = () => setConnected(false);
    const onHistory = ({ messages: history }) => setMessages(history || []);
    const onNewMessage = (msg) => {
      setMessages((prev) => [...prev, msg]);
      setTimeout(() => scrollRef.current?.scrollToEnd?.({ animated: true }), 100);
    };
    const onTyping = ({ userName, isTyping }) => setTypingUser(isTyping ? userName : '');
    const onSystem = (payload) => {
      setMessages((prev) => [
        ...prev,
        {
          id: `sys-${Date.now()}-${Math.random()}`,
          text: payload.message,
          isSystem: true,
          createdAt: payload.createdAt,
        },
      ]);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('chat_history', onHistory);
    socket.on('new_message', onNewMessage);
    socket.on('user_typing', onTyping);
    socket.on('user_joined', onSystem);
    socket.on('user_left', onSystem);

    if (socket.connected) onConnect();
    else socket.connect();

    return () => {
      socket.emit('leave_group', { groupId });
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('chat_history', onHistory);
      socket.off('new_message', onNewMessage);
      socket.off('user_typing', onTyping);
      socket.off('user_joined', onSystem);
      socket.off('user_left', onSystem);
    };
  }, [isOpen, groupId, isMember, user?.id, user?.name]);

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed || !groupId) return;
    const socket = connectSocket();
    socket.emit('send_message', { groupId, text: trimmed, user: userPayload });
    setInput('');
    socket.emit('typing', { groupId, userName: userPayload.name, isTyping: false });
  };

  const handleTyping = (text) => {
    setInput(text);
    const socket = connectSocket();
    socket.emit('typing', { groupId, userName: userPayload.name, isTyping: !!text.trim() });
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      socket.emit('typing', { groupId, userName: userPayload.name, isTyping: false });
    }, 1200);
  };

  const translateX = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-360, 0],
  });

  return (
    <>
      {!isOpen ? (
        <TouchableOpacity style={styles.fab} onPress={onToggle} activeOpacity={0.85}>
          <Text style={styles.fabIcon}>💬</Text>
          <Text style={styles.fabLabel}>צ'אט חי</Text>
        </TouchableOpacity>
      ) : null}

      {isOpen ? (
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onToggle} />
      ) : null}

      <Animated.View
        style={[styles.drawer, { transform: [{ translateX }] }]}
        pointerEvents={isOpen ? 'auto' : 'none'}
      >
        <KeyboardAvoidingView
          style={styles.drawerInner}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.drawerHeader}>
            <TouchableOpacity onPress={onToggle} style={styles.closeBtn} activeOpacity={0.7}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
            <View style={styles.headerCenter}>
              <Text style={styles.drawerTitle}>צ'אט קבוצתי</Text>
              <Text style={styles.statusDot}>{connected ? '🟢 מחובר' : '🔴 מתחבר...'}</Text>
            </View>
          </View>

          {!isMember ? (
            <View style={styles.locked}>
              <Text style={styles.lockedText}>יש להצטרף לקבוצה כדי להשתמש בצ'אט</Text>
            </View>
          ) : (
            <>
              <ScrollView
                ref={scrollRef}
                style={styles.messages}
                contentContainerStyle={styles.messagesContent}
                onContentSizeChange={() => scrollRef.current?.scrollToEnd?.({ animated: true })}
              >
                {messages.length === 0 ? (
                  <Text style={styles.emptyChat}>אין הודעות עדיין. התחילו שיחה!</Text>
                ) : (
                  messages.map((msg) => {
                    const isMine =
                      !msg.isSystem &&
                      msg.user?.id?.toString() === userPayload.id?.toString();
                    return (
                      <ChatBubble
                        key={msg.id}
                        msg={msg}
                        isMine={isMine}
                        currentUserName={userPayload.name}
                      />
                    );
                  })
                )}
              </ScrollView>

              {typingUser ? (
                <View style={styles.typingRow}>
                  <Text style={styles.typing}>{typingUser} מקליד/ה...</Text>
                </View>
              ) : null}

              <View style={styles.inputRow}>
                <TouchableOpacity
                  style={[styles.sendBtn, !input.trim() && styles.sendBtnDisabled]}
                  onPress={handleSend}
                  activeOpacity={0.8}
                  disabled={!input.trim()}
                >
                  <Text style={styles.sendText}>שלח</Text>
                </TouchableOpacity>
                <TextInput
                  style={[styles.input, inputFocused && styles.inputFocused]}
                  value={input}
                  onChangeText={handleTyping}
                  placeholder="כתוב/י הודעה..."
                  placeholderTextColor={COLORS.textSecondary}
                  textAlign="right"
                  multiline
                  maxLength={1000}
                  onFocus={() => setInputFocused(true)}
                  onBlur={() => setInputFocused(false)}
                />
              </View>
            </>
          )}
        </KeyboardAvoidingView>
      </Animated.View>
    </>
  );
};

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    bottom: SPACING.lg,
    left: SPACING.md,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: SPACING.xs,
    zIndex: 100,
  },
  fabIcon: { fontSize: 18 },
  fabLabel: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 14,
    writingDirection: 'rtl',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
    zIndex: 200,
  },
  drawer: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: Platform.OS === 'web' ? 360 : '88%',
    maxWidth: 380,
    backgroundColor: COLORS.white,
    zIndex: 300,
    borderRightWidth: 1,
    borderRightColor: COLORS.border,
  },
  drawerInner: { flex: 1 },
  drawerHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.15)',
    backgroundColor: COLORS.primary,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  headerCenter: { flex: 1, alignItems: 'center' },
  drawerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.white,
    writingDirection: 'rtl',
  },
  statusDot: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 2,
    writingDirection: 'rtl',
  },
  locked: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.lg },
  lockedText: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  messages: { flex: 1, backgroundColor: '#E5E5EA' },
  messagesContent: { padding: SPACING.md, paddingBottom: SPACING.sm },
  emptyChat: {
    textAlign: 'center',
    color: COLORS.textSecondary,
    fontSize: 14,
    writingDirection: 'rtl',
    marginTop: SPACING.xl,
  },
  bubbleRow: {
    flexDirection: 'row-reverse',
    marginBottom: SPACING.md,
    alignItems: 'flex-end',
    gap: SPACING.sm,
  },
  bubbleRowMine: { justifyContent: 'flex-start' },
  bubbleRowOther: { justifyContent: 'flex-end' },
  msgAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#65676B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  msgAvatarMine: { backgroundColor: COLORS.primary },
  msgAvatarText: { color: COLORS.white, fontWeight: '800', fontSize: 12 },
  bubbleColumn: { maxWidth: '78%' },
  bubbleColumnMine: { alignItems: 'flex-start' },
  bubbleColumnOther: { alignItems: 'flex-end' },
  senderLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textSecondary,
    marginBottom: 4,
    writingDirection: 'rtl',
  },
  senderLabelMine: { color: COLORS.primary },
  bubble: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    borderRadius: 18,
  },
  myBubble: {
    backgroundColor: '#0084FF',
    borderBottomLeftRadius: 4,
  },
  otherBubble: {
    backgroundColor: '#F0F0F0',
    borderBottomRightRadius: 4,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  bubbleText: {
    fontSize: 15,
    color: COLORS.text,
    textAlign: 'right',
    writingDirection: 'rtl',
    lineHeight: 21,
  },
  myBubbleText: { color: COLORS.white },
  msgTime: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 3,
    writingDirection: 'rtl',
  },
  msgTimeMine: { textAlign: 'left' },
  systemWrap: {
    alignItems: 'center',
    marginVertical: SPACING.sm,
  },
  systemText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    textAlign: 'center',
    backgroundColor: 'rgba(255,255,255,0.6)',
    paddingHorizontal: SPACING.md,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    writingDirection: 'rtl',
  },
  typingRow: {
    paddingHorizontal: SPACING.md,
    paddingBottom: 4,
  },
  typing: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'right',
    writingDirection: 'rtl',
    fontStyle: 'italic',
  },
  inputRow: {
    flexDirection: 'row-reverse',
    alignItems: 'flex-end',
    padding: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.white,
    gap: SPACING.sm,
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: 16,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    fontSize: 15,
    maxHeight: 100,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    writingDirection: 'rtl',
  },
  inputFocused: {
    borderColor: COLORS.primary,
    backgroundColor: '#F8FAFF',
  },
  sendBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    borderRadius: 16,
    minWidth: 52,
    alignItems: 'center',
  },
  sendBtnDisabled: { opacity: 0.45 },
  sendText: {
    color: COLORS.white,
    fontWeight: '800',
    fontSize: 14,
    writingDirection: 'rtl',
  },
});

export default GroupChatDrawer;
