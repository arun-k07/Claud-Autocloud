import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { ipamService } from '../../api/ipam.service';

interface IpamState { blocks:any[]; utilization:any|null; suggestion:string|null; status:'idle'|'loading'|'error'; error:string|null; }

export const fetchBlocks     = createAsyncThunk('ipam/blocks',    async (p:any,{rejectWithValue})=>{ try{const{data}=await ipamService.listBlocks(p);return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const createBlock     = createAsyncThunk('ipam/create',    async (d:any,{rejectWithValue})=>{ try{const{data}=await ipamService.createBlock(d);return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const deleteBlock     = createAsyncThunk('ipam/delete',    async (id:string,{rejectWithValue})=>{ try{await ipamService.deleteBlock(id);return id;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const allocateCIDR    = createAsyncThunk('ipam/allocate',  async (d:any,{rejectWithValue})=>{ try{const{data}=await ipamService.allocateCIDR(d);return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const fetchUtilization= createAsyncThunk('ipam/util',      async (_,{rejectWithValue})=>{ try{const{data}=await ipamService.getUtilization();return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const suggestCIDR     = createAsyncThunk('ipam/suggest',   async ({pl,env}:{pl:number;env:string},{rejectWithValue})=>{ try{const{data}=await ipamService.suggestCIDR(pl,env);return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});

const slice = createSlice({ name:'ipam', initialState:{blocks:[],utilization:null,suggestion:null,status:'idle',error:null} as IpamState,
  reducers:{},
  extraReducers:(b)=>{
    b.addCase(fetchBlocks.pending,      (s)=>{s.status='loading'});
    b.addCase(fetchBlocks.fulfilled,    (s,a)=>{s.status='idle';s.blocks=Array.isArray(a.payload)?a.payload:(a.payload as any)?.items||[]});
    b.addCase(fetchBlocks.rejected,     (s,a)=>{s.status='error';s.error=a.payload as string});
    b.addCase(createBlock.fulfilled,    (s,a)=>{s.blocks.push(a.payload)});
    b.addCase(deleteBlock.fulfilled,    (s,a)=>{s.blocks=s.blocks.filter(b=>b.id!==a.payload)});
    b.addCase(fetchUtilization.fulfilled,(s,a)=>{s.utilization=a.payload});
    b.addCase(suggestCIDR.fulfilled,    (s,a:any)=>{s.suggestion=a.payload.suggested_cidr||a.payload.cidr||null});
  },
});
export default slice.reducer;
