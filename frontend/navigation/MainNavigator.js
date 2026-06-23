import React, { useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity } from 'react-native';
import FeedScreen from '../screens/FeedScreen';
import GroupsListScreen from '../screens/GroupsListScreen';
import GroupDetailScreen from '../screens/GroupDetailScreen';
import ProfileScreen from '../screens/ProfileScreen';
import PostSearchModal from '../components/PostSearchModal';
import { fetchMyGroups } from '../services/api';
import { COLORS, RADIUS, SHADOW, SPACING } from '../constants/theme';

const TABS = [
  { id: 'feed', label: '📰 פיד', icon: '📰' },
  { id: 'groups', label: '👥 קבוצות', icon: '👥' },
  { id: 'profile', label: '🎓 פרופיל', icon: '🎓' },
];

const MainNavigator = ({ user, onLogout, onUserUpdate }) => {
  const [activeTab, setActiveTab] = useState('feed');
  const [selectedGroupId, setSelectedGroupId] = useState(null);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [searchResults, setSearchResults] = useState(null);
  const [searchActive, setSearchActive] = useState(false);
  const [myGroups, setMyGroups] = useState([]);

  const loadMyGroups = useCallback(async () => {
    try {
      const response = await fetchMyGroups();
      if (response.success) setMyGroups(response.groups || []);
    } catch {
      /* non-blocking */
    }
  }, []);

  useEffect(() => {
    loadMyGroups();
  }, [loadMyGroups]);

  const handleSearchResults = (posts) => {
    setSearchResults(posts);
    setSearchActive(true);
    setActiveTab('feed');
  };

  const handleClearSearch = () => {
    setSearchActive(false);
    setSearchResults(null);
  };

  if (selectedGroupId) {
    return (
      <GroupDetailScreen
        groupId={selectedGroupId}
        user={user}
        onBack={() => {
          setSelectedGroupId(null);
          loadMyGroups();
        }}
      />
    );
  }

  return (
    <View style={styles.container}>
      {activeTab === 'feed' ? (
        <FeedScreen
          user={user}
          onLogout={onLogout}
          onOpenProfile={() => setActiveTab('profile')}
          onOpenSearch={() => {
            loadMyGroups();
            setSearchModalOpen(true);
          }}
          searchResults={searchResults}
          searchActive={searchActive}
          onClearSearch={handleClearSearch}
          onPostsChange={setSearchResults}
        />
      ) : null}

      {activeTab === 'groups' ? (
        <GroupsListScreen
          user={user}
          onLogout={onLogout}
          onOpenProfile={() => setActiveTab('profile')}
          onOpenGroup={(group) => setSelectedGroupId(group.id || group._id)}
        />
      ) : null}

      {activeTab === 'profile' ? (
        <ProfileScreen user={user} onUserUpdate={onUserUpdate} onLogout={onLogout} />
      ) : null}

      <PostSearchModal
        visible={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
        onResults={handleSearchResults}
        myGroups={myGroups}
      />

      <View style={styles.tabBar}>
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              style={[styles.tab, isActive && styles.tabActive]}
              onPress={() => setActiveTab(tab.id)}
              activeOpacity={0.8}
            >
              <Text style={[styles.tabIcon, isActive && styles.tabIconActive]}>{tab.icon}</Text>
              <Text style={[styles.tabText, isActive && styles.tabTextActive]}>{tab.label.split(' ')[1]}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  tabBar: {
    flexDirection: 'row-reverse',
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    paddingBottom: SPACING.sm,
    paddingTop: SPACING.xs,
    ...SHADOW.card,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    marginHorizontal: 4,
  },
  tabActive: {
    backgroundColor: '#EFF6FF',
  },
  tabIcon: {
    fontSize: 20,
    marginBottom: 2,
    opacity: 0.55,
  },
  tabIconActive: {
    opacity: 1,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.tabInactive,
    writingDirection: 'rtl',
  },
  tabTextActive: {
    color: COLORS.tabActive,
    fontWeight: '900',
  },
});

export default MainNavigator;
