import { useCallback, useState } from 'react';
import { CreatePostContext } from './createPostContext';
import CreatePostModal from '../components/posts/CreatePostModal';

export const CreatePostProvider = ({ children }) => {
  const [open, setOpen] = useState(false);
  const [onPostCreatedCallback, setOnPostCreatedCallback] = useState(null);
  const [selectedCommunityId, setSelectedCommunityId] = useState('');

  const openCreatePost = useCallback(
    (callback, communityId = '') => {
      setOnPostCreatedCallback(() => (typeof callback === 'function' ? callback : null));
      setSelectedCommunityId(communityId);
      setOpen(true);
    },
    []
  );
  const closeCreatePost = useCallback(() => setOpen(false), []);

  return (
    <CreatePostContext.Provider value={{ openCreatePost, closeCreatePost }}>
      {children}
      <CreatePostModal open={open} onClose={closeCreatePost} onPostCreated={onPostCreatedCallback} selectedCommunityId={selectedCommunityId} />
    </CreatePostContext.Provider>
  );
};
