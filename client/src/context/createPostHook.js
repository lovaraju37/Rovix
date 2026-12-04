import { useContext } from 'react';
import { CreatePostContext } from './createPostContext';

export const useCreatePost = () => useContext(CreatePostContext);
