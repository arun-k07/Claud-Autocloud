import { configureStore } from '@reduxjs/toolkit';
import authReducer             from './slices/authSlice';
import cloudConnectionsReducer from './slices/cloudConnectionsSlice';
import terraformReducer        from './slices/terraformSlice';
import integrationsReducer     from './slices/integrationsSlice';
import validationReducer       from './slices/validationSlice';
import ipamReducer             from './slices/ipamSlice';
import discoveryReducer        from './slices/discoverySlice';
import notificationsReducer    from './slices/notificationsSlice';

export const store = configureStore({
  reducer: {
    auth:             authReducer,
    cloudConnections: cloudConnectionsReducer,
    terraform:        terraformReducer,
    integrations:     integrationsReducer,
    validation:       validationReducer,
    ipam:             ipamReducer,
    discovery:        discoveryReducer,
    notifications:    notificationsReducer,
  },
});

export type RootState   = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
