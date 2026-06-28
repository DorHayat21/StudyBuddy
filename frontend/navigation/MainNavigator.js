import React, { useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import Home from 'lucide-react-native/dist/esm/icons/house.mjs';
import Users from 'lucide-react-native/dist/esm/icons/users.mjs';
import CircleUser from 'lucide-react-native/dist/esm/icons/circle-user.mjs';
import FeedScreen from '../screens/FeedScreen';
import GroupsListScreen from '../screens/GroupsListScreen';
import GroupDetailScreen from '../screens/GroupDetailScreen';
import ProfileScreen from '../screens/ProfileScreen';
import PostSearchModal from '../components/PostSearchModal';
import TabBarButton from '../components/TabBarButton';
import { fetchMyGroups } from '../services/api';
import { COLORS, SPACING } from '../constants/theme';

const TABS = [
  { id: 'feed', label: 'פיד', Icon: Home },
  { id: 'groups', label: 'קבוצות', Icon: Users },
  { id: 'profile', label: 'פרופיל', Icon: CircleUser },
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
        {TABS.map((tab) => (
          <TabBarButton
            key={tab.id}
            label={tab.label}
            Icon={tab.Icon}
            isActive={activeTab === tab.id}
            onPress={() => setActiveTab(tab.id)}
          />
        ))}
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
    borderTopColor: COLORS.border,
    paddingBottom: Platform.OS === 'ios' ? SPACING.md : SPACING.sm,
    paddingTop: SPACING.sm,
    paddingHorizontal: SPACING.md,
    gap: SPACING.sm,
    shadowColor: '#01377D',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.06,
    shadowRadius: 20,
    elevation: 12,
  },
});

export default MainNavigator;
