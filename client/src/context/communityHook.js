import { useContext } from 'react';
import { CommunityContext } from './communityContext';

export const useCommunity = () => useContext(CommunityContext);
