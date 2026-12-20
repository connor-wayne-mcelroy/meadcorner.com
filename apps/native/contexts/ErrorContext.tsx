import { createContext } from 'react';

export type ErrorHandler = (error: unknown) => void;

export const ErrorContext = createContext<ErrorHandler>(() => {});
