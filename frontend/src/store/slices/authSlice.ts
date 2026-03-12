import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { authService } from '../../api/auth.service';
import type { UserProfile } from '../../types/api.types';

interface AuthState { token: string|null; user: UserProfile|null; status: 'idle'|'loading'|'error'; error: string|null; }

export const loginThunk = createAsyncThunk('auth/login', async (payload: {email:string;password:string;mfa_code?:string}, {rejectWithValue}) => {
  try {
    const { data } = await authService.login(payload);
    localStorage.setItem('cp_token', data.access_token);
    if (data.refresh_token) localStorage.setItem('cp_refresh', data.refresh_token);
    const me = await authService.me();
    return { token: data.access_token, user: me.data };
  } catch(e: any) { return rejectWithValue(e.response?.data?.detail || 'Login failed'); }
});

export const logoutThunk = createAsyncThunk('auth/logout', async () => {
  try { await authService.logout(); } catch {}
  localStorage.removeItem('cp_token'); localStorage.removeItem('cp_refresh');
});

const authSlice = createSlice({
  name: 'auth',
  initialState: { token: localStorage.getItem('cp_token'), user: null, status: 'idle', error: null } as AuthState,
  reducers: { clearError: (s) => { s.error = null; } },
  extraReducers: (b) => {
    b.addCase(loginThunk.pending,   (s)    => { s.status='loading'; s.error=null; });
    b.addCase(loginThunk.fulfilled, (s,a)  => { s.status='idle'; s.token=a.payload.token; s.user=a.payload.user; });
    b.addCase(loginThunk.rejected,  (s,a)  => { s.status='error'; s.error=a.payload as string; });
    b.addCase(logoutThunk.fulfilled,(s)    => { s.token=null; s.user=null; s.status='idle'; });
  },
});
export const { clearError } = authSlice.actions;
export default authSlice.reducer;
