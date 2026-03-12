import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { notificationsService } from '../../api/notifications.service';

interface NotifState { config:any|null; recipients:any[]; reports:any[]; status:'idle'|'loading'|'error'; testResult:any|null; error:string|null; }

export const fetchConfig      = createAsyncThunk('notif/config',     async (_,{rejectWithValue})=>{ try{const{data}=await notificationsService.getConfig();return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const saveConfig       = createAsyncThunk('notif/saveconfig', async (d:any,{rejectWithValue})=>{ try{const{data}=await notificationsService.saveConfig(d);return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const fetchRecipients  = createAsyncThunk('notif/recipients', async (_,{rejectWithValue})=>{ try{const{data}=await notificationsService.listRecipients();return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const addRecipient     = createAsyncThunk('notif/addrecip',   async (d:any,{rejectWithValue})=>{ try{const{data}=await notificationsService.addRecipient(d);return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const removeRecipient  = createAsyncThunk('notif/delrecip',   async (id:string,{rejectWithValue})=>{ try{await notificationsService.removeRecipient(id);return id;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const sendTestEmail    = createAsyncThunk('notif/test',       async (email:string,{rejectWithValue})=>{ try{const{data}=await notificationsService.sendTestEmail(email);return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const generateReport   = createAsyncThunk('notif/report',     async (_,{rejectWithValue})=>{ try{const{data}=await notificationsService.generateReport();return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const fetchReports     = createAsyncThunk('notif/reports',    async (_,{rejectWithValue})=>{ try{const{data}=await notificationsService.listReports();return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});

const slice = createSlice({ name:'notifications', initialState:{config:null,recipients:[],reports:[],status:'idle',testResult:null,error:null} as NotifState,
  reducers:{},
  extraReducers:(b)=>{
    b.addCase(fetchConfig.fulfilled,     (s,a)=>{s.config=a.payload});
    b.addCase(saveConfig.fulfilled,      (s,a)=>{s.config=a.payload});
    b.addCase(fetchRecipients.fulfilled, (s,a)=>{s.recipients=(a.payload as any)?.items||a.payload||[]});
    b.addCase(addRecipient.fulfilled,    (s,a)=>{s.recipients.push(a.payload)});
    b.addCase(removeRecipient.fulfilled, (s,a)=>{s.recipients=s.recipients.filter(r=>r.id!==a.payload)});
    b.addCase(sendTestEmail.fulfilled,   (s,a)=>{s.testResult=a.payload});
    b.addCase(fetchReports.fulfilled,    (s,a)=>{s.reports=(a.payload as any)?.items||a.payload||[]});
  },
});
export default slice.reducer;
