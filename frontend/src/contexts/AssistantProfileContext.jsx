import { createContext, useContext } from 'react';

const AssistantProfileContext = createContext(null);

export const AssistantProfileProvider = AssistantProfileContext.Provider;

export const useAssistantProfile = () => {
    const ctx = useContext(AssistantProfileContext);
    if (!ctx) {
        throw new Error('useAssistantProfile must be used within AssistantDashboardLayout');
    }
    return ctx;
};

export default AssistantProfileContext;
