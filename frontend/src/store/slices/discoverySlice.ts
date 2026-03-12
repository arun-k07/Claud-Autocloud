import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { discoveryService } from '../../api/discovery.service';

interface DiscoveryState { resources:any[]; orphans:any[]; missingTags:any[]; unmanaged:any[]; summary:any|null; scanning:boolean; status:'idle'|'loading'|'error'; error:string|null; }

export const scanCloud       = createAsyncThunk('disc/scan',     async (cid:string|undefined,{rejectWithValue})=>{ try{const{data}=await discoveryService.scan(cid);return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const fetchResources  = createAsyncThunk('disc/list',     async (p:any,{rejectWithValue})=>{ try{const{data}=await discoveryService.listResources(p);return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const fetchOrphans    = createAsyncThunk('disc/orphans',  async (_,{rejectWithValue})=>{ try{const{data}=await discoveryService.getOrphans();return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const fetchMissingTags= createAsyncThunk('disc/tags',     async (_,{rejectWithValue})=>{ try{const{data}=await discoveryService.getMissingTags();return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const fetchUnmanaged  = createAsyncThunk('disc/unmanaged',async (_,{rejectWithValue})=>{ try{const{data}=await discoveryService.getUnmanaged();return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const fetchSummary    = createAsyncThunk('disc/summary',  async (_,{rejectWithValue})=>{ try{const{data}=await discoveryService.getSummary();return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});

const slice = createSlice({ name:'discovery', initialState:{resources:[],orphans:[],missingTags:[],unmanaged:[],summary:null,scanning:false,status:'idle',error:null} as DiscoveryState,
  reducers:{},
  extraReducers:(b)=>{
    b.addCase(scanCloud.pending,        (s)=>{s.scanning=true});
    b.addCase(scanCloud.fulfilled,      (s,a:any)=>{s.scanning=false;if(a.payload.resources)s.resources=a.payload.resources});
    b.addCase(scanCloud.rejected,       (s)=>{s.scanning=false});
    b.addCase(fetchResources.pending,   (s)=>{s.status='loading'});
    b.addCase(fetchResources.fulfilled, (s,a)=>{s.status='idle';s.resources=(a.payload as any)?.items||a.payload||[]});
    b.addCase(fetchResources.rejected,  (s,a)=>{s.status='error';s.error=a.payload as string});
    b.addCase(fetchOrphans.fulfilled,   (s,a)=>{s.orphans=(a.payload as any)?.items||a.payload||[]});
    b.addCase(fetchMissingTags.fulfilled,(s,a)=>{s.missingTags=(a.payload as any)?.items||a.payload||[]});
    b.addCase(fetchUnmanaged.fulfilled, (s,a)=>{s.unmanaged=(a.payload as any)?.items||a.payload||[]});
    b.addCase(fetchSummary.fulfilled,   (s,a)=>{s.summary=a.payload});
  },
});
export default slice.reducer;
