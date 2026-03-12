import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { ConfigProvider, theme } from 'antd';
import { store } from './store';
import AppRouter from './router/AppRouter';

const darkTheme = {
  algorithm: theme.darkAlgorithm,
  token: {
    colorPrimary:   '#0066FF',
    colorBgBase:    '#080C14',
    colorBgContainer:'#0D1525',
    colorBgElevated: '#111C30',
    colorBorder:    '#1A2845',
    colorText:      '#E8F0FE',
    colorTextSecondary:'#7B9CC4',
    borderRadius:   6,
    fontFamily:     "'Inter', 'IBM Plex Mono', system-ui, sans-serif",
  },
  components: {
    Menu:   { darkItemBg:'transparent', darkSubMenuItemBg:'#080C14' },
    Table:  { headerBg:'#111C30', rowHoverBg:'#111C30' },
    Card:   { paddingLG:20 },
    Layout: { siderBg:'#0D1525', headerBg:'#0D1525' },
  },
};

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Provider store={store}>
      <ConfigProvider theme={darkTheme}>
        <BrowserRouter>
          <AppRouter />
        </BrowserRouter>
      </ConfigProvider>
    </Provider>
  </React.StrictMode>
);
