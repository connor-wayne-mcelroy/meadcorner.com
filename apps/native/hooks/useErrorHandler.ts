import { useContext } from 'react';
import { ErrorContext } from '@/contexts/ErrorContext';

export const useErrorHandler = () => useContext(ErrorContext);
