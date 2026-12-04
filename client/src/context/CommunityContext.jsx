import { useCallback, useState } from 'react';
import { CommunityContext } from './communityContext';
import CreateCommunityModal from '../components/communities/CreateCommunityModal';

export const CommunityProvider = ({ children }) => {
  const [open, setOpen] = useState(false);
  const [onCreatedCallback, setOnCreatedCallback] = useState(null);

  const openCreateCommunity = useCallback((callback) => {
    setOnCreatedCallback(() => callback || null);
    setOpen(true);
  }, []);

  const closeCreateCommunity = useCallback(() => setOpen(false), []);

  return (
    <CommunityContext.Provider value={{ openCreateCommunity, closeCreateCommunity }}>
      {children}
      <CreateCommunityModal
        open={open}
        onClose={closeCreateCommunity}
        onCreated={onCreatedCallback}
      />
    </CommunityContext.Provider>
  );
};
