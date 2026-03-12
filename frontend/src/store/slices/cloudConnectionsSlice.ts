import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { cloudConnectionsService } from '../../api/cloudConnections.service';
import type { CloudConnection, CloudConnectionCreate } from '../../types/api.types';

interface State { items: CloudConnection[]; status: 'idle'|'loading'|'error'; testResult: any; error: string|null; }

export const fetchConnections  = createAsyncThunk('cc/list',   async (_,{rejectWithValue}) => { try { const {data}=await cloudConnectionsService.list(); return data; } catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const createConnection  = createAsyncThunk('cc/create', async (d:CloudConnectionCreate,{rejectWithValue}) => { try{const {data}=await cloudConnectionsService.create(d);return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const testConnection    = createAsyncThunk('cc/test',   async (id:string,{rejectWithValue}) => { try{const {data}=await cloudConnectionsService.test(id);return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const deleteConnection  = createAsyncThunk('cc/delete', async (id:string,{rejectWithValue}) => { try{await cloudConnectionsService.remove(id);return id;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});

const slice = createSlice({ name:'cloudConnections', initialState:{items:[],status:'idle',testResult:null,error:null} as State,
  reducers:{},
  extraReducers:(b)=>{
    b.addCase(fetchConnections.pending, (s)=>{s.status='loading'});
    b.addCase(fetchConnections.fulfilled,(s,a)=>{s.status='idle';s.items=a.payload});
    b.addCase(fetchConnections.rejected, (s,a)=>{s.status='error';s.error=a.payload as string});
    b.addCase(createConnection.fulfilled,(s,a)=>{s.items.push(a.payload)});
    b.addCase(testConnection.fulfilled,  (s,a)=>{s.testResult=a.payload});
    b.addCase(deleteConnection.fulfilled,(s,a)=>{s.items=s.items.filter(i=>i.id!==a.payload)});
  }
});
export default slice.reducer;
