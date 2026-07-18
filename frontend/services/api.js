import axios from 'axios';
import { API_BASE_URL } from '../constants/theme';
import { getToken } from './authStorage';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(async (config) => {
  const token = await getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const registerUser = async (payload) => {
  const { data } = await api.post('/auth/register', payload);
  return data;
};

export const loginUser = async (payload) => {
  const { data } = await api.post('/auth/login', payload);
  return data;
};

export const fetchCurrentUser = async () => {
  const { data } = await api.get('/auth/me');
  return data;
};

export const checkHealth = async () => {
  const { data } = await api.get('/health');
  return data;
};

// Groups
export const fetchGroups = async () => {
  const { data } = await api.get('/groups');
  return data;
};

export const fetchMyGroups = async () => {
  const { data } = await api.get('/groups/mine');
  return data;
};

export const searchGroups = async (params) => {
  const { data } = await api.get('/groups/search', { params });
  return data;
};

export const fetchGroupById = async (id) => {
  const { data } = await api.get(`/groups/${id}`);
  return data;
};

export const createGroup = async (payload) => {
  const { data } = await api.post('/groups', payload);
  return data;
};

export const updateGroup = async (id, payload) => {
  const { data } = await api.put(`/groups/${id}`, payload);
  return data;
};

export const deleteGroup = async (id) => {
  const { data } = await api.delete(`/groups/${id}`);
  return data;
};

export const joinGroup = async (id) => {
  const { data } = await api.post(`/groups/${id}/join`);
  return data;
};

export const approveMember = async (groupId, userId) => {
  const { data } = await api.post(`/groups/${groupId}/approve`, { userId });
  return data;
};

// Posts
export const fetchFeed = async () => {
  const { data } = await api.get('/posts/feed');
  return data;
};

export const fetchMyPosts = async () => {
  const { data } = await api.get('/posts/mine');
  return data;
};

export const searchPosts = async (params) => {
  const { data } = await api.get('/posts/search', { params });
  return data;
};

export const fetchPostsByGroup = async (groupId) => {
  const { data } = await api.get(`/posts/group/${groupId}`);
  return data;
};

export const createPost = async (payload) => {
  const { data } = await api.post('/posts', payload);
  return data;
};

export const updatePost = async (id, payload) => {
  const { data } = await api.put(`/posts/${id}`, payload);
  return data;
};

export const deletePost = async (id) => {
  const { data } = await api.delete(`/posts/${id}`);
  return data;
};

export const addComment = async (postId, content) => {
  const { data } = await api.post(`/posts/${postId}/comments`, { content });
  return data;
};

export const toggleLike = async (postId) => {
  const { data } = await api.post(`/posts/${postId}/like`);
  return data;
};

export const updateProfile = async (payload) => {
  const { data } = await api.put('/users/profile', payload);
  return data;
};

export const fetchProfileStats = async () => {
  const { data } = await api.get('/users/profile/stats');
  return data;
};

export const fetchGroupStats = async (groupId) => {
  const { data } = await api.get(`/groups/${groupId}/stats`);
  return data;
};

export default api;
